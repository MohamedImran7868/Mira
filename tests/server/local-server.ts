/**
 * Runs every server function on this computer without Docker's edge runtime, with stand-ins for the AI and the mailbox.
 * Anything else, such as sign-in and pictures, is passed on to the local Supabase.
 *   deno run --config supabase/functions/deno.json -A tests/server/local-server.ts
 */
const SUPABASE = Deno.env.get("SUPABASE_URL") ?? "http://127.0.0.1:54321";
const PORT = Number(Deno.env.get("PORT") ?? 54330);
const AI_PORT = PORT + 1;
Deno.env.set("AI_URL", `http://127.0.0.1:${AI_PORT}`);
const MAIL_PORT = PORT + 2;
Deno.env.set("EMAIL_SERVER", `127.0.0.1:${MAIL_PORT}`);

type Handler = (req: Request) => Response | Promise<Response>;
const handlers = new Map<string, Handler>();
const realServe = Deno.serve;
const functions = new URL("../../supabase/functions/", import.meta.url);

for await (const { name, isDirectory } of Deno.readDir(functions)) {
  if (!isDirectory || name.startsWith("_") || name === "node_modules") continue;
  Object.defineProperty(Deno, "serve", {
    value: (handler: Handler) => handlers.set(name, handler),
    configurable: true,
  });
  await import(new URL(`${name}/index.ts`, functions).href);
}
Object.defineProperty(Deno, "serve", { value: realServe, configurable: true });

realServe(
  { port: PORT, hostname: "127.0.0.1", onListen: () => Deno.stdout.writeSync(new TextEncoder().encode("ready\n")) },
  async (req) => {
    const { pathname, search } = new URL(req.url);
    const handler = handlers.get(pathname.replace("/functions/v1/", ""));
    if (handler) return handler(req);
    const headers = new Headers(req.headers);
    headers.delete("host");
    return await fetch(SUPABASE + pathname + search, {
      method: req.method,
      headers,
      body: req.body,
      redirect: "manual",
    });
  },
);

/** Answers by what the last message asks for, so each test can pick a reply. */
realServe({ port: AI_PORT, hostname: "127.0.0.1", onListen: () => {} }, async (req) => {
  if (req.url.endsWith("/sent-emails")) return Response.json(sentEmails);
  if (req.method === "GET") return new Response("ok");
  const { messages } = await req.json();
  const asked: string = messages.at(-1).content;
  if (asked.includes("[ai down]")) return new Response("busy", { status: 429 });
  const reply = asked.includes("[ai flags]")
    ? "emotion: crisis\n"
    : `emotion: ${asked.match(/\[feel (\w+)\]/)?.[1] ?? "sadness"}\nThat sounds **heavy**. I'm glad you told me. What has today been like?`;
  const encoder = new TextEncoder();
  const pause = asked.includes("[ai slow]") ? 400 : 15;
  const isCut = asked.includes("[ai cuts]");
  const pieces = reply.match(/.{1,12}/gs) ?? [];
  const body = new ReadableStream({
    async start(controller) {
      for (const [index, content] of pieces.entries()) {
        if (isCut && index === 4) return controller.error(new Error("cut"));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`));
        await new Promise((resolve) => setTimeout(resolve, pause));
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
});

/** A mailbox that keeps what it is given. It checks the password, and refuses to write to nobody@example.com. */
const sentEmails: string[] = [];
const PASSWORD = btoa("\0mira@example.com\0testpass");
const answerMail = async (connection: Deno.Conn) => {
  const say = (line: string) => connection.write(new TextEncoder().encode(`${line}\r\n`));
  let waiting = "";
  let isLetter = false;
  await say("220 ready");
  for await (const piece of connection.readable.pipeThrough(new TextDecoderStream())) {
    waiting += piece;
    for (let end; (end = waiting.indexOf(isLetter ? "\r\n.\r\n" : "\r\n")) >= 0;) {
      const line = waiting.slice(0, end);
      waiting = waiting.slice(end + (isLetter ? 5 : 2));
      if (isLetter) {
        sentEmails.push(line);
        isLetter = false;
        await say("250 kept");
      } else if (line.startsWith("EHLO")) await say("250-hello\r\n250 AUTH PLAIN");
      else if (line.startsWith("AUTH")) await say(line.endsWith(` ${PASSWORD}`) ? "235 welcome" : "535 wrong password");
      else if (line.startsWith("RCPT") && line.includes("nobody@")) await say("550 no such person");
      else if (line === "DATA") {
        isLetter = true;
        await say("354 go on");
      } else await say("250 ok");
    }
  }
};
(async () => {
  for await (const connection of Deno.listen({ port: MAIL_PORT, hostname: "127.0.0.1" })) {
    answerMail(connection).catch(() => {});
  }
})();
