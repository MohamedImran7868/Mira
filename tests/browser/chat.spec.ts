import { call, newUser, talk } from "../server/people";
import { expect, say, test } from "./mira";

test("a guest agrees first, gets a reply, and is asked for an account only when it matters", async ({ page }) => {
  await page.goto("/chat");
  await page.getByRole("button", { name: "Start chatting" }).click();
  await expect(page.getByText("Please fill this in.").first()).toBeVisible();
  await page.getByRole("checkbox", { name: /18 or older/ }).check();
  await page.getByRole("checkbox", { name: /I've read the privacy notice/ }).check();
  await page.getByRole("button", { name: "Start chatting" }).click();

  await say(page, "They call me a slut and my life is hell");
  await expect(page.getByRole("log")).toContainText("What has today been like?");
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByRole("dialog")).toContainText("New chats need an account");
  await page.getByRole("button", { name: "Not now" }).click();
  await page.reload();
  await expect(page.getByRole("log")).toContainText("What has today been like?");
});

test("someone in danger gets help at once, and is never asked for an account", async ({ page }) => {
  await page.addInitScript(() =>
    sessionStorage.setItem("mira-guest-chat", JSON.stringify({ agreed: true, lines: [], left: null })),
  );
  await page.goto("/chat");
  await say(page, "I want to kill myself");
  const reply = page.getByRole("log");
  await expect(reply.getByRole("link", { name: "999", exact: true })).toHaveAttribute("href", "tel:999");
  await expect(reply.getByRole("link", { name: "03-7627 2929" })).toBeVisible();
  await expect(page.getByRole("button", { name: "New chat" })).toBeHidden();
  await expect(page.getByRole("main").getByRole("link", { name: "Create an account" })).toBeHidden();
});

test("a guest chat can come along to a new account", async ({ page, openAs }) => {
  await page.goto("/privacy-and-terms");
  await page.evaluate(() =>
    sessionStorage.setItem(
      "mira-guest-chat",
      JSON.stringify({ agreed: true, lines: [{ from: "me", text: "Exams are close" }], left: 5 }),
    ),
  );
  await openAs(await newUser(), "/today");
  await page.getByRole("button", { name: "Bring it" }).click();
  await expect(page).toHaveURL(/\/chats\/\d+|\/chats\/[\w-]{8,}/);
  await expect(page.getByRole("log")).toContainText("Exams are close");
});

test("a first message on Today opens a chat that is named, saved and not sent twice", async ({ page, openAs }) => {
  const person = await newUser();
  await openAs(person, "/today");
  await page.getByRole("textbox", { name: "What's on your mind?" }).fill("My exam is tomorrow");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/exam/i);
  await page.reload();
  await expect(page.getByRole("log")).toContainText("What has today been like?");
  const chats = await call(person, "chats", "list", {});
  expect(chats).toHaveLength(1);
  expect(await call(person, "chats", "read", { chatId: chats[0].id })).toHaveLength(2);
});

test("a reply stays in its own chat when the person opens another one", async ({ page, openAs }) => {
  const person = await newUser();
  const work = (await talk(person, { message: "About work" })).chat;
  const family = (await talk(person, { message: "About family" })).chat;
  await openAs(person, `/chats/${work?.id}`);
  await expect(page.getByRole("log")).toContainText("About work");
  await say(page, "Still about work [ai slow]");
  await expect(page.getByRole("log")).toContainText("That sounds");
  await page.getByRole("link", { name: /About family/ }).click();
  await expect(page.getByRole("log")).toContainText("About family");
  await page.waitForTimeout(4_000);
  await expect(page).toHaveURL(`/chats/${family?.id}`);
  await expect(page.getByRole("log")).not.toContainText("Still about work");
  await page.getByRole("link", { name: /About work/ }).click();
  await expect(page.getByRole("log")).toContainText("Still about work");
});

test("a reply that is cut off puts the message back, with help beside it", async ({ page, openAs }) => {
  const person = await newUser();
  await openAs(person, "/chats/new");
  await say(page, "Please stay [ai cuts]");
  await expect(page.getByText("The reply was cut off.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("Please stay [ai cuts]");
  await expect(page.getByRole("main").getByRole("button", { name: "Get help now" })).toBeVisible();
});

test("chats can be renamed, found, saved from, reported and deleted", async ({ page, openAs }) => {
  const person = await newUser();
  const { chat } = await talk(person, { message: "The first one" });
  await openAs(person, `/chats/${chat?.id}`);
  await page.getByRole("button", { name: "Rename" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Rainy days");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rainy days");

  await page.getByRole("button", { name: "Save this reply" }).click();
  await expect(page.getByRole("button", { name: "Remove from saved replies" })).toBeVisible();
  await page.getByRole("button", { name: "Report this reply" }).click();
  await page.getByRole("button", { name: "Sounded cold" }).click();
  await expect(page.getByRole("button", { name: "You reported this reply" })).toBeDisabled();

  await page.getByRole("button", { name: "Delete chat" }).click();
  await expect(page.getByRole("dialog")).toContainText("Rainy days");
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL("/chats/new");
  await page.goto("/saved");
  await expect(page.getByRole("main")).toContainText("That sounds heavy");
});
