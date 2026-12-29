import { beforeEach, expect, it, vi } from "vitest";
import { requestServer } from "@/shared/api";
import type { AppError } from "@/shared/errors";
import { readLines, talk } from "@/features/chat-messages/api/talk";

vi.mock("@/shared/api", () => ({ requestServer: vi.fn() }));

/** Bytes, so a letter can be cut in half on the way like on a real network. */
const answerWith = (...pieces: (string | Uint8Array | Error)[]) => {
  const waiting = pieces.map((piece) => (typeof piece === "string" ? new TextEncoder().encode(piece) : piece));
  const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      const next = waiting.shift();
      if (!next) controller.close();
      else if (next instanceof Error) controller.error(next);
      else controller.enqueue(new Uint8Array(next));
    },
  });
  vi.mocked(requestServer).mockResolvedValue({ body } as Response);
};
const INPUT = { message: "hello", clientId: "1", language: "en" } as const;
const DONE = '{"type":"done"}\n';

const hear = async () => {
  let text = "";
  const failure = await talk(INPUT, (event) => {
    if (event.type === "text") text += event.text;
  }).then(
    () => null,
    (error: AppError) => error.code,
  );
  return { text, failure };
};

beforeEach(() => vi.mocked(requestServer).mockReset());

it("keeps the unfinished end of a line for later", () => {
  expect(readLines('{"a"', ':1}\n\n{"b"')).toEqual({ lines: ['{"a":1}'], rest: '{"b"' });
  expect(readLines("", "")).toEqual({ lines: [], rest: "" });
});

it("puts a reply together from pieces cut anywhere, even inside a letter", async () => {
  const bytes = new TextEncoder().encode(`{"type":"text","text":"It’s "}\n{"type":"text","text":"okay 🌱"}\n${DONE}`);
  answerWith(bytes.slice(0, 27), bytes.slice(27, 60), bytes.slice(60, 69), bytes.slice(69));
  expect(await hear()).toEqual({ text: "It’s okay 🌱", failure: null });
});

it("reads the last line without a line end", async () => {
  answerWith('{"type":"text","text":"Hi"}\n', DONE.trim());
  expect(await hear()).toEqual({ text: "Hi", failure: null });
});

it("says the reply was cut when it stops halfway", async () => {
  answerWith('{"type":"text","text":"I hear"}\n');
  expect(await hear()).toEqual({ text: "I hear", failure: "reply_cut" });
  answerWith('{"type":"text","text":"I hear"}\n', new Error("connection lost"));
  vi.spyOn(console, "error").mockReturnValue();
  expect((await hear()).failure).toBe("reply_cut");
});

it("says Mira is busy when nothing comes at all", async () => {
  answerWith();
  expect((await hear()).failure).toBe("mira_busy");
});

it("passes on the server's own reason", async () => {
  answerWith('{"type":"error","code":"daily_limit"}\n');
  expect((await hear()).failure).toBe("daily_limit");
});
