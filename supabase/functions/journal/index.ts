import { id, MiraError, nullable, oneOf, pageNumber, text } from "../_shared/check.ts";
import { LIMITS } from "../_shared/contract/limits.ts";
import { readPage, rows, today } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";

// Pages are never sent to the AI and never written to a log.
serveActions("journal", "user", (action) => {
  action("list", { page: pageNumber }, ({ db, caller, input }) =>
    readPage(
      db.from("journal_pages").select("id, day, mood, body", { count: "exact" }).eq("user_id", caller.id)
        .order("created_at", { ascending: false }),
      input.page,
      (row) => row,
    ));

  action("save", {
    body: text(LIMITS.journalPage),
    mood: nullable(oneOf([1, 2, 3, 4, 5])),
  }, async ({ db, caller, input }) => {
    await rows(
      db.from("journal_pages").insert({ user_id: caller.id, day: today(), body: input.body, mood: input.mood }),
    );
    return done;
  });

  action("remove", { id }, async ({ db, caller, input }) => {
    const removed = await rows(
      db.from("journal_pages").delete().eq("id", input.id).eq("user_id", caller.id).select("id"),
    );
    if (!removed.length) throw new MiraError("not_found");
    return done;
  });
});
