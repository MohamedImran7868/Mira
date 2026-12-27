import type { SupabaseClient } from "jsr:@supabase/supabase-js@2.121.0";
import { requireOwnChat } from "../_shared/chats.ts";
import { CRISIS_REPLY, isCrisis } from "../_shared/crisis.ts";
import {
  corsHeaders,
  HttpError,
  readBody,
  readText,
  serveFor,
} from "../_shared/http.ts";
import { readDeltas, readHead, SYSTEM_PROMPT } from "../_shared/reply.ts";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const DAILY_LIMIT = 40;
const HISTORY_MESSAGES = 12;

const save = async (
  db: SupabaseClient,
  chatId: string,
  sender: "human" | "bot",
  content: string,
) => {
  const { error } = await db
    .from("message")
    .insert({ chatid: chatId, sender, message_content: content });
  if (error) throw error;
};

const recentMessages = async (db: SupabaseClient, chatId: string) => {
  const { data, error } = await db
    .from("message")
    .select("sender, message_content")
    .eq("chatid", chatId)
    .order("message_timestamp", { ascending: false })
    .limit(HISTORY_MESSAGES);
  if (error) throw error;
  return data.reverse().map((row) => ({
    role: row.sender === "human" ? "user" : "assistant",
    content: String(row.message_content).slice(0, 2_000),
  }));
};

const askModel = async (
  messages: { role: string; content: string }[],
): Promise<ReadableStream<Uint8Array>> => {
  const account = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const token = Deno.env.get("CLOUDFLARE_API_TOKEN");
  if (!account || !token) throw new Error("The Cloudflare secrets are not set");

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
        stream: true,
        max_completion_tokens: 400,
        temperature: 0.7,
        chat_template_kwargs: { enable_thinking: false },
      }),
      signal: AbortSignal.timeout(60_000),
    },
  );
  if (!response.ok || !response.body) {
    console.error("The model refused:", response.status, await response.text());
    throw new HttpError(503, "Mira can't reply right now");
  }
  return response.body;
};

/** Sends the reply as one JSON object per line, and saves it at the end. */
const streamReply = (
  db: SupabaseClient,
  chatId: string,
  write: (send: (chunk: string) => void) => Promise<string | null>,
): Response => {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      let reply = "";
      let open = true;
      const line = (data: unknown) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
        } catch {
          open = false; // The student left. Still finish and save the reply.
        }
      };
      try {
        const emotion = await write((chunk) => {
          reply += chunk;
          line({ chunk, done: false });
        });
        if (!reply.trim()) throw new Error("The model sent an empty reply");
        await save(db, chatId, "bot", reply);
        line({ chunk: "", done: true, emotion });
      } catch (err) {
        console.error(err);
        line({ chunk: "", done: true, error: true });
      }
      if (open) controller.close();
    },
  });
  // This content type makes supabase-js hand the page the stream as it arrives.
  return new Response(body, {
    headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
  });
};

serveFor("student", async ({ req, db, caller }) => {
  const input = await readBody(req);
  const chatId = await requireOwnChat(db, caller, input.chatId);
  const message = readText(input.message, "Message", 2_000).trim();

  // Checked before the daily limit, so help is never held back by it.
  const crisis = isCrisis(message);
  if (!crisis) {
    const { data: allowed, error } = await db.rpc("use_chat_turn", {
      p_user_id: caller.id,
      p_limit: DAILY_LIMIT,
    });
    if (error) throw error;
    if (!allowed) {
      throw new HttpError(429, "You've reached today's message limit");
    }
  }

  await save(db, chatId, "human", message);

  if (crisis) {
    return streamReply(db, chatId, async (send) => {
      send(CRISIS_REPLY);
      return "crisis";
    });
  }

  const answer = await askModel(await recentMessages(db, chatId));
  return streamReply(db, chatId, async (send) => {
    let pending = "";
    let emotion: string | null = null;
    let labelRead = false;
    const takeHead = (finished: boolean) => {
      const head = readHead(pending, finished);
      if (!head) return;
      labelRead = true;
      emotion = head.emotion;
      if (emotion === "crisis") send(CRISIS_REPLY);
      else if (head.rest) send(head.rest);
    };

    for await (const delta of readDeltas(answer)) {
      if (labelRead) send(delta);
      else {
        pending += delta;
        takeHead(false);
      }
      if (emotion === "crisis") return emotion;
    }
    if (!labelRead) takeHead(true);
    return emotion;
  });
});
