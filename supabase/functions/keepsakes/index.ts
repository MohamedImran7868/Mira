import { requireOwnMessage } from "../_shared/chats.ts";
import { id, list, MiraError, optionalText, text } from "../_shared/check.ts";
import { LIMITS } from "../_shared/contract/limits.ts";
import { maybe, rows } from "../_shared/database.ts";
import { done, serveActions } from "../_shared/serve.ts";

const cardLines = list(text(LIMITS.cardLine), LIMITS.cardLines);

serveActions("keepsakes", "user", (action) => {
  action("saved", {}, async ({ db, caller }) => {
    const saved = await rows(
      db.from("saved_replies").select("id, body, chat_name, created_at").eq("user_id", caller.id)
        .order("created_at", { ascending: false }).limit(500),
    );
    return saved.map((row) => ({ id: row.id, body: row.body, chatName: row.chat_name, savedAt: row.created_at }));
  });

  action("save", { messageId: id }, async ({ db, caller, input }) => {
    const message = await requireOwnMessage(db, caller, input.messageId);
    if (message.sender !== "bot") throw new MiraError("not_valid");
    // A copy, so it stays when the chat is deleted.
    return await rows(
      db.from("saved_replies").upsert({
        user_id: caller.id,
        message_id: message.id,
        body: message.body,
        chat_name: message.chat.name,
      }, { onConflict: "user_id,message_id" }).select("id").single(),
    );
  });

  action("remove", { id }, async ({ db, caller, input }) => {
    await rows(db.from("saved_replies").delete().eq("id", input.id).eq("user_id", caller.id));
    return done;
  });

  action("card", {}, async ({ db, caller }) => {
    const card = await maybe(
      db.from("support_cards").select("helps, avoid, who, phone, note").eq("user_id", caller.id).maybeSingle(),
    );
    return card ?? { helps: [], avoid: [], who: "", phone: "", note: "" };
  });

  action("saveCard", {
    helps: cardLines,
    avoid: cardLines,
    who: optionalText(LIMITS.name),
    phone: optionalText(LIMITS.phone),
    note: optionalText(LIMITS.cardNote),
  }, async ({ db, caller, input }) => {
    await rows(
      db.from("support_cards").upsert({ user_id: caller.id, ...input, updated_at: new Date().toISOString() }),
    );
    return done;
  });
});
