import { randomUUID } from "node:crypto";
import { call, database, enterCode, newAdmin, newUser, PASSWORD, phoneCode } from "../server/people";
import { expect, test } from "./mira";

const mark = () => randomUUID().slice(0, 6);

test("an admin signs in, connects a phone, and can't skip it", async ({ page }) => {
  const { email } = await newAdmin();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Connect your phone" })).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/code/);

  const secret = (await page.locator("code").textContent()) ?? "";
  await page.getByLabel("Code", { exact: true }).fill(phoneCode(secret));
  await expect(page.getByRole("heading", { name: "Keep these backup codes" })).toBeVisible();
  await page.getByRole("button", { name: "I've kept them" }).click();
  await expect(page).toHaveURL("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("a wrong code is cleared so the next one can be typed right away", async ({ page }) => {
  const admin = await newAdmin();
  await enterCode(admin);
  await page.goto("/login");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  const code = page.getByLabel("Code", { exact: true });
  await expect(code).toBeFocused();
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  await code.pressSequentially("000000");
  await expect(page.getByText("That code didn't work.")).toBeVisible();
  await expect(code).toHaveValue("");
  await expect(code).toBeFocused();
});

test("the dashboard never shows endless growth", async ({ page, openAs }) => {
  await openAs(await enterCode(await newAdmin({ isSuper: true })), "/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("main")).not.toContainText(/∞|NaN|undefined/);
});

test("a search for users survives going to page 2, and deleting asks first", async ({ page, openAs }) => {
  const group = `group${mark()}`;
  for (let index = 0; index < 12; index++) await newUser(group);
  await openAs(await enterCode(await newAdmin({ areas: ["users"] })), "/admin/users");
  await page.getByRole("searchbox").fill(group);
  const table = page.getByRole("table", { name: "Users" });
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await expect(table.getByRole("row", { name: group })).toHaveCount(2);

  await table
    .getByRole("button", { name: /Delete the account/ })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toContainText("This can't be undone.");
  await page.getByRole("dialog").getByRole("button", { name: "Delete account" }).click();
  await expect(table.getByRole("row", { name: group })).toHaveCount(1);
});

test("feedback can be filtered from page 2, and answered", async ({ page, openAs }) => {
  const word = `word${mark()}`;
  const person = await newUser("Hafiz");
  const { data: owner } = await database
    .from("user_accounts")
    .select("user_account_id")
    .eq("userID", person.id)
    .single();
  const { error } = await database.from("feedback").insert(
    Array.from({ length: 11 }, (_, index) => ({
      user_Id: owner?.user_account_id,
      feedback_category: "general",
      feedback_message: `${word} ${index}`,
      feedback_rating: 3,
      feedback_by: "Hafiz",
    })),
  );
  expect(error).toBeNull();
  await openAs(await enterCode(await newAdmin({ areas: ["feedback"] })), "/admin/feedback");
  const searched = page.waitForResponse((response) => response.request().postData()?.includes(word) ?? false);
  await page.getByRole("searchbox").fill(word);
  await searched;
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await page.getByRole("button", { name: "New", exact: true }).first().click();
  await expect(page.getByText("Page 1 of 2")).toBeVisible();

  await page.getByRole("button", { name: "Reply to Hafiz" }).first().click();
  await page.getByLabel("Your reply").fill("Thank you, Hafiz");
  await page.getByRole("dialog").getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Your reply is sent")).toBeVisible();
});

test("a resource is written, edited, deleted and brought back", async ({ page, openAs }) => {
  const title = `Rest ${mark()}`;
  await openAs(await enterCode(await newAdmin({ areas: ["resources"] })), "/admin/resources");
  await page.getByRole("button", { name: "Add a resource" }).click();
  const form = page.getByRole("dialog");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByText("Please fill this in.")).toBeVisible();
  await form.getByLabel("Phone, website or email").fill("a.very.long.address@mentalhealth.example.com");
  await form.getByLabel("Title").fill(title);
  await form.getByLabel("Text", { exact: true }).fill("Lie down for ten minutes.");
  await form.getByRole("switch").check();
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("The resource is saved")).toBeVisible();

  await page.getByRole("searchbox").fill(title);
  const row = page.getByRole("row", { name: new RegExp(title) });
  await expect(row).toContainText("a.very.long.address@mentalhealth.example.com");
  await row.getByRole("button", { name: /Delete/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Delete/ })
    .click();
  await expect(row).toBeHidden();
  await page.getByRole("button", { name: "Recently deleted" }).click();
  await page.getByRole("button", { name: `Bring back ${title}` }).click();
  await expect(page.getByText(`${title} is back`)).toBeVisible();
});

