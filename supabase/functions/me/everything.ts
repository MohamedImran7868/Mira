import { type Database, maybe, rows } from "../_shared/database.ts";
import { readPreferences } from "../_shared/preferences.ts";
import type { Caller } from "../_shared/serve.ts";

/** Everything Mira holds about one person, in plain words, for their own copy. */
export const collectEverything = async (db: Database, caller: Caller): Promise<Record<string, unknown>> => {
  const mine = <T extends string>(table: string, columns: T, order: string) =>
    rows(db.from(table).select(columns).eq("user_id", caller.id).order(order));

  const [profile, preferences, moods, journal, saved, card, reminder, consents, chats, feedback] = await Promise.all([
    rows(db.from("user").select("user_name, user_email, created_at").eq("userID", caller.id).single()),
    readPreferences(db, caller.id),
    mine("moods", "day, mood, source", "day"),
    mine("journal_pages", "day, mood, body", "created_at"),
    mine("saved_replies", "body, chat_name, created_at", "created_at"),
    maybe(db.from("support_cards").select("helps, avoid, who, phone, note").eq("user_id", caller.id).maybeSingle()),
    maybe(db.from("reminders").select("is_on, at, days, purpose").eq("user_id", caller.id).maybeSingle()),
    mine("consents", "kind, version, language, agreed, created_at", "created_at"),
    caller.accountId
      ? rows(
        db.from("chatsession").select(
          "chat_name, created_at, message(sender, message_content, message_timestamp, helpful)",
        )
          .eq("user_account_id", caller.accountId).order("created_at")
          .order("message_timestamp", { referencedTable: "message" }),
      )
      : [],
    caller.accountId
      ? rows(
        db.from("feedback").select("feedback_rating, feedback_message, created_at, reply").eq(
          "user_Id",
          caller.accountId,
        )
          .order("created_at"),
      )
      : [],
  ]);

  return {
    account: { name: profile.user_name, email: profile.user_email, joined: profile.created_at },
    choices: preferences,
    chats: chats.map((chat) => ({
      name: chat.chat_name,
      started: chat.created_at,
      messages: chat.message.map((message) => ({
        from: message.sender === "human" ? "me" : "Mira",
        at: message.message_timestamp,
        text: message.message_content,
        helpful: message.helpful,
      })),
    })),
    moods,
    journal,
    savedReplies: saved,
    supportCard: card,
    reminder,
    feedback: feedback.map((entry) => ({
      rating: entry.feedback_rating,
      text: entry.feedback_message,
      at: entry.created_at,
      reply: entry.reply,
    })),
    consents,
  };
};
