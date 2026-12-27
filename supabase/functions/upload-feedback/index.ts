import { feedbackEmail, sendEmail } from "../_shared/email.ts";
import {
  HttpError,
  readBody,
  readChoice,
  readText,
  serveFor,
} from "../_shared/http.ts";

serveFor("student", async ({ req, db, caller }) => {
  const body = await readBody(req);
  const feedback = (body.feedback ?? {}) as Record<string, unknown>;
  const title = readText(feedback.title, "Title");
  const rating = Number(feedback.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new HttpError(400, "Rating must be from 1 to 5");
  }

  const { data, error } = await db
    .from("feedback")
    .insert({
      feedback_title: title,
      feedback_category: readChoice(
        feedback.category,
        ["general", "bug", "feature", "improvement", "response"],
        "Category",
      ),
      feedback_rating: rating,
      feedback_message: readText(feedback.message, "Message", 5_000),
      feedback_by: caller.name,
      user_Id: caller.studentId,
    })
    .select()
    .single();
  if (error) throw error;

  await sendEmail({
    to: caller.email,
    subject: "Feedback Received | MIRA",
    html: feedbackEmail({ name: caller.name, title }),
  });

  return {
    success: true,
    feedbackId: data.feedback_id,
    feedbackName: data.feedback_title,
  };
});
