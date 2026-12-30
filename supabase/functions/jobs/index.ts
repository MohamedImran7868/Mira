import type { FestivalKind, HealthPart, HealthStatus } from "../_shared/contract/api.ts";
import { MODEL } from "../_shared/ai.ts";
import { MiraError, oneOf } from "../_shared/check.ts";
import { connect, type Database, env, rows, today } from "../_shared/database.ts";
import { canSignInToMail, emailWorks, reminderEmail, sendEmail, unusedAccountEmail } from "../_shared/emails.ts";
import { done, readRequest, serve, siteUrl } from "../_shared/serve.ts";
import { readFestiveDays } from "./calendar.ts";

const call = async (db: Database, name: string, values?: Record<string, unknown>) => {
  const { data, error } = await db.rpc(name, values);
  if (error) throw error;
  return data;
};

// ---------- health ----------
const SLOW_MS = 2_500;

const check = async (
  part: HealthPart,
  isUp: () => Promise<boolean>,
): Promise<{ part: HealthPart; status: HealthStatus; took_ms: number }> => {
  const started = Date.now();
  const works = await isUp().catch(() => false);
  const took_ms = Date.now() - started;
  return { part, took_ms, status: !works ? "down" : took_ms > SLOW_MS ? "slow" : "working" };
};

const answers = async (url: string, headers: Record<string, string> = {}): Promise<boolean> => {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
  await response.body?.cancel();
  return response.ok;
};

/** Google may lock a mailbox that is signed in to every five minutes, so this one is checked every half hour. */
const checkEmail = async (db: Database) => {
  if (!emailWorks()) return [{ part: "email" as const, status: "not_set_up" as const, took_ms: null }];
  const recent = await rows(
    db.from("health_checks").select("id").eq("part", "email").neq("status", "not_set_up")
      .gt("checked_at", new Date(Date.now() - 28 * 60_000).toISOString()).limit(1),
  );
  return recent.length ? [] : [await check("email", canSignInToMail)];
};

const checkHealth = async (db: Database): Promise<void> => {
  const cloudflare = "https://api.cloudflare.com/client/v4/accounts";
  const checks = await Promise.all([
    check("website", () => answers(siteUrl())),
    check("sign_in", () => answers(`${env("SUPABASE_URL")}/auth/v1/health`, { apikey: env("SUPABASE_ANON_KEY") })),
    check("database", async () => !(await db.from("settings").select("only_row").single()).error),
    // Asks for the model's details, which uses none of the day's free replies.
    check("ai", () =>
      answers(
        Deno.env.get("AI_URL") ??
          `${cloudflare}/${env("CLOUDFLARE_ACCOUNT_ID")}/ai/models/schema?model=${encodeURIComponent(MODEL)}`,
        { Authorization: `Bearer ${env("CLOUDFLARE_API_TOKEN")}` },
      )),
  ]);
  await rows(db.from("health_checks").insert([...checks, ...await checkEmail(db)]));
};

// ---------- emails ----------
const sendReminders = async (db: Database): Promise<void> => {
  if (!emailWorks()) return;
  for (const { email, purpose, language } of await call(db, "due_reminders")) {
    await sendEmail(email, reminderEmail(purpose), language);
  }
};

const handleUnusedAccounts = async (db: Database): Promise<void> => {
  // Nobody loses an account without the warning first, so nothing happens until email works.
  if (!emailWorks()) return;
  for (const { user_id } of await call(db, "unused_accounts", { p_warned: true })) {
    await call(db, "delete_auth_user", { user_id });
  }
  for (const { user_id, email } of await call(db, "unused_accounts", { p_warned: false })) {
    if (!await sendEmail(email, unusedAccountEmail(), "en")) continue;
    await rows(db.from("user").update({ unused_warned_at: new Date().toISOString() }).eq("userID", user_id));
  }
};

// ---------- festivals ----------
const saveFestivals = async (db: Database, found: { kind: FestivalKind; day: string }[]): Promise<void> => {
  for (const { kind, day } of found) {
    // Aidilfitri can move by a day once the moon is seen, so nearby dates of the same festival are replaced.
    const near = (days: number) => new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10);
    await rows(db.from("festive_days").upsert({ kind, day, checked_at: new Date().toISOString() }));
    await rows(
      db.from("festive_days").delete().eq("kind", kind).neq("day", day).gte("day", near(-20)).lte("day", near(20)),
    );
  }
};

const JOBS: Record<string, (db: Database) => Promise<void>> = {
  health: checkHealth,
  reminders: sendReminders,
  daily: async (db) => {
    await call(db, "tidy_up");
    await saveFestivals(db, await readFestiveDays(today()));
  },
  weekly: async (db) => {
    await call(db, "copy_content");
  },
  monthly: handleUnusedAccounts,
};

serve(async (req) => {
  const secret = Deno.env.get("JOBS_SECRET");
  if (!secret || req.headers.get("x-jobs-secret") !== secret) throw new MiraError("no_access");
  const { action } = await readRequest(req);
  await JOBS[oneOf(Object.keys(JOBS))(action, "action")](connect());
  return done;
});
