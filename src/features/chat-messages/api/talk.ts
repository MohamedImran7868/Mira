import type { TalkEvent, TalkInput } from "@contract/api.ts";
import { requestServer } from "@/shared/api";
import { AppError } from "@/shared/errors";

/** How long a reply may stay silent before we stop waiting. */
const LONGEST_SILENCE = 45_000;

/** Splits what arrives into whole lines and keeps the unfinished end for later. */
export const readLines = (waiting: string, arrived: string): { lines: string[]; rest: string } => {
  const parts = (waiting + arrived).split("\n");
  const rest = parts.pop() ?? "";
  return { lines: parts.filter((line) => line.trim()), rest };
};

/** Sends a message and hands over the reply piece by piece. It ends with "done" or fails. */
export const talk = async (
  input: TalkInput,
  onEvent: (event: Exclude<TalkEvent, { type: "error" }>) => void,
): Promise<void> => {
  const silence = new AbortController();
  let timer = setTimeout(() => silence.abort(), LONGEST_SILENCE);
  const heard = () => {
    clearTimeout(timer);
    timer = setTimeout(() => silence.abort(), LONGEST_SILENCE);
  };
  let isDone = false;
  let hasText = false;
  const take = (line: string) => {
    const event = JSON.parse(line) as TalkEvent;
    if (event.type === "error") throw new AppError(event.code);
    if (event.type === "done") isDone = true;
    if (event.type === "text") hasText = true;
    onEvent(event);
  };
  try {
    const response = await requestServer("talk", input, silence.signal);
    const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
    let waiting = "";
    while (reader) {
      const { done, value } = await reader.read();
      heard();
      const { lines, rest } = readLines(waiting, value ?? "");
      waiting = rest;
      lines.forEach(take);
      if (done) break;
    }
    if (waiting.trim()) take(waiting);
  } catch (error) {
    if (silence.signal.aborted) throw new AppError("timed_out");
    if (error instanceof AppError) throw error;
    throw new AppError(navigator.onLine ? "reply_cut" : "offline");
  } finally {
    clearTimeout(timer);
  }
  if (!isDone) throw new AppError(hasText ? "reply_cut" : "mira_busy");
};
