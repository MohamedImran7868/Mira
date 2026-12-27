import { requireOwnChat } from "../_shared/chats.ts";
import { readBody, readText, serveFor } from "../_shared/http.ts";

serveFor("student", async ({ req, db, caller }) => {
  const { chatId, newName } = await readBody(req);
  const { data, error } = await db
    .from("chatsession")
    .update({ chat_name: readText(newName, "Chat name") })
    .eq("chatid", await requireOwnChat(db, caller, chatId))
    .select()
    .single();
  if (error) throw error;
  return { success: true, data };
});
