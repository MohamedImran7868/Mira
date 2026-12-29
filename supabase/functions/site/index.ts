import { id, language } from "../_shared/check.ts";
import { rows, today } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";
import { readFestivals, readHelplines, readSettings, readStarters } from "../_shared/settings.ts";

serveActions("site", "anyone", (action) => {
  action("state", {}, async ({ db }) => {
    const [settings, festivals, helplines, starters] = await Promise.all([
      readSettings(db),
      readFestivals(db),
      readHelplines(db),
      readStarters(db),
    ]);
    const { guestsOn, guestDaily, userDaily, paused, festiveOn, notice, protectedUntil } = settings;
    return {
      guestsOn: guestsOn && !protectedUntil,
      guestDaily,
      userDaily,
      paused,
      festiveOn,
      notice,
      protectedUntil,
      festivals,
      helplines,
      starters,
    };
  });

  action("reads", { language }, async ({ db, input }) => {
    const live = await rows(
      db.from("library_items").select("*").is("deleted_at", null).eq(`live_${input.language}`, true)
        .order("created_at").limit(200),
    );
    return live.map((row) => ({
      id: row.id,
      kind: row.kind,
      topics: row.topics,
      contact: row.contact,
      title: row[`title_${input.language}`],
      body: row[`body_${input.language}`],
    }));
  });

  // Counts opens only. Who opened what isn't kept.
  action("opened", { id }, async ({ db, input }) => {
    const { error } = await db.rpc("count_open", { p_item: input.id, p_day: today() });
    if (error) throw error;
    return done;
  });
});
