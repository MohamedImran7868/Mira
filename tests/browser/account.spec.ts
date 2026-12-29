import { randomUUID } from "node:crypto";
import { newUser, PASSWORD } from "../server/people";
import { emailLink, expect, test } from "./mira";

const newEmail = () => `new-${randomUUID().slice(0, 8)}@example.com`;

test("home leads to a chat, an account and help", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Say it here first.");
  await page.getByRole("button", { name: "Get help now" }).click();
  await expect(page.getByRole("dialog")).toContainText("999");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Start chatting" }).click();
  await expect(page).toHaveURL("/chat");
});

test("signing up asks for what is missing, then sends an email that works", async ({ page }) => {
  const email = newEmail();
  await page.goto("/register");
  const create = page.getByRole("button", { name: "Create an account" });
  await create.click();
  await expect(page.getByText("Please fill this in.").first()).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();

  await page.getByRole("textbox", { name: "Name" }).fill("Aina");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("short");
  await create.click();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await create.click();
  await expect(page.getByRole("checkbox", { name: /18 or older/ })).toBeFocused();

  await page.getByRole("checkbox", { name: /18 or older/ }).check();
  await page.getByRole("checkbox", { name: /I've read the privacy notice/ }).check();
  await create.click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Open the link in the email we sent you first.")).toBeVisible();

  await page.goto(await emailLink(email));
  await expect(page).toHaveURL("/today");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Aina");
});

test("signing up says when an email is taken, beside the email", async ({ page }) => {
  const { email } = await newUser();
  await page.goto("/register");
  await page.getByRole("textbox", { name: "Name" }).fill("Aina");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("checkbox", { name: /18 or older/ }).check();
  await page.getByRole("checkbox", { name: /I've read the privacy notice/ }).check();
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page.getByLabel("Email")).toHaveAccessibleDescription(/already has an account/);
});

test("signing in returns to the page the person wanted", async ({ page }) => {
  const { email } = await newUser();
  await page.goto("/journal");
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("not my password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password don't match.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/journal");
});

test("a forgotten password can be replaced once", async ({ page }) => {
  const { email } = await newUser();
  await page.goto("/reset-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByText("If that email has an account")).toBeVisible();

  const link = await emailLink(email);
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Choose a new password" })).toBeVisible();
  const password = page.getByLabel("New password", { exact: true });
  await password.fill("a");
  await page.getByRole("button", { name: "Save and go on" }).click();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
  await password.fill("a new quiet lake");
  await page.getByLabel("The same password again").fill("something else");
  await page.getByRole("button", { name: "Save and go on" }).click();
  await expect(page.getByText("The two passwords don't match.")).toBeVisible();
  await page.getByLabel("The same password again").fill("a new quiet lake");
  await page.getByRole("button", { name: "Save and go on" }).click();
  await expect(page).toHaveURL("/today");

  await page.evaluate(() => localStorage.clear());
  await page.goto(link);
  await expect(page.getByText("This link no longer works.")).toBeVisible();
});

test("stays signed in when a request fails, and always signs out", async ({ page, openAs }) => {
  await openAs(await newUser(), "/today");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.route("**/functions/v1/me", (route) => route.abort());
  await page.reload();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await page.unroute("**/functions/v1/me");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("aina");

  await page.route("**/auth/v1/logout**", (route) => route.abort());
  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/today");
  await expect(page).toHaveURL(/\/login/);
});

test("the profile saves a name and a picture, and shows them everywhere at once", async ({ page, openAs }) => {
  const person = await newUser();
  await openAs(person, "/profile");
  await page.getByRole("textbox", { name: "Name" }).fill("Aina binti Ali");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();

  const picture = await page.screenshot({ clip: { x: 0, y: 0, width: 200, height: 200 } });
  await page.locator("input[type=file]").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: picture });
  await expect(page.getByRole("button", { name: "Your account" }).locator("img")).toBeVisible();

  await page.getByRole("combobox", { name: /Language/ }).selectOption("ms");
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await page.evaluate(() => localStorage.removeItem("mira-language"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
});

test("someone can take their data with them and delete everything", async ({ page, openAs }) => {
  await openAs(await newUser(), "/profile");
  await page.getByRole("button", { name: "Download", exact: true }).click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("dialog").getByRole("button", { name: "Download", exact: true }).click(),
  ]);
  expect(file.suggestedFilename()).toMatch(/^mira-my-data-.+\.json$/);
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL(/\/(login)?$/);
});
