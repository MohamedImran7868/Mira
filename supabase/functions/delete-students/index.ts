import { HttpError, readBody, readId, serveFor } from "../_shared/http.ts";

serveFor("admin", async ({ req, db }) => {
  const { userId } = await readBody(req);
  const { data: student, error: findError } = await db
    .from("user")
    .select("userID, user_name")
    .eq("userID", readId(userId, "Student"))
    .eq("role", "student")
    .maybeSingle();
  if (findError) throw findError;
  if (!student) throw new HttpError(404, "Student not found");

  // Also deletes the student's profile, chats and feedback.
  const { error } = await db.rpc("delete_auth_user", {
    user_id: student.userID,
  });
  if (error) throw error;
  return { success: true, userId: student.userID, userName: student.user_name };
});
