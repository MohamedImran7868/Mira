import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";
import { newAddress, type Person } from "../server/people";

const MAILBOX = "http://127.0.0.1:54324/api/v1";

type Site = {
  /** Every test comes from an address of its own, so their limits don't touch each other. */
  ownAddress: undefined;
  /** Fails the test when a page throws or complains in the console. */
  noErrors: undefined;
  /** Opens a page as someone who is already signed in. */
  openAs: (person: Person, path: string) => Promise<void>;
};

export const test = base.extend<Site>({
  ownAddress: [
    async ({ context }, run) => {
      const address = newAddress();
      await context.route("**/functions/v1/**", (route) =>
        route.continue({ headers: { ...route.request().headers(), "x-forwarded-for": address } }),
      );
      await run(undefined);
    },
    { auto: true },
  ],
  noErrors: [
    async ({ page }, run) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        // The browser also logs each refusal from the server. The tests expect some of those.
        const isRefusal = message.text().startsWith("Failed to load resource");
        if (message.type() === "error" && !isRefusal) problems.push(message.text());
      });
      await run(undefined);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
  openAs: async ({ page }, run) => {
    await run(async (person, path) => {
      const { data } = await person.client.auth.getSession();
      await page.goto("/privacy-and-terms");
      await page.evaluate((session) => {
        localStorage.setItem("sb-127-auth-token", JSON.stringify(session));
      }, data.session);
      await page.goto(path);
    });
  },
});

export { expect };

/** Waits for the newest email to someone and gives back the link in it. */
export const emailLink = async (address: string): Promise<string> => {
  let html = "";
  await expect(async () => {
    const search = await fetch(`${MAILBOX}/search?query=${encodeURIComponent(`to:${address}`)}`);
    const { messages } = (await search.json()) as { messages: { ID: string }[] };
    expect(messages.length).toBeGreaterThan(0);
    const email = await fetch(`${MAILBOX}/message/${messages[0].ID}`);
    html = ((await email.json()) as { HTML: string }).HTML;
  }).toPass();
  return (html.match(/href="([^"]+)"/)?.[1] ?? "").replaceAll("&amp;", "&");
};

/** Checks the page against the accessibility rules, once everything has faded in. */
export const expectAccessible = async (page: Page): Promise<void> => {
  // Everything in view, so the menu at the bottom of a phone covers nothing.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: page.viewportSize()?.width ?? 1280, height: Math.min(height + 200, 6_000) });
  await page
    .waitForFunction(() => document.getAnimations().every((each) => each.playState !== "running"), null, {
      timeout: 5_000,
    })
    .catch(() => undefined);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`)).toEqual(
    [],
  );
};

export const say = async (page: Page, message: string): Promise<void> => {
  await page.getByRole("textbox", { name: "Message" }).fill(message);
  await page.getByRole("button", { name: "Send", exact: true }).click();
};
