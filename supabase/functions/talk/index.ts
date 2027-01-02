import type { Chat, GuestLine, TalkEvent } from "../_shared/contract/api.ts";
import { BUILT_IN_HELPLINES } from "../_shared/contract/helplines.ts";
import { LIMITS } from "../_shared/contract/limits.ts";
import { CHAT_COLUMNS, nameFrom, requireOwnChat, toChat } from "../_shared/chats.ts";
import { bool, id, language, list, MiraError, object, oneOf, optional, text } from "../_shared/check.ts";
import { askAi, type Turn } from "../_shared/ai.ts";
import { crisisReply, isCrisis, languageOf } from "../_shared/crisis.ts";
import { connect, type Database, maybe, rows, scramble, today } from "../_shared/database.ts";
import { readPreferences, START_PREFERENCES } from "../_shared/preferences.ts";
import { MOOD_OF, readDeltas, readHead, systemPrompt } from "../_shared/reply.ts";
import { type Context, corsFor, enter, identify, readRequest, serve } from "../_shared/serve.ts";
import { readHelplines, readSettings } from "../_shared/settings.ts";
import { checkHuman } from "../_shared/sign-up-checks.ts";

const REMEMBERED = 12;

const input = object({
  chatId: optional(id),
  clientId: id,
  message: text(LIMITS.message),
  language,
  guest: optional(object({
    history: list(
      object({ from: oneOf(["me", "mira"]), text: text(20_000), seal: optional(text(100)) }),
      LIMITS.guestHistory,
    ),
    robotToken: optional(text(4_096)),
    agreed: bool,
  })),
});
type Input = ReturnType<typeof input>;

type Send = (event: TalkEvent) => void;
/** What differs between a guest and a person with an account. */
type Talk = {
  history: Turn[];
  prompt: string;
  /** Keeps the finished reply and says what the site needs to know about it. */
  finish: (reply: string, emotion: keyof typeof MOOD_OF | null, isCrisisReply: boolean) => Promise<TalkEvent>;
  giveBack: () => Promise<void>;
  /** Returns the message to the day's count, at most once. */
  returnTurn: () => Promise<void>;
};

const once = (run: () => Promise<unknown>): () => Promise<void> => {
  let isDone = false;
  return async () => {
    if (isDone) return;
    isDone = true;
    await run();
  };
};

const call = async (db: Database, name: string, values: Record<string, unknown>) => {
  const { data, error } = await db.rpc(name, values);
  if (error) throw error;
  return data;
};

// ---------- a person with an account ----------
/** The same message sent twice is found by its number, so "Try again" never saves or counts it twice. */
const findSent = async (db: Database, accountId: string, clientId: string) => {
  const sent = await maybe(
    db.from("message").select(`messageid, message_timestamp, chatsession!inner(${CHAT_COLUMNS}, user_account_id)`)
      .eq("client_id", clientId).eq("chatsession.user_account_id", accountId).maybeSingle(),
  );
  if (!sent) return null;
  const chat = toChat([sent.chatsession].flat()[0] as Parameters<typeof toChat>[0]);
  const reply = await maybe(
    db.from("message").select("messageid, message_content").eq("chatid", chat.id).eq("sender", "bot")
      .gt("message_timestamp", sent.message_timestamp).order("message_timestamp").limit(1).maybeSingle(),
  );
  return { chat, reply };
};

const openChat = async (db: Database, accountId: string, asked: Input, isDanger: boolean): Promise<[Chat, boolean]> => {
  if (asked.chatId) return [await requireOwnChat(db, { accountId }, asked.chatId), false];
  const created = await rows(
    // After a message that needs help, the list shows the date and not the words.
    db.from("chatsession").insert({ user_account_id: accountId, chat_name: isDanger ? "" : nameFrom(asked.message) })
      .select(CHAT_COLUMNS).single(),
  );
  await call(db, "count_total", { p_field: "chats" });
  return [toChat(created), true];
};

const remembered = async (db: Database, chatId: string): Promise<Turn[]> => {
  const recent = await rows(
    db.from("message").select("sender, message_content").eq("chatid", chatId)
      .order("message_timestamp", { ascending: false }).limit(REMEMBERED),
  );
  return recent.reverse().map((row) => ({
    role: row.sender === "human" ? "user" : "assistant",
    content: String(row.message_content).slice(0, LIMITS.message),
  }));
};

