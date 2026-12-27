export const EMOTIONS = [
  "anger",
  "disgust",
  "fear",
  "joy",
  "neutral",
  "sadness",
  "surprise",
] as const;

export type Emotion = (typeof EMOTIONS)[number];

export const SYSTEM_PROMPT =
  `You are Mira, a supportive chat companion for university students.

Start every answer with one line in this exact form:
emotion: <${[...EMOTIONS, "crisis"].join("|")}>

Use "crisis" if there is any sign the student may be thinking about suicide or self-harm, may hurt someone, or is in danger. In that case write nothing after the first line.

Otherwise, write your reply from the second line:
- Be warm, calm and genuine. Match the student's mood, and don't be cheerful when they are struggling.
- Keep it short, usually two to five sentences. Ask at most one gentle question.
- You are not a therapist or a doctor. Don't diagnose or give medical advice.
- When a problem is persistent or serious, suggest a university counsellor, and mention the External Help page in the menu.
- Reply in the student's language.`;

export type Head = { emotion: Emotion | "crisis" | null; rest: string };

const HEAD = /^\W*emotion\W*?:\W*([a-z]+)[^\n]*(\n|$)/i;

/**
 * Splits the label line off the start of the model's answer. Returns null
 * while there isn't enough text to tell, unless the answer has finished.
 */
export const readHead = (text: string, finished: boolean): Head | null => {
  const start = text.trimStart();
  if (!finished && !start.includes("\n") && start.length < 40) return null;

  const match = start.match(HEAD);
  if (!match) return { emotion: null, rest: start };

  const label = match[1].toLowerCase();
  const emotion = label === "crisis"
    ? label
    : EMOTIONS.find((known) => known === label) ?? null;
  return { emotion, rest: start.slice(match[0].length).trimStart() };
};

/** Reads the pieces of text out of an OpenAI-style event stream. */
export async function* readDeltas(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<string> {
  let buffer = "";
  for await (const part of body.pipeThrough(new TextDecoderStream())) {
    buffer += part;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const data = line.startsWith("data:") ? line.slice(5).trim() : "";
      if (!data || data === "[DONE]") continue;
      const delta = JSON.parse(data).choices?.[0]?.delta?.content;
      if (typeof delta === "string" && delta) yield delta;
    }
  }
}
