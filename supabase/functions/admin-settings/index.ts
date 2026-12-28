import { logActivity } from "../_shared/activity.ts";
import { bool, inBoth, MiraError, text, whole } from "../_shared/check.ts";
import { LIMITS } from "../_shared/contract/limits.ts";
import { rows } from "../_shared/database.ts";
import { serveActions } from "../_shared/serve.ts";
import { readSettings } from "../_shared/settings.ts";

serveActions("admin-settings", "super-admin", (action) => {
  action("get", {}, async ({ db }) => {
    const { protectedUntil: _protectedUntil, ...settings } = await readSettings(db);
    return settings;
  });

  action("save", {
    guestsOn: bool,
    guestDaily: whole(1, 100),
    userDaily: whole(1, 200),
    guestPool: whole(0, LIMITS.freeRepliesPerDay),
    paused: bool,
    festiveOn: bool,
    notice: inBoth(LIMITS.notice),
    updatedAt: text(40),
  }, async ({ db, caller, input }) => {
    const saved = await rows(
      db.from("settings").update({
        guests_on: input.guestsOn,
        guest_daily: input.guestDaily,
        user_daily: input.userDaily,
        guest_pool: input.guestPool,
        paused: input.paused,
        festive_on: input.festiveOn,
        notice_en: input.notice.en,
        notice_ms: input.notice.ms,
        updated_at: new Date().toISOString(),
      }).eq("only_row", true).eq("updated_at", input.updatedAt).select("updated_at"),
    );
    if (!saved.length) throw new MiraError("changed_meanwhile");
    await logActivity(db, caller, { did: "changed", thing: "settings", name: "" });
    return { ...input, updatedAt: saved[0].updated_at };
  });
});
