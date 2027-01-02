import { CHAT_COLUMNS, nameFrom, requireOwnChat, requireOwnMessage, toChat } from "../_shared/chats.ts";
import { id, list, MiraError, nullable, object, oneOf, optional, text } from "../_shared/check.ts";
import { LIMITS } from "../_shared/contract/limits.ts";
import { isCrisis } from "../_shared/crisis.ts";
import { rows, scramble } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";

const REPLY_LENGTH = 20_000;

serveActions("chats", "user", (action) => {
  action("list", {}, async ({ db, caller }) => {
    const chats = await rows(
      db.from("chatsession").select(CHAT_COLUMNS).eq("user_account_id", caller.accountId)
        .order("last_message_at", { ascending: false }).limit(500),
    );
    return chats.map(toChat);
  });

  action("read", { chatId: id }, async ({ db, caller, input }) => {
    const chat = await requireOwnChat(db, caller, input.chatId);
    const [messages, saved] = await Promise.all([
      rows(
        db.from("message").select("messageid, sender, message_content, message_timestamp, helpful, reported")
          .eq("chatid", chat.id).order("message_timestamp").limit(1_000),
      ),
      rows(db.from("saved_replies").select("id, message_id").eq("user_id", caller.id).not("message_id", "is", null)),
    ]);
    const savedId = new Map(saved.map((entry) => [entry.message_id, entry.id]));
    return messages.map((row) => ({
      id: row.messageid,
      from: row.sender === "human" ? "me" : "mira",
      text: row.message_content,
      at: row.message_timestamp,
      helpful: row.helpful,
      reported: row.reported,
      savedId: savedId.get(row.messageid) ?? null,
    }));
  });

  action("rename", { chatId: id, name: text(LIMITS.chatName) }, async ({ db, caller, input }) => {
    const chat = await requireOwnChat(db, caller, input.chatId);
    await rows(db.from("chatsession").update({ chat_name: input.name }).eq("chatid", chat.id));
    return done;
  });

  action("remove", { chatId: id }, async ({ db, caller, input }) => {
    const chat = await requireOwnChat(db, caller, input.chatId);
    await rows(db.from("chatsession").delete().eq("chatid", chat.id));
    return done;
  });

  action("removeAll", {}, async ({ db, caller }) => {
    const { error } = await db.rpc("delete_all_chats", { p_user: caller.id });
    if (error) throw error;
    return done;
  });

  action("search", { words: text(100) }, async ({ db, caller, input }) => {
    const { data, error } = await db.rpc("search_chats", { p_user: caller.id, p_words: input.words });
    if (error) throw error;
    return (data as { chat_id: string; name: string; last_message_at: string; found: string | null }[]).map((row) => ({
      ...toChat({ chatid: row.chat_id, chat_name: row.name, last_message_at: row.last_message_at }),
      found: row.found,
    }));
  });

  // Admins see the share of helpful replies each week, never which reply.
  action("mark", { messageId: id, helpful: nullable(oneOf([1, -1])) }, async ({ db, caller, input }) => {
    const message = await requireOwnMessage(db, caller, input.messageId);
    if (message.sender !== "bot") throw new MiraError("not_valid");
    if (message.helpful === input.helpful) return done;
    await rows(db.from("message").update({ helpful: input.helpful }).eq("messageid", message.id));
    const count = (mark: number | null, by: number) =>
      mark === null ? null : db.rpc("count_total", { p_field: mark === 1 ? "helpful" : "unhelpful", p_by: by });
    await count(message.helpful, -1);
    await count(input.helpful, 1);
    return done;
  });

  action("report", {
    messageId: id,
    reason: oneOf(["harmful", "wrong", "misunderstood", "cold"]),
  }, async ({ db, caller, input }) => {
    const message = await requireOwnMessage(db, caller, input.messageId);
    if (message.sender !== "bot") throw new MiraError("not_valid");
    const fresh = await rows(
      db.from("message").update({ reported: true }).eq("messageid", message.id).eq("reported", false).select(
        "messageid",
      ),
    );
    // The report holds a copy of this one reply and no name.
    if (fresh.length) await rows(db.from("reply_reports").insert({ reason: input.reason, body: message.body }));
    return done;
  });

  // Someone who signs up from a guest chat can bring it along. The seal proves Mira wrote each reply.
  action("bringGuestChat", {
    lines: list(
      object({ from: oneOf(["me", "mira"]), text: text(REPLY_LENGTH), seal: optional(text(100)) }),
      200,
    ),
  }, async ({ db, caller, input }) => {
    const first = input.lines.find((line) => line.from === "me");
    if (!first) throw new MiraError("required");
    for (const line of input.lines) {
      if (line.from === "me" && line.text.length > LIMITS.message) throw new MiraError("too_long");
      if (line.from === "mira" && line.seal !== await scramble(`reply:${line.text}`)) throw new MiraError("not_valid");
    }
    const chat = await rows(
      db.from("chatsession").insert({
        user_account_id: caller.accountId,
        chat_name: isCrisis(first.text) ? "" : nameFrom(first.text),
      }).select("chatid").single(),
    );
    const start = Date.now() - input.lines.length;
    await rows(
      db.from("message").insert(input.lines.map((line, index) => ({
        chatid: chat.chatid,
        sender: line.from === "me" ? "human" : "bot",
        message_content: line.text,
        message_timestamp: new Date(start + index).toISOString(),
      }))),
    );
    return { chatId: chat.chatid };
  });
});
