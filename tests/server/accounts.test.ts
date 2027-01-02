import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { call, database, enterCode, newAddress, newAdmin, newUser, PASSWORD, refusalOf, talk } from "./people";

const register = {
  name: "Aina",
  password: PASSWORD,
  language: "ms" as const,
  agreed: true,
  guessMood: true,
  look: "night" as const,
  pip: false,
  effects: null,
  sceneMoving: true,
};
const newEmail = () => `new-${randomUUID().slice(0, 8)}@example.com`;

describe("signing up", () => {
  it("makes an account that works once the email is confirmed", async () => {
    const email = newEmail();
    await call(undefined, "account", "register", { ...register, email });
    expect(await refusalOf(call(undefined, "account", "signIn", { email, password: PASSWORD }))).toBe(
      "email_not_confirmed",
    );
    const { data } = await database.from("user").select("userID").eq("user_email", email).single();
    await database.auth.admin.updateUserById(data?.userID, { email_confirm: true });
    const { accessToken } = await call(undefined, "account", "signIn", { email, password: PASSWORD });
    const me = await call({ token: accessToken }, "me", "get", {});
    expect(me).toMatchObject({ name: "Aina", role: "user", needsConsent: false, code: null });
    expect(me.preferences).toMatchObject({ look: "night", language: "ms", pip: false, guessMood: true });
  });

  it("keeps the person signed in here after a new password, and nowhere else", async () => {
    const person = await newUser();
    const other = await call(undefined, "account", "signIn", { email: person.email, password: PASSWORD });
    expect(await refusalOf(call(person, "me", "changePassword", { password: "short" }))).toBe("weak_password");
    await call(person, "me", "changePassword", { password: "a new quiet lake" });
    expect((await call(person, "me", "get", {})).id).toBe(person.id);
    expect(await refusalOf(call({ token: other.accessToken }, "me", "get", {}))).toBe("sign_in_needed");
  });

  it("asks people to agree again when the privacy notice or terms change", async () => {
    const person = await newUser();
    await database.from("consents").update({ version: "2026-12-28" }).eq("user_id", person.id);
    expect((await call(person, "me", "get", {})).needsConsent).toBe(true);
    await call(person, "me", "agree", { language: "en", guessMood: false });
    expect((await call(person, "me", "get", {})).needsConsent).toBe(false);
  });

  it("says why it can't", async () => {
    const taken = (await newUser()).email;
    const asked = (change: object) =>
      refusalOf(call(undefined, "account", "register", { ...register, email: newEmail(), ...change }));
    expect(await asked({ email: taken })).toBe("email_taken");
    expect(await asked({ password: "short" })).toBe("weak_password");
    expect(await asked({ agreed: false })).toBe("required");
    expect(await asked({ name: "faggot" })).toBe("rude_name");
    expect(await asked({ email: "not an email" })).toBe("not_valid");
  });

  it("sends at most three emails an hour to one address", async () => {
    const email = newEmail();
    for (let sent = 0; sent < 3; sent++) await call(undefined, "account", "reset", { email });
    expect(await refusalOf(call(undefined, "account", "reset", { email }))).toBe("too_many_tries");
  });

  it("stops password guessing and writes it down", async () => {
    const { email } = await newUser();
    const guesser = { address: newAddress() };
    const guess = () => refusalOf(call(guesser, "account", "signIn", { email, password: "wrong guess" }));
    for (let tries = 0; tries < 8; tries++) expect(await guess()).toBe("wrong_login");
    expect(await guess()).toBe("too_many_tries");
    const { data } = await database.from("security_events").select("kind").eq("address", guesser.address);
    expect(data).toEqual([{ kind: "password_guessing" }]);
    await call(undefined, "account", "signIn", { email, password: PASSWORD });
  });
});