const talkAsUser = async (
  { db, caller }: { db: Database; caller: Pick<Context<"user">["caller"], "id" | "accountId"> },
  asked: Input,
  isDanger: boolean,
  send: Send,
): Promise<Talk | "answered"> => {
  const sent = await findSent(db, caller.accountId, asked.clientId);
  if (sent?.reply) {
    send({ type: "chat", chat: sent.chat });
    send({ type: "text", text: sent.reply.message_content });
    send({ type: "done", messageId: sent.reply.messageid, crisis: isDanger, left: null });
    return "answered";
  }

  const settings = await readSettings(db);
  if (!isDanger) {
    if (settings.paused) throw new MiraError("paused");
    const allowed = await call(db, "use_chat_turn", { p_user_id: caller.id, p_limit: settings.userDaily });
    if (!allowed) throw new MiraError("daily_limit");
  }
  const returnTurn = once(async () => {
    if (!isDanger) await call(db, "give_turn_back", { p_user: caller.id, p_connection: null });
  });

  let chat: Chat;
  let isNew = false;
  try {
    [chat, isNew] = sent ? [sent.chat, false] : await openChat(db, caller.accountId, asked, isDanger);
    if (!sent) {
      await rows(
        db.from("message").insert({
          chatid: chat.id,
          sender: "human",
          message_content: asked.message,
          client_id: asked.clientId,
        }),
      );
    }
  } catch (error) {
    await returnTurn();
    throw error;
  }
  send({ type: "chat", chat });

  const preferences = await readPreferences(db, caller.id);
  return {
    history: await remembered(db, chat.id),
    prompt: systemPrompt(preferences, asked.language),
    returnTurn,
    giveBack: async () => {
      await returnTurn();
      // The words go back into the writing box, so nothing is left behind here.
      if (isNew) await rows(db.from("chatsession").delete().eq("chatid", chat.id));
      else await rows(db.from("message").delete().eq("chatid", chat.id).eq("client_id", asked.clientId));
    },
    finish: async (reply, emotion, isCrisisReply) => {
      const saved = await rows(
        db.from("message").insert({ chatid: chat.id, sender: "bot", message_content: reply, emotion })
          .select("messageid, message_timestamp").single(),
      );
      await rows(
        db.from("chatsession").update({
          last_message_at: saved.message_timestamp,
          ...(isCrisisReply && isNew ? { chat_name: "" } : {}),
        }).eq("chatid", chat.id),
      );
      if (emotion && preferences.guessMood) {
        await call(db, "save_mood", { p_user: caller.id, p_day: today(), p_mood: MOOD_OF[emotion], p_source: "guess" });
      }
      const usage = await maybe(
        db.from("chat_usage").select("messages").eq("user_id", caller.id).eq("day", today()).maybeSingle(),
      );
      return {
        type: "done",
        messageId: saved.messageid,
        crisis: isCrisisReply,
        left: Math.max(0, settings.userDaily - (usage?.messages ?? 0)),
      };
    },
  };
};

// ---------- a guest ----------
/** The seal proves that a reply is Mira's own, both here and when the chat is brought to an account. */
const seal = (reply: string): Promise<string> => scramble(`reply:${reply}`);

const hasTalked = async (history: GuestLine[]): Promise<boolean> => {
  const last = history.findLast((line) => line.from === "mira");
  return last !== undefined && last.seal === await seal(last.text);
};

const talkAsGuest = async (context: Context<"anyone">, asked: Input, isDanger: boolean): Promise<Talk> => {
  const { db, address } = context;
  const { history, robotToken, agreed } = asked.guest ?? { history: [], agreed: false };
  const settings = await readSettings(db);
  const connection = await scramble(`guest:${today()}:${address}`);
  if (!isDanger) {
    if (settings.paused) throw new MiraError("paused");
    if (!settings.guestsOn || settings.protectedUntil) throw new MiraError("guests_off");
    if (!agreed) throw new MiraError("required", "agreed");
    if (!await hasTalked(history)) await checkHuman(context, robotToken, "talk");
    const turn = await call(db, "take_guest_turn", {
      p_connection: connection,
      p_each: settings.guestDaily,
      p_pool: settings.guestPool,
    });
    if (turn !== "ok") throw new MiraError(turn);
  }
  const returnTurn = once(async () => {
    if (!isDanger) await call(db, "give_turn_back", { p_user: null, p_connection: connection });
  });
  return {
    returnTurn,
    history: [...history, { from: "me", text: asked.message }].map((line) => ({
      role: line.from === "me" ? "user" : "assistant",
      content: line.text.slice(0, LIMITS.message),
    })),
    prompt: systemPrompt(START_PREFERENCES, asked.language),
    giveBack: returnTurn,
    // Nothing a guest writes is saved. Only the count goes up.
    finish: async (reply, _emotion, isCrisisReply) => {
      if (!history.length) await call(db, "count_total", { p_field: "guest_chats" });
      const usage = await maybe(
        db.from("guest_usage").select("messages").eq("connection", connection).eq("day", today()).maybeSingle(),
      );
      return {
        type: "done",
        messageId: null,
        crisis: isCrisisReply,
        left: Math.max(0, settings.guestDaily - (usage?.messages ?? 0)),
        seal: await seal(reply),
      };
    },
  };
};

