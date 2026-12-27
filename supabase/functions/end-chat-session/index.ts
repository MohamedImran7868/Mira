import { requireOwnChat } from "../_shared/chats.ts";
import { readBody, serveFor } from "../_shared/http.ts";

serveFor("student", async ({ req, db, caller }) => {
  const { chatId } = await readBody(req);
  const { data, error } = await db
    .from("chatsession")
    .update({ end_date: new Date().toISOString() })
    .eq("chatid", await requireOwnChat(db, caller, chatId))
    .select()
    .single();
  if (error) throw error;
  return { success: true, data };
});