describe("one person's own things", () => {
  it("keeps the journal, the card, saved replies and feedback, and puts them all in the download", async () => {
    const person = await newUser();
    await call(person, "journal", "save", { body: "Slept well", mood: 1 });
    await call(person, "keepsakes", "saveCard", { helps: ["Tea"], avoid: [], who: "Mei", phone: "", note: "Breathe" });
    const { done, chat } = await talk(person, { message: "Hello" });
    const messageId = done?.messageId ?? "";
    await call(person, "keepsakes", "save", { messageId });
    await call(person, "chats", "mark", { messageId, helpful: 1 });
    await call(person, "chats", "report", { messageId, reason: "cold" });
    await call(person, "feedback", "send", { rating: 4, text: "Kind", topics: ["replies"] });
    await call(person, "chats", "remove", { chatId: chat?.id ?? "" });

    expect(await call(person, "keepsakes", "saved", {})).toHaveLength(1);
    const { file } = await call(person, "me", "download", {});
    expect(file).toMatchObject({
      journal: [{ body: "Slept well" }],
      supportCard: { who: "Mei" },
      feedback: [{ rating: 4 }],
    });

    const other = await newUser("other");
    const page = (await call(person, "journal", "list", { page: 1 })).items[0];
    expect(await refusalOf(call(other, "journal", "remove", { id: page.id }))).toBe("not_found");
  });

  it("deletes every chat and nothing else, in one go", async () => {
    const person = await newUser();
    const other = await newUser("other");
    const day = "2026-12-28";
    await call(person, "moods", "save", { day, mood: 4 });
    await call(person, "journal", "save", { body: "Slept well", mood: 1 });
    const { done } = await talk(person, { message: "Hello" });
    await talk(person, { message: "Hello again" });
    await call(person, "keepsakes", "save", { messageId: done?.messageId ?? "" });
    await talk(other, { message: "Hello" });
    expect(await call(person, "chats", "list", {})).toHaveLength(2);

    await call(person, "chats", "removeAll", {});

    expect(await call(person, "chats", "list", {})).toEqual([]);
    expect(await call(person, "moods", "list", { from: day, to: day })).toEqual([{ day, mood: 4, source: "tap" }]);
    expect((await call(person, "journal", "list", { page: 1 })).items).toHaveLength(1);
    expect(await call(person, "keepsakes", "saved", {})).toHaveLength(1);
    expect(await call(other, "chats", "list", {})).toHaveLength(1);
  });

  it("accepts a real picture only", async () => {
    const person = await newUser();
    const webp = Buffer.concat([Buffer.from("RIFF\0\0\0\0WEBPVP8 "), Buffer.alloc(40)]).toString("base64");
    const { picture } = await call(person, "me", "savePicture", { webp });
    expect((await call(person, "me", "get", {})).picture).toBe(picture);
    const harmful = Buffer.from("<script>alert(1)</script>").toString("base64");
    expect(await refusalOf(call(person, "me", "savePicture", { webp: harmful }))).toBe("image_type");
    await call(person, "me", "removePicture", {});
    expect((await call(person, "me", "get", {})).picture).toBeNull();
  });

  it("deletes everything with the account", async () => {
    const person = await newUser();
    await talk(person, { message: "Hello" });
    await call(person, "journal", "save", { body: "Last page", mood: null });
    await call(person, "me", "deleteAccount", {});
    for (const [table, column] of [
      ["user", "userID"],
      ["user_accounts", "userID"],
      ["journal_pages", "user_id"],
      ["consents", "user_id"],
    ]) {
      const { count } = await database.from(table).select("*", { count: "exact", head: true }).eq(column, person.id);
      expect([table, count]).toEqual([table, 0]);
    }
  });
});

describe("an admin's code", () => {
  it("is set up, asked for, and replaced with a backup code", async () => {
    const admin = await newAdmin();
    expect((await call(admin, "me", "get", {})).code).toBe("set_up");
    const proved = await enterCode(admin);
    expect((await call(admin, "me", "get", {})).code).toBe("enter");
    expect((await call(proved, "me", "get", {})).code).toBe("done");
    expect(await refusalOf(call(admin, "me", "makeBackupCodes", {}))).toBe("code_needed");

    const { codes } = await call(proved, "me", "makeBackupCodes", {});
    expect(codes).toHaveLength(8);
    expect(await refusalOf(call(admin, "account", "useBackupCode", { code: "00000-00000" }))).toBe("wrong_code");
    await call(admin, "account", "useBackupCode", { code: codes[0] });
    expect((await call(admin, "me", "get", {})).code).toBe("set_up");
    expect(await refusalOf(call(admin, "account", "useBackupCode", { code: codes[0] }))).toBe("wrong_code");
  });
});
