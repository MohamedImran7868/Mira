import { requireOwnChat } from "../_shared/chats.ts";
import { readBody, serveFor } from "../_shared/http.ts";

serveFor("student", async ({ req, db, caller }) => {
  const { chatId } = await readBody(req);
  const { error } = await db
    .from("chatsession")
    .delete()
    .eq("chatid", await requireOwnChat(db, caller, chatId));
  if (error) throw error;
  return { success: true };
});
