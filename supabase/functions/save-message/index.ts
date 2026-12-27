import { requireOwnChat } from "../_shared/chats.ts";
import { readBody, readChoice, readText, serveFor } from "../_shared/http.ts";

serveFor("student", async ({ req, db, caller }) => {
  const { chatId, message, sender } = await readBody(req);
  const { data, error } = await db
    .from("message")
    .insert({
      chatid: await requireOwnChat(db, caller, chatId),
      message_content: readText(message, "Message", 20_000),
      sender: readChoice(sender, ["human", "bot"], "Sender"),
    })
    .select()
    .single();
  if (error) throw error;
  return { success: true, data };
});
