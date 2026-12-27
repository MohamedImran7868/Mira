import { requireOwnChat } from "../_shared/chats.ts";
import { readBody, serveFor } from "../_shared/http.ts";

serveFor("student", async ({ req, db, caller }) => {
  const { chatId } = await readBody(req);
  const { data, error } = await db
    .from("message")
    .select("*")
    .eq("chatid", await requireOwnChat(db, caller, chatId))
    .order("message_timestamp", { ascending: true });
  if (error) throw error;
  return data;
});
