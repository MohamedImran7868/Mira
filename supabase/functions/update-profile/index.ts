import { readBody, readText, serveFor } from "../_shared/http.ts";

serveFor("student", async ({ req, db, caller }) => {
  const { updates } = await readBody(req);
  const { name, id } = (updates ?? {}) as Record<string, unknown>;
  const userName = readText(name, "Name");
  const studentNumber = readText(id, "Student ID", 10);
  const updated_at = new Date().toISOString();

  const { data: user, error: userError } = await db
    .from("user")
    .update({ user_name: userName, updated_at })
    .eq("userID", caller.id)
    .select()
    .single();
  if (userError) throw userError;

  const { data: student, error: studentError } = await db
    .from("students")
    .update({ id: studentNumber, updated_at })
    .eq("userID", caller.id)
    .select()
    .single();
  if (studentError) throw studentError;

  return { ...user, ...student };
});
