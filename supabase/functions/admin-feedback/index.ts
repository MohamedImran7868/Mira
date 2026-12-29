import { logActivity } from "../_shared/activity.ts";
import { id, MiraError, oneOf, optional, optionalText, pageNumber, text } from "../_shared/check.ts";
import { LIMITS } from "../_shared/contract/limits.ts";
import { readPage, rows, searchable } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";

const status = oneOf(["new", "read", "done"]);

serveActions("admin-feedback", "feedback", (action) => {
  action("list", {
    page: pageNumber,
    search: optionalText(100),
    status: optional(status),
  }, ({ db, input }) => {
    const words = searchable(input.search);
    let query = db.from("feedback").select("*", { count: "exact" }).order("created_at", { ascending: false });
    if (words) query = query.or(`feedback_message.ilike.%${words}%,feedback_by.ilike.%${words}%`);
    if (input.status) query = query.eq("status", input.status);
    return readPage(query, input.page, (row) => ({
      id: row.feedback_id,
      rating: row.feedback_rating,
      text: row.feedback_message,
      from: row.feedback_by,
      topics: row.topics,
      sentAt: row.created_at,
      status: row.status,
      strongWords: row.strong_words,
      reply: row.reply,
    }));
  });

  // "was" is what the admin saw. If someone changed it since, they are told instead of overwriting it.
  action("setStatus", { id, status, was: status }, async ({ db, input }) => {
    const changed = await rows(
      db.from("feedback").update({ status: input.status }).eq("feedback_id", input.id).eq("status", input.was)
        .select("feedback_id"),
    );
    if (!changed.length) throw new MiraError("changed_meanwhile");
    return done;
  });

  action("reply", { id, text: text(LIMITS.feedbackReply) }, async ({ db, caller, input }) => {
    const answered = await rows(
      db.from("feedback").update({
        reply: input.text,
        replied_by: caller.name,
        replied_at: new Date().toISOString(),
        reply_seen_at: null,
        status: "done",
      }).eq("feedback_id", input.id).is("reply", null).select("feedback_id"),
    );
    if (!answered.length) throw new MiraError("changed_meanwhile");
    return done;
  });

  action("remove", { id }, async ({ db, caller, input }) => {
    const removed = await rows(
      db.from("feedback").delete().eq("feedback_id", input.id).select("feedback_id"),
    );
    if (!removed.length) throw new MiraError("not_found");
    await logActivity(db, caller, { did: "deleted", thing: "feedback", name: "" });
    return done;
  });

  action("reports", {}, async ({ db }) => {
    const open = await rows(
      db.from("reply_reports").select("id, reason, body, created_at").is("reviewed_at", null)
        .order("created_at", { ascending: false }).limit(50),
    );
    return open.map((row) => ({ id: row.id, reason: row.reason, body: row.body, at: row.created_at }));
  });

  action("review", { id }, async ({ db, caller, input }) => {
    await rows(
      db.from("reply_reports").update({ reviewed_at: new Date().toISOString(), reviewed_by: caller.name })
        .eq("id", input.id).is("reviewed_at", null),
    );
    return done;
  });
});