test("an invited admin joins with the link and only opens what they were given", async ({ page, openAs, browser }) => {
  await openAs(await enterCode(await newAdmin({ name: "Imran", isSuper: true })), "/admin/team");
  await page.getByRole("button", { name: "Invite admin" }).click();
  await page.getByLabel("Their email").fill(`raj-${mark()}@example.com`);
  await page.getByRole("button", { name: "Make the invitation" }).click();
  const link = (await page.getByRole("dialog").locator("code").textContent()) ?? "";

  const guest = await browser.newContext({ reducedMotion: "reduce" });
  const join = await guest.newPage();
  await join.goto(link);
  await expect(join.getByText("Imran invited you to help look after Mira.")).toBeVisible();
  await join.getByRole("textbox", { name: "Name" }).fill("Raj");
  await join.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await join.getByRole("button", { name: "Create my admin account" }).click();
  const secret = (await join.locator("code").textContent()) ?? "";
  await join.getByLabel("Code", { exact: true }).fill(phoneCode(secret));
  await join.getByRole("button", { name: "I've kept them" }).click();
  await expect(join.getByRole("navigation", { name: "Main" }).first()).toContainText("Resources");
  await expect(join.getByRole("navigation", { name: "Main" }).first()).not.toContainText("Security");
  await join.goto("/admin/security");
  await expect(join.getByRole("heading", { name: "This page isn't here" })).toBeVisible();
  await guest.close();
});

test("a super admin can promote someone, and an admin can change their own password", async ({ page, openAs }) => {
  const name = `Mei ${mark()}`;
  const other = await newAdmin();
  await database.from("user").update({ user_name: name }).eq("userID", other.id);
  await openAs(await enterCode(await newAdmin({ isSuper: true })), "/admin/team");
  await page
    .getByRole("row", { name: new RegExp(name) })
    .getByRole("button")
    .click();
  await page.getByRole("button", { name: "Make super admin" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Make super admin" }).click();
  await expect(page.getByText(`${name} is a super admin now`)).toBeVisible();
  const { data } = await database.from("admin").select("super_admin").eq("userID", other.id).single();
  expect(data?.super_admin).toBe("yes");

  await page.goto("/admin/account");
  await page.getByRole("button", { name: "Change", exact: true }).click();
  await page.getByRole("dialog").getByLabel("New password").fill("another quiet lake");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Your new password is saved")).toBeVisible();
});

test("settings show a save bar only when something changed, and work at once", async ({ page, openAs }) => {
  const admin = await enterCode(await newAdmin({ isSuper: true }));
  await openAs(admin, "/admin/settings");
  const save = page.getByRole("button", { name: "Save", exact: true });
  await expect(page.getByRole("switch", { name: /Let guests chat/ })).toBeChecked();
  await expect(save).toBeHidden();
  await page.getByRole("switch", { name: /Let guests chat/ }).uncheck();
  await save.click();
  await expect(save).toBeHidden();
  try {
    await page.evaluate(() => localStorage.clear());
    await page.goto("/chat");
    await expect(page.getByRole("heading", { name: "Guest chat is resting" })).toBeVisible();
  } finally {
    await call(admin, "admin-settings", "save", {
      ...(await call(admin, "admin-settings", "get", {})),
      guestsOn: true,
    });
  }
});
