import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { call, database, enterCode, newAddress, newAdmin, newUser, PASSWORD, type Person, refusalOf } from "./people";

let imran: Person;
beforeAll(async () => {
  imran = await enterCode(await newAdmin({ name: "Imran", isSuper: true }));
});

describe("the team", () => {
  it("invites, joins, changes areas, makes and undoes a super admin, and removes", async () => {
    const name = `Siti${randomUUID().slice(0, 8)}`;
    const email = `${name}@example.com`;
    const { link, emailed } = await call(imran, "admin-team", "invite", { email, areas: ["feedback"] });
    expect(emailed).toBe(true);
    expect(await refusalOf(call(imran, "admin-team", "invite", { email, areas: [] }))).toBe("invite_pending");

    const token = new URL(link).searchParams.get("token") ?? "";
    expect(await call(undefined, "account", "invitation", { token })).toEqual({ invitedBy: "Imran" });
    const join = { token, name, password: PASSWORD, contact: "012" };
    const { accessToken } = await call(undefined, "account", "acceptInvitation", join);
    expect(await refusalOf(call(undefined, "account", "acceptInvitation", join))).toBe("link_expired");
    const siti = await call({ token: accessToken }, "me", "get", {});
    expect(siti).toMatchObject({ role: "admin", areas: ["feedback"], isSuperAdmin: false, code: "set_up" });

    await call(imran, "admin-team", "saveAreas", { id: siti.id, areas: ["users", "health"] });
    await call(imran, "admin-team", "setSuper", { id: siti.id, isSuperAdmin: true });
    const { members } = await call(imran, "admin-team", "list", {});
    expect(members.find(({ id }) => id === siti.id)).toMatchObject({ isSuperAdmin: true, areas: ["users", "health"] });
    await call(imran, "admin-team", "setSuper", { id: siti.id, isSuperAdmin: false });
    await call(imran, "admin-team", "remove", { id: siti.id });

    // The log keeps what a removed admin did.
    const { items } = await call(imran, "admin-team", "activity", { page: 1, search: name });
    expect(items.map(({ did }) => did)).toEqual([
      "removed",
      "undid_super",
      "made_super",
      "areas_changed",
      "joined",
      "invited",
    ]);
  });

  it("emails the invitation in both languages, and says so when an email can't be sent", async () => {
    const email = `raj${randomUUID()}@example.com`;
    const { link } = await call(imran, "admin-team", "invite", { email, areas: [] });
    const sent: string[] = await (await fetch("http://127.0.0.1:54331/sent-emails")).json();
    const letter = sent.find((each) => each.toLowerCase().includes(`to: ${email.toLowerCase()}`)) ?? "";
    const words = letter.replaceAll("=\r\n", "").replaceAll("=3D", "=");
    expect(words).toContain("From: Mira <mira@example.com>");
    expect(words).toContain("Set up my account");
    expect(words).toContain("Sediakan akaun saya");
    // Once as plain words and twice as a button.
    expect(words.split(link)).toHaveLength(5);

    const nobody = `nobody@${randomUUID()}.example.com`;
    const unsent = await call(imran, "admin-team", "invite", { email: nobody, areas: [] });
    expect(unsent.emailed).toBe(false);
    expect(unsent.link).toContain("/admin/join?token=");
  });

  it("stops an old link once a new one is made or the invitation is cancelled", async () => {
    const email = `new-${randomUUID().slice(0, 8)}@example.com`;
    const first = await call(imran, "admin-team", "invite", { email, areas: [] });
    const { invitations } = await call(imran, "admin-team", "list", {});
    const id = invitations.find((invitation) => invitation.email === email)?.id ?? "";
    const second = await call(imran, "admin-team", "renewLink", { id });
    const open = (link: string) =>
      call(undefined, "account", "invitation", { token: new URL(link).searchParams.get("token") ?? "" });
    expect(await refusalOf(open(first.link))).toBe("link_expired");
    await open(second.link);
    await call(imran, "admin-team", "cancelInvite", { id });
    expect(await refusalOf(open(second.link))).toBe("link_expired");
  });

  it("always keeps one super admin", async () => {
    await database.from("admin").update({ super_admin: "no" }).neq("userID", imran.id);
    expect(await refusalOf(call(imran, "admin-team", "setSuper", { id: imran.id, isSuperAdmin: false }))).toBe(
      "last_super_admin",
    );
    expect(await refusalOf(call(imran, "admin-team", "remove", { id: imran.id }))).toBe("last_super_admin");
    expect(await refusalOf(call(imran, "me", "deleteAccount", {}))).toBe("last_super_admin");
  });
});

