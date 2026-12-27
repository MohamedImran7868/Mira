import { serveFor } from "../_shared/http.ts";

serveFor("student", async ({ db, caller }) => {
  const { data, error } = await db
    .from("chatsession")
    .select("*")
    .eq("studentid", caller.studentId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
});
