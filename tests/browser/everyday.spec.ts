import { randomUUID } from "node:crypto";
import { call, enterCode, newAdmin, newUser, PASSWORD } from "../server/people";
import { expect, test } from "./mira";

test("a resource an admin wrote can be read by everyone, in both languages", async ({ page }) => {
  const admin = await enterCode(await newAdmin({ areas: ["resources"] }));
  const title = `Sleep ${randomUUID().slice(0, 6)}`;
  await call(admin, "admin-resources", "save", {
    kind: "article",
    topics: ["sleep"],
    contact: "a.long.address@mentalhealth.example.com",
    en: { title, body: "Put the phone away.", live: true },
    ms: { title: `${title} BM`, body: "Simpan telefon anda.", live: true },
  });
  await page.goto("/support");
  await page.getByRole("button", { name: new RegExp(title) }).click();
  await expect(page.getByRole("dialog")).toContainText("Put the phone away.");
  await expect(page.getByRole("dialog").getByRole("link", { name: /a\.long\.address/ })).toHaveAttribute(
    "href",
    "mailto:a.long.address@mentalhealth.example.com",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Bahasa Melayu" }).click();
  await expect(page.getByRole("button", { name: `${title} BM` })).toBeVisible();
});

test("feedback starts without a rating, and an answer comes back", async ({ page, openAs }) => {
  const person = await newUser();
  await openAs(person, "/feedback");
  const text = `Kind replies ${randomUUID().slice(0, 6)}`;
  await page.getByRole("textbox", { name: "What should we know?" }).fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Tap a star first")).toBeVisible();
  await page.getByRole("button", { name: "4 of 5, Good" }).click();
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Thank you. An admin will read it.")).toBeVisible();

  const admin = await enterCode(await newAdmin({ areas: ["feedback"], name: "Sofia" }));
  const [entry] = (await call(admin, "admin-feedback", "list", { page: 1, search: text })).items;
  expect(entry.rating).toBe(4);
  await call(admin, "admin-feedback", "reply", { id: entry.id, text: "Glad it helps" });
  await page.reload();
  await expect(page.getByRole("main")).toContainText("Glad it helps");
  await expect(page.getByRole("main")).toContainText("Sofia, from the Mira team");
});

test("a mood and a journal page are kept for their owner", async ({ page, openAs }) => {
  const person = await newUser();
  await openAs(person, "/today");
  await page.getByRole("button", { name: "Worried", exact: true }).click();
  await expect(page.getByText("Noted. Want to write about it?")).toBeVisible();
  await page.goto("/journal");
  await page.getByRole("textbox").first().fill("The rain stopped at four.");
  await page.getByRole("button", { name: "Keep this page" }).click();
  await expect(page.getByText("Kept. Only you can open it.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("main")).toContainText("The rain stopped at four.");
});

test("quick exit leaves Mira, and Back doesn't bring it back", async ({ page }) => {
  await page.route(/met\.gov\.my/, (route) => route.fulfill({ contentType: "text/html", body: "<h1>Weather</h1>" }));
  await page.goto("/");
  await page.goto("/support");
  await page.getByRole("button", { name: "Quick exit" }).click();
  await expect(page.getByRole("heading", { name: "Weather" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Weather" })).toBeVisible();
});

test("the breathing circle and Pip work with motion on", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "no-preference" });
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("http://localhost:5173/support");
  await page.getByRole("button", { name: "1 minute" }).click();
  await expect(page.getByText("Breathe in", { exact: true }).first()).toBeVisible();
  await page.goto("http://localhost:5173/login");
  await page.getByLabel("Email").fill("aina@example.com");
  await page.waitForTimeout(2_000);
  const pip = page.getByRole("button", { name: "Pip" });
  const place = await pip.boundingBox();
  if (!place) throw new Error("Pip isn't here");
  const [x, y] = [place.x + place.width / 2, place.y + place.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y - 30, { steps: 8 });
  await expect(page.getByText("Whee!")).toBeVisible();
  await expect(async () => expect((await pip.boundingBox())?.x).toBeGreaterThan(place.x + 40)).toPass();
  await page.mouse.up();
  await expect(page.getByText("Again?")).toBeVisible();
  expect(problems).toEqual([]);
  await context.close();
});

test("an address that doesn't exist, and old addresses, lead somewhere useful", async ({ page }) => {
  await page.goto("/nothing-here");
  await expect(page.getByRole("heading", { name: "This page isn't here" })).toBeVisible();
  await page.goto("/view-resources");
  await expect(page).toHaveURL("/support");
});

test("the button says it is working while someone signs in, and then the site opens", async ({ page }) => {
  const { email } = await newUser("Aina");
  let letGo = () => {};
  const held = new Promise<void>((resolve) => (letGo = resolve));
  await page.route("**/functions/v1/account", async (route) => {
    await held;
    await route.continue();
  });
  await page.route("**/functions/v1/me", async (route) => {
    await page.waitForTimeout(1_000);
    await route.continue();
  });
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  const button = page.getByRole("button", { name: "Sign in" });
  await button.click();
  await expect(button).toHaveAttribute("aria-busy", "true");
  letGo();
  await expect(page.getByText("Opening Mira")).toBeVisible();
  await expect(page).toHaveURL(/\/today/);
});

test("a page shows one sun or one moon, and only where one belongs", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference", colorScheme: "light" });
  const lights = page.locator("[class*=_sun_]:visible, [class*=_moon_]:visible");
  const isTurning = page.locator("html[data-turning]");
  await page.goto("/login");
  await expect(lights).toHaveCount(1);
  await page.getByRole("button", { name: "Switch to night" }).click();
  await expect(isTurning).toHaveCount(1);
  await expect(isTurning).toHaveCount(0);
  await expect(lights).toHaveCount(1);
  await page.goto("/support");
  await page.getByRole("button", { name: "Switch to day" }).click();
  await expect(isTurning).toHaveCount(1);
  await expect(lights).toHaveCount(0);
});

test("the picture opens Profile and Sign out, and the profile leads to the rest", async ({ page, openAs }) => {
  await openAs(await newUser(), "/today");
  const picture = page.getByRole("button", { name: "Your account" });
  await picture.click();
  await expect(page.locator("header").getByRole("link", { name: "Profile" })).toBeVisible();
  await expect(page.locator("header").getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("header").getByRole("link", { name: "Profile" })).toHaveCount(0);
  await picture.click();
  await page.locator("header").getByRole("link", { name: "Profile" }).click();
  await expect(page).toHaveURL(/\/profile/);
  await expect(page.locator("main").getByRole("button", { name: "Sign out" })).toBeVisible();
  await page.getByRole("link", { name: "Open: Saved replies" }).click();
  await expect(page).toHaveURL(/\/saved/);
  await picture.click();
  await page.locator("header").getByRole("button", { name: "Sign out" }).click();
  await expect(picture).toHaveCount(0);
});
