import { HttpError, readBody, readId, serveFor } from "../_shared/http.ts";

serveFor("admin", async ({ req, db }) => {
  const { feedbackId } = await readBody(req);
  const { data, error } = await db
    .from("feedback")
    .delete()
    .eq("feedback_id", readId(feedbackId, "Feedback"))
    .select()
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, "Feedback not found");
  return {
    success: true,
    feedbackId: data.feedback_id,
    feedbackName: data.feedback_title,
  };
});