// ---------- the reply ----------
const answerFromAi = async (
  { history, prompt }: Talk,
  send: (text: string) => void,
): Promise<keyof typeof MOOD_OF | "crisis" | null> => {
  const answer = await askAi([{ role: "system", content: prompt }, ...history]);
  let pending = "";
  let head: ReturnType<typeof readHead> = null;
  const readStart = (finished: boolean) => {
    head = readHead(pending, finished);
    if (head && head.emotion !== "crisis" && head.rest) send(head.rest);
    return head;
  };
  for await (const delta of readDeltas(answer)) {
    if (head) {
      send(delta);
      continue;
    }
    pending += delta;
    if (readStart(false)?.emotion === "crisis") return "crisis";
  }
  return (head ?? readStart(true))?.emotion ?? null;
};

const reply = async (context: Context<"anyone">, asked: Input, isDanger: boolean, send: Send): Promise<void> => {
  const { db, caller } = context;
  const started = Date.now();
  const talk = caller?.accountId
    ? await talkAsUser({ db, caller: { id: caller.id, accountId: caller.accountId } }, asked, isDanger, send)
    : await talkAsGuest(context, asked, isDanger);
  if (talk === "answered") return;

  let text = "";
  const say = (part: string) => {
    text += part;
    send({ type: "text", text: part });
  };
  const sayHelplines = async () => {
    say(crisisReply(languageOf(asked.message, asked.language), await readHelplines(db)));
    await call(db, "count_total", { p_field: "crisis_replies" });
  };
  try {
    let emotion: Awaited<ReturnType<typeof answerFromAi>> = "crisis";
    if (isDanger) await sayHelplines();
    else {
      let isFirst = true;
      emotion = await answerFromAi(talk, (part) => {
        if (isFirst) void noteReplyTime(db, Date.now() - started);
        isFirst = false;
        say(part);
      });
      if (emotion === "crisis") {
        // A reply that shows the helplines never counts towards the day's messages.
        await talk.returnTurn();
        await sayHelplines();
      }
    }
    if (!text.trim()) throw new MiraError("reply_cut");
    const last = await talk.finish(text, emotion === "crisis" ? null : emotion, emotion === "crisis");
    await call(db, "count_message", { p_guest: !caller });
    send(last);
  } catch (error) {
    await talk.giveBack();
    if (error instanceof MiraError) throw error;
    console.error("The reply failed:", (error as Error).name, (error as { code?: string }).code ?? "");
    throw new MiraError(text ? "reply_cut" : "mira_busy");
  }
};

/** Supabase would stop the function when the person closes the page, before the reply is saved. */
const keepRunning = (work: Promise<void>): void => {
  const { EdgeRuntime } = globalThis as { EdgeRuntime?: { waitUntil: (work: Promise<void>) => void } };
  EdgeRuntime?.waitUntil(work);
};

const noteReplyTime = async (db: Database, tookMs: number): Promise<void> => {
  const { error } = await db.from("reply_times").insert({ took_ms: tookMs });
  if (error) console.error("The reply time wasn't saved:", error.code);
};

/** Help is never held back, not even when the database is down. */
const answerDangerAnyway = (asked: Input, send: Send): void => {
  const helplines = crisisReply(languageOf(asked.message, asked.language), BUILT_IN_HELPLINES);
  send({ type: "text", text: helplines });
  send({ type: "done", messageId: null, crisis: true, left: null });
};

serve(async (req) => {
  const asked = input(await readRequest(req), "request");
  const isDanger = isCrisis(asked.message);
  // Checked before every limit and block.
  const context = isDanger ? await identify(req, connect()).catch(() => null) : await enter(req, "anyone", "talk");
  if (context?.caller && !context.caller.accountId) throw new MiraError("no_access");
  if (context && !context.caller && !asked.guest) throw new MiraError("sign_in_needed");

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      let isOpen = true;
      let hasText = false;
      const send: Send = (event) => {
        if (event.type === "text") hasText = true;
        if (!isOpen) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          isOpen = false; // The person left. The reply is still finished and saved.
        }
      };
      const run = async () => {
        try {
          if (!context) throw new MiraError("mira_busy");
          await reply(context, asked, isDanger, send);
        } catch (error) {
          if (isDanger && !hasText) answerDangerAnyway(asked, send);
          else if (isDanger) send({ type: "done", messageId: null, crisis: true, left: null });
          else send({ type: "error", code: error instanceof MiraError ? error.code : "mira_busy" });
        }
        if (isOpen) controller.close();
      };
      keepRunning(run());
    },
  });
  // This content type makes supabase-js hand the page the stream as it arrives.
  return new Response(body, { headers: { ...corsFor(req), "Content-Type": "text/event-stream" } });
});