describe("resources, helplines and starters", () => {
  const wording = (title: string, live: boolean) => ({ title, body: title && "Read this.", live });

  it("shows only what is live in the reader's language, and brings deleted ones back", async () => {
    const title = `Sleep ${randomUUID().slice(0, 6)}`;
    const item = {
      kind: "article" as const,
      topics: ["sleep" as const],
      contact: "help@example.com ext 12345",
      en: wording(title, true),
      ms: wording("Tidur", false),
    };
    await call(imran, "admin-resources", "save", item);
    const reads = async (language: "en" | "ms") =>
      (await call(undefined, "site", "reads", { language })).filter((read) => [title, "Tidur"].includes(read.title));
    expect(await reads("en")).toMatchObject([{ title, contact: item.contact }]);
    expect(await reads("ms")).toEqual([]);

    const [saved] = (await call(imran, "admin-resources", "list", { page: 1, search: title })).items;
    await call(undefined, "site", "opened", { id: saved.id });
    expect(await call(imran, "admin-resources", "opens", {})).toContainEqual({ title, opens: 1 });
    await call(imran, "admin-resources", "save", { ...saved, contact: "" });
    expect(await refusalOf(call(imran, "admin-resources", "save", { ...saved, contact: "late" }))).toBe(
      "changed_meanwhile",
    );

    await call(imran, "admin-resources", "remove", { id: saved.id });
    expect(await reads("en")).toEqual([]);
    expect(await call(imran, "admin-resources", "deleted", {})).toContainEqual({
      id: saved.id,
      title,
      kind: "article",
      deletedBy: "Imran",
      daysLeft: 30,
    });
    await call(imran, "admin-resources", "restore", { id: saved.id });
    expect(await reads("en")).toHaveLength(1);
  });

  it("changes a helpline everywhere", async () => {
    const [first] = await call(imran, "admin-resources", "helplines", {});
    const { checkedOn: _on, checkedBy: _by, checkDue: _due, ...line } = first;
    await call(imran, "admin-resources", "saveHelpline", { ...line, about: { ...line.about, en: "Changed" } });
    expect((await call(undefined, "site", "state", {})).helplines[0].about.en).toBe("Changed");
    await call(imran, "admin-resources", "saveHelpline", line);
  });

  it("keeps at most six starters", async () => {
    const add = () => call(imran, "admin-resources", "addStarter", { text: { en: "Test", ms: "Ujian" } });
    const { starters } = await call(undefined, "site", "state", {});
    for (let made = starters.length; made < 6; made++) await add();
    expect(await refusalOf(add())).toBe("list_full");
    for (const { id, text } of (await call(undefined, "site", "state", {})).starters) {
      if (text.en === "Test") await call(imran, "admin-resources", "removeStarter", { id });
    }
  });
});

describe("feedback", () => {
  it("is read, answered once and seen by the writer", async () => {
    const aina = await newUser();
    const text = `Too slow ${randomUUID().slice(0, 6)}`;
    await call(aina, "feedback", "send", { rating: 2, text, topics: ["speed"] });
    const [entry] = (await call(imran, "admin-feedback", "list", { page: 1, search: text })).items;
    expect(entry).toMatchObject({ rating: 2, status: "new", from: "aina", strongWords: false });
    await call(imran, "admin-feedback", "setStatus", { id: entry.id, status: "read", was: "new" });
    expect(
      await refusalOf(call(imran, "admin-feedback", "setStatus", { id: entry.id, status: "done", was: "new" })),
    ).toBe("changed_meanwhile");
    await call(imran, "admin-feedback", "reply", { id: entry.id, text: "Fixed today" });
    expect((await call(aina, "me", "get", {})).newAnswers).toBe(1);
    expect(await call(aina, "feedback", "answers", {})).toMatchObject([
      { mine: text, text: "Fixed today", from: "Imran" },
    ]);
    expect((await call(aina, "me", "get", {})).newAnswers).toBe(0);
  });
});

describe("settings and security", () => {
  it("saves settings, and refuses a save based on old ones", async () => {
    const before = await call(imran, "admin-settings", "get", {});
    const saved = await call(imran, "admin-settings", "save", { ...before, guestDaily: 7 });
    expect((await call(undefined, "site", "state", {})).guestDaily).toBe(7);
    expect(await refusalOf(call(imran, "admin-settings", "save", { ...before, guestDaily: 8 }))).toBe(
      "changed_meanwhile",
    );
    await call(imran, "admin-settings", "save", { ...saved, guestDaily: 10 });
  });

  it("notes typed code, blocks an address for a week, and protects the site for an hour", async () => {
    const attacker = { ...(await newUser("mallory")), address: newAddress() };
    await call(attacker, "feedback", "send", { rating: 1, text: "' or 1=1; drop table users", topics: [] });
    const [attack] = (await call(imran, "admin-security", "list", { page: 1, search: attacker.address })).items;
    expect(attack).toMatchObject({
      kind: "database_trick",
      outcome: "stopped",
      account: attacker.email,
      blocked: false,
    });
    await call(imran, "admin-security", "block", { address: attacker.address });
    expect(await refusalOf(call(attacker, "chats", "list", {}))).toBe("no_access");
    await call(imran, "admin-security", "unblock", { address: attacker.address });
    await call(attacker, "chats", "list", {});
    expect(await refusalOf(call(imran, "admin-security", "block", { address: imran.address }))).toBe("not_valid");

    await call(imran, "admin-security", "protect", { on: true });
    expect((await call(undefined, "site", "state", {})).guestsOn).toBe(false);
    await call(imran, "admin-security", "protect", { on: false });
  });

  it("deletes a user but never an admin through the user list", async () => {
    const person = await newUser("gone");
    await call(imran, "admin-users", "remove", { id: person.id });
    expect((await call(imran, "admin-users", "list", { page: 1, search: person.email })).total).toBe(0);
    expect(await refusalOf(call(imran, "admin-users", "remove", { id: imran.id }))).toBe("not_found");
  });
});
