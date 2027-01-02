import type { Chat } from "./contract/api.ts";
import { MiraError } from "./check.ts";
import { type Database, maybe } from "./database.ts";
import type { Caller } from "./serve.ts";

type Row = { chatid: string; chat_name: string | null; last_message_at: string };
export const CHAT_COLUMNS = "chatid, chat_name, last_message_at";

/** An empty name means the site shows the date instead. "New Chat" is what the site used to save. */
export const toChat = (row: Row): Chat => ({
  id: row.chatid,
  name: row.chat_name === "New Chat" ? "" : row.chat_name ?? "",
  lastMessageAt: row.last_message_at,
});

type Owner = Pick<Caller, "accountId">;

/** Another person's chat looks the same as one that never existed. */
export const requireOwnChat = async (db: Database, caller: Owner, chatId: string): Promise<Chat> => {
  const row = await maybe(
    db.from("chatsession").select(CHAT_COLUMNS).eq("chatid", chatId).eq("user_account_id", caller.accountId)
      .maybeSingle(),
  );
  if (!row) throw new MiraError("not_found");
  return toChat(row);
};

export type OwnMessage = { id: string; body: string; sender: "human" | "bot"; helpful: number | null; chat: Chat };

export const requireOwnMessage = async (db: Database, caller: Owner, messageId: string): Promise<OwnMessage> => {
  const row = await maybe(
    db.from("message").select(
      `messageid, message_content, sender, helpful, chatsession!inner(${CHAT_COLUMNS}, user_account_id)`,
    )
      .eq("messageid", messageId).eq("chatsession.user_account_id", caller.accountId).maybeSingle(),
  );
  if (!row) throw new MiraError("not_found");
  const chat = [row.chatsession].flat()[0] as Row;
  return { id: row.messageid, body: row.message_content, sender: row.sender, helpful: row.helpful, chat: toChat(chat) };
};

/** The first few words of a message, for the list of chats. */
export const nameFrom = (message: string): string => {
  const words = message.replace(/\s+/g, " ").trim();
  if (words.length <= 40) return words;
  const cut = words.slice(0, 40);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 15 ? cut.lastIndexOf(" ") : 40)}…`;
};
