import { serveFor } from "../_shared/http.ts";

serveFor("student", async ({ db, caller }) => {
  const { data, error } = await db
    .from("chatsession")
    .insert({ studentid: caller.studentId })
    .select()
    .single();
  if (error) throw error;
  return data;
});
