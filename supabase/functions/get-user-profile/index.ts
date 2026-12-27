import { serveFor } from "../_shared/http.ts";

serveFor("signed-in", async ({ db, caller }) => {
  const { data: userData, error } = await db
    .from("user")
    .select("*")
    .eq("userID", caller.id)
    .single();
  if (error) throw error;

  const { data: roleData, error: roleError } = await db
    .from(caller.role === "admin" ? "admin" : "students")
    .select("*")
    .eq("userID", caller.id)
    .maybeSingle();
  if (roleError) throw roleError;

  return { userData, roleData: roleData ?? {} };
});
