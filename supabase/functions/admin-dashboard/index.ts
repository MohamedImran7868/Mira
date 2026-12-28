import type { DashboardNumbers, WeeklyNumbers } from "../_shared/contract/api.ts";
import { logActivity, toActivity } from "../_shared/activity.ts";
import { oneOf } from "../_shared/check.ts";
import { type Database, rows } from "../_shared/database.ts";
import { serveActions } from "../_shared/serve.ts";
import { readSettings } from "../_shared/settings.ts";

const days = oneOf([7, 30, 90]);

const call = async <T>(db: Database, name: string, values?: Record<string, unknown>): Promise<T> => {
  const { data, error } = await db.rpc(name, values);
  if (error) throw error;
  return data;
};

serveActions("admin-dashboard", "admin", (action) => {
  action("numbers", { days }, async ({ db, caller, input }) => {
    const seesFeedback = caller.isSuperAdmin || caller.areas.includes("feedback");
    const [numbers, settings, latest, activity, crisisReplies] = await Promise.all([
      call<Omit<DashboardNumbers, "guestPool" | "latestFeedback" | "activity">>(db, "dashboard_numbers", {
        p_days: input.days,
      }),
      readSettings(db),
      seesFeedback
        ? rows(
          db.from("feedback").select("feedback_id, feedback_rating, feedback_message, strong_words")
            .order("created_at", { ascending: false }).limit(3),
        )
        : [],
      caller.isSuperAdmin
        ? rows(db.from("activities").select("*").order("created_at", { ascending: false }).limit(5))
        : [],
      caller.isSuperAdmin ? call<number | null>(db, "crisis_replies_this_week") : undefined,
    ]);
    return {
      ...numbers,
      guestPool: settings.guestPool,
      latestFeedback: latest.map((row) => ({
        id: row.feedback_id,
        rating: row.feedback_rating,
        text: row.feedback_message,
        strongWords: row.strong_words,
      })),
      activity: activity.map(toActivity),
      ...(caller.isSuperAdmin ? { crisisReplies: crisisReplies ?? null } : {}),
    };
  });

  action("weekly", {}, ({ db }) => call<WeeklyNumbers>(db, "weekly_numbers"));

  // Totals only. Names, emails and what people wrote never go into the file.
  action("sheet", { days, kind: oneOf(["daily", "feedback"]) }, async ({ db, caller, input }) => {
    const from = new Date(Date.now() + 8 * 3_600_000 - (input.days - 1) * 86_400_000).toISOString().slice(0, 10);
    let sheet: (string | number)[][];
    if (input.kind === "daily") {
      const [numbers, totals] = await Promise.all([
        call<DashboardNumbers>(db, "dashboard_numbers", { p_days: input.days }),
        rows(db.from("daily_totals").select("day, chats, guest_chats, helpful, unhelpful").gte("day", from)),
      ]);
      const totalOf = new Map(totals.map((row) => [row.day, row]));
      sheet = numbers.days.map(({ day, users, guests }) => {
        const total = totalOf.get(day);
        return [
          day,
          users,
          guests,
          total?.chats ?? 0,
          total?.guest_chats ?? 0,
          total?.helpful ?? 0,
          total?.unhelpful ?? 0,
        ];
      });
    } else {
      const entries = await rows(
        db.from("feedback").select("created_at, feedback_rating, topics, status").gte(
          "created_at",
          `${from}T00:00:00+08:00`,
        )
          .order("created_at"),
      );
      sheet = entries.map((row) => [
        new Date(Date.parse(row.created_at) + 8 * 3_600_000).toISOString().slice(0, 10),
        row.feedback_rating,
        row.topics.join(" "),
        row.status,
      ]);
    }
    await logActivity(db, caller, { did: "downloaded", thing: "numbers", name: input.kind });
    return { rows: sheet };
  }, "super-admin");
});
