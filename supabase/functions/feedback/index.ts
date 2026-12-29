import { list, oneOf, text, whole } from "../_shared/check.ts";
import { LIMITS } from "../_shared/contract/limits.ts";
import { rows } from "../_shared/database.ts";
import { done, limit, serveActions } from "../_shared/serve.ts";
import { hasStrongWords } from "../_shared/words.ts";

serveActions("feedback", "user", (action) => {
  action("send", {
    rating: whole(1, 5),
    text: text(LIMITS.feedback),
    topics: list(oneOf(["replies", "speed", "broken", "idea"]), 4),
  }, async (context) => {
    const { db, caller, input } = context;
    await limit(context, "feedback", { seconds: 3_600, times: 5 });
    await rows(
      db.from("feedback").insert({
        user_Id: caller.studentId,
        feedback_category: "general",
        feedback_rating: input.rating,
        feedback_message: input.text,
        feedback_by: caller.name,
        topics: [...new Set(input.topics)],
        strong_words: hasStrongWords(input.text),
      }),
    );
    return done;
  });

  // Reading the answers marks them as seen, so the note on Today goes away.
  action("answers", {}, async ({ db, caller }) => {
    const answered = await rows(
      db.from("feedback").select("feedback_id, feedback_message, created_at, reply, replied_by, reply_seen_at")
        .eq("user_Id", caller.studentId).not("reply", "is", null).order("replied_at", { ascending: false }).limit(20),
    );
    if (answered.some((row) => !row.reply_seen_at)) {
      await rows(
        db.from("feedback").update({ reply_seen_at: new Date().toISOString() })
          .eq("user_Id", caller.studentId).not("reply", "is", null).is("reply_seen_at", null),
      );
    }
    return answered.map((row) => ({
      id: row.feedback_id,
      mine: row.feedback_message,
      sentAt: row.created_at,
      from: row.replied_by ?? "",
      text: row.reply ?? "",
    }));
  });
});
