import type { Page } from "@playwright/test";
import { call, enterCode, newAdmin, newUser, type Person, talk } from "../server/people";
import headers from "../../vercel.json" with { type: "json" };
import { expect, expectAccessible, test } from "./mira";

const GUEST = ["/", "/chat", "/support", "/about", "/login", "/register", "/reset-password", "/privacy-and-terms"];
const USER = ["/today", "/chats", "/journal", "/mood", "/saved", "/feedback", "/profile", "/support"];
const ADMIN = ["", "/users", "/feedback", "/resources", "/health", "/team", "/security", "/settings", "/account"].map(
  (path) => `/admin${path}`,
);

const people: { user?: Person; admin?: Person } = {};
test.beforeAll(async () => {
  people.user = await newUser("Aina");
  const { done } = await talk(people.user, { message: "It was a long day" });
  await call(people.user, "keepsakes", "save", { messageId: done?.messageId ?? "" });
  people.admin = await enterCode(await newAdmin({ name: "Imran", isSuper: true }));
});

const LOOKS = [
  { name: "a computer by day in English", size: { width: 1280, height: 800 }, look: "day", language: "en" },
  { name: "a phone at night in Bahasa Melayu", size: { width: 360, height: 740 }, look: "night", language: "ms" },
] as const;

for (const { name, size, look, language } of LOOKS) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: size });
    test.beforeAll(async () => {
      for (const person of Object.values(people)) await call(person, "me", "savePreferences", { look, language });
    });
    const visit = async (page: Page, path: string) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.waitForLoadState("networkidle");
      const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wider, `${path} scrolls sideways`).toBeLessThanOrEqual(0);
      await expectAccessible(page);
    };

    for (const path of GUEST) {
      test(`a guest can use ${path}`, async ({ page }) => {
        await page.addInitScript(
          (chosen) => {
            localStorage.setItem("mira-preferences", JSON.stringify(chosen));
            localStorage.setItem("mira-language", JSON.stringify(chosen.language));
          },
          { look, language },
        );
        await visit(page, path);
      });
    }
    for (const [role, paths] of [
      ["user", USER],
      ["admin", ADMIN],
    ] as const) {
      for (const path of paths) {
        test(`${role === "user" ? "a user" : "an admin"} can use ${path}`, async ({ page, openAs }) => {
          const person = people[role];
          if (!person) throw new Error("Nobody to sign in as");
          await openAs(person, path);
          await visit(page, path);
        });
      }
    }
  });
}

test("the security rules of the live site block nothing Mira needs", async ({ page }) => {
  const rules = headers.headers.flatMap((each) => each.headers).find(({ key }) => key === "Content-Security-Policy");
  const policy = rules?.value.replaceAll(/https:\/\/\w+\.supabase\.co/g, "http://127.0.0.1:54330") ?? "";
  expect(policy).toContain("default-src 'self'");
  await page.route(/localhost:5173\/[\w-]*$/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), "content-security-policy": policy } });
  });
  // Chrome treats a page that a test handed over as a stranger to this computer, so the test passes these on too.
  await page.route("**/functions/v1/**", async (route) => route.fulfill({ response: await route.fetch() }));
  // A blocked file shows up in the console, which fails the test.
  for (const path of ["/", "/register", "/support"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
  }
});
