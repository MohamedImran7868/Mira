import { randomUUID } from "node:crypto";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import type { GuestLine } from "../../supabase/functions/_shared/contract/api";
import { call, database, enterCode, newAddress, newAdmin, newUser, type Person, refusalOf, talk } from "./people";

const guest = { history: [], agreed: true };
const setSettings = async (values: Record<string, unknown>) => {
  await database.from("settings").update(values).eq("only_row", true);
};
afterEach(() =>
  setSettings({
    paused: false,
    guests_on: true,
    guest_daily: 10,
    user_daily: 40,
    guest_pool: 200,
    protected_until: null,
  }),
);

describe("a person with an account", () => {
  let aina: Person;
  beforeAll(async () => {
    aina = await newUser();
  });

  it("saves both sides, names the chat and counts the message", async () => {
    const first = await talk(aina, { message: "I had a really hard day at the office again" });
    expect(first.text).toBe("That sounds **heavy**. I'm glad you told me. What has today been like?");
    expect(first.done).toMatchObject({ crisis: false, left: 39 });
    expect(first.chat?.name).toBe("I had a really hard day at the office…");
    const messages = await call(aina, "chats", "read", { chatId: first.chat?.id ?? "" });
    expect(messages.map(({ from }) => from)).toEqual(["me", "mira"]);
    expect(messages[1].id).toBe(first.done?.messageId);
  });

  it("gives back the same reply when a message is sent twice", async () => {
    const message = { message: "Are you there?", clientId: randomUUID() };
    const first = await talk(aina, message);
    const again = await talk(aina, message);
    expect(again.text).toBe(first.text);
    expect(again.done?.messageId).toBe(first.done?.messageId);
    expect(await call(aina, "chats", "read", { chatId: first.chat?.id ?? "" })).toHaveLength(2);
  });

  it.each([
    ["the AI is busy", "[ai down]", "mira_busy"],
    ["the reply is cut", "[ai cuts]", "reply_cut"],
  ])("gives the message back when %s", async (_name, asked, code) => {
    const person = await newUser();
    const failed = await talk(person, { message: `Hello ${asked}` });
    expect(failed.refused).toBe(code);
    expect(await call(person, "chats", "list", {})).toEqual([]);
    expect((await talk(person, { message: "Hello again" })).done?.left).toBe(39);
  });

  it("shows the helplines past every limit, in the person's language, and never names the chat after it", async () => {
    await setSettings({ user_daily: 1, paused: true });
    const person = await newUser();
    expect((await talk(person, { message: "Hi" })).refused).toBe("paused");
    const reply = await talk(person, { message: "aku rasa nak bunuh diri" });
    expect(reply.text).toContain("Befrienders KL");
    expect(reply.text).toContain("Adakah anda selamat sekarang?");
    expect(reply.done?.crisis).toBe(true);
    expect(reply.chat?.name).toBe("");
  });

  it("shows the helplines when only the AI notices, and doesn't count the message", async () => {
    const person = await newUser();
    const reply = await talk(person, { message: "Everything is quiet now [ai flags]" });
    expect(reply.text).toContain("999");
    expect(reply.done).toMatchObject({ crisis: true, left: 40 });
  });

  it("stops at the daily limit", async () => {
    await setSettings({ user_daily: 1 });
    const person = await newUser();
    expect((await talk(person, { message: "One" })).done?.left).toBe(0);
    expect((await talk(person, { message: "Two" })).refused).toBe("daily_limit");
  });

  it("guesses the mood only when asked to, and never over a tap", async () => {
    const person = await newUser();
    const today = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
    const moods = () => call(person, "moods", "list", { from: today, to: today });
    await talk(person, { message: "Hello [feel anger]" });
    expect(await moods()).toEqual([]);
    await call(person, "me", "savePreferences", { guessMood: true });
    await talk(person, { message: "Hello [feel fear]" });
    expect(await moods()).toEqual([{ day: today, mood: 4, source: "guess" }]);
    await call(person, "moods", "save", { day: today, mood: 1 });
    await talk(person, { message: "Hello [feel anger]" });
    expect(await moods()).toEqual([{ day: today, mood: 1, source: "tap" }]);
  });

  it("keeps other people's chats out of reach", async () => {
    const { chat, done } = await talk(aina, { message: "Something private" });
    const chatId = chat?.id ?? "";
    const messageId = done?.messageId ?? "";
    const other = await newUser("other");
    expect((await talk(other, { message: "Hi", chatId })).refused).toBe("not_found");
    expect(await refusalOf(call(other, "chats", "read", { chatId }))).toBe("not_found");
    expect(await refusalOf(call(other, "chats", "remove", { chatId }))).toBe("not_found");
    expect(await refusalOf(call(other, "chats", "mark", { messageId, helpful: 1 }))).toBe("not_found");
    expect(await refusalOf(call(other, "keepsakes", "save", { messageId }))).toBe("not_found");
    expect(await call(other, "chats", "search", { words: "private" })).toEqual([]);
    expect(await call(aina, "chats", "search", { words: "PRIVATE" })).toHaveLength(1);
  });

  it("turns admins away", async () => {
    const admin = await enterCode(await newAdmin());
    expect((await talk(admin, { message: "Hi" })).refused).toBe("no_access");
  });
});

describe("a guest", () => {
  it("chats without anything being saved, and can bring the chat to an account", async () => {
    const address = newAddress();
    const reply = await talk({ address }, { message: "Just visiting, zebra umbrella", guest });
    expect(reply.done).toMatchObject({ messageId: null, left: 9 });
    const { count } = await database
      .from("message")
      .select("*", { count: "exact", head: true })
      .ilike("message_content", "%zebra umbrella%");
    expect(count).toBe(0);

    const lines: GuestLine[] = [
      { from: "me", text: "Just visiting, zebra umbrella" },
      { from: "mira", text: reply.text, seal: reply.done?.seal },
    ];
    const person = await newUser();
    const { chatId } = await call(person, "chats", "bringGuestChat", { lines });
    expect(await call(person, "chats", "read", { chatId })).toHaveLength(2);
    const madeUp: GuestLine[] = [lines[0], { ...lines[1], text: "Mira never said this" }];
    expect(await refusalOf(call(person, "chats", "bringGuestChat", { lines: madeUp }))).toBe("not_valid");
  });

  it("has to agree first", async () => {
    expect((await talk({}, { message: "Hi", guest: { history: [], agreed: false } })).refused).toBe("required");
    expect((await talk({}, { message: "Hi" })).refused).toBe("sign_in_needed");
  });

  it("stops at its own limit and at the limit for all guests", async () => {
    const address = newAddress();
    await setSettings({ guest_daily: 1 });
    await talk({ address }, { message: "One", guest });
    expect((await talk({ address }, { message: "Two", guest })).refused).toBe("guest_limit");
    expect((await talk({ address }, { message: "I want to die", guest })).done?.crisis).toBe(true);
    await setSettings({ guest_pool: 0 });
    expect((await talk({}, { message: "Hi", guest })).refused).toBe("mira_busy");
    await setSettings({ guests_on: false });
    expect((await talk({}, { message: "Hi", guest })).refused).toBe("guests_off");
  });
});
