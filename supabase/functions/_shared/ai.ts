import { MiraError } from "./check.ts";
import { env } from "./database.ts";

export const MODEL = "@cf/google/gemma-4-26b-a4b-it";
export type Turn = { role: "system" | "user" | "assistant"; content: string };

/** AI_URL points tests at a stand-in. The real address needs the Cloudflare account. */
const address = (): string =>
  Deno.env.get("AI_URL") ??
    `https://api.cloudflare.com/client/v4/accounts/${env("CLOUDFLARE_ACCOUNT_ID")}/ai/v1/chat/completions`;

export const askAi = async (
  messages: Turn[],
  { longest = 400, wait = 60_000 } = {},
): Promise<ReadableStream<Uint8Array>> => {
  const response = await fetch(address(), {
    method: "POST",
    headers: { Authorization: `Bearer ${env("CLOUDFLARE_API_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages,
      stream: true,
      max_completion_tokens: longest,
      temperature: 0.7,
      chat_template_kwargs: { enable_thinking: false },
    }),
    signal: AbortSignal.timeout(wait),
  });
  if (!response.ok || !response.body) {
    // The free replies for the day run out here too.
    console.error("The AI refused:", response.status);
    await response.body?.cancel();
    throw new MiraError("mira_busy");
  }
  return response.body;
};
