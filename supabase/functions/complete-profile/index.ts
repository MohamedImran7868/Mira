import { readBody, readText, serveFor } from "../_shared/http.ts";

serveFor("admin", async ({ req, db, caller }) => {
  const { data } = await readBody(req);
  const { name, contact } = (data ?? {}) as Record<string, unknown>;
  const userName = readText(name, "Name");
  const adminContact = readText(contact, "Contact", 30);
  const updated_at = new Date().toISOString();

  const { error: adminError } = await db
    .from("admin")
    .update({ admin_contact: adminContact, updated_at })
    .eq("userID", caller.id);
  if (adminError) throw adminError;

  const { data: user, error: userError } = await db
    .from("user")
    .update({ user_name: userName, isProfile_set: "set", updated_at })
    .eq("userID", caller.id)
    .select()
    .single();
  if (userError) throw userError;
  return user;
});
