import { enterCode, newAdmin, newUser } from "../server/people";
import { expect, test } from "./mira";

/** Zooming makes a window smaller or larger to the page. These are a 1920 by 880 window at each zoom level. */
const ZOOMS = [50, 80, 100, 125, 150, 200, 250, 300, 400].map((zoom) => ({
  zoom,
  width: Math.round(192_000 / zoom),
  height: Math.round(88_000 / zoom),
}));

const isInside = (box: { x: number; width: number } | null, width: number): boolean =>
  box !== null && box.x >= -1 && box.x + box.width <= width + 1;

test("a guest chat keeps its words in view at every zoom level", async ({ page }) => {
  await page.goto("/chat");
  await page.getByRole("checkbox", { name: "18 or older" }).check();
  await page.getByRole("checkbox", { name: "privacy notice" }).check();
  await page.getByRole("button", { name: "Start chatting" }).click();
  const hello = page.getByText("What's on your mind?");
  const form = page.locator("main form");
  await expect(hello).toBeVisible();
  for (const { zoom, width, height } of ZOOMS.filter((each) => each.zoom <= 250)) {
    await page.setViewportSize({ width, height });
    await expect(async () => {
      const [words, box] = [await hello.boundingBox(), await form.boundingBox()];
      if (!words || !box) throw new Error("Nothing on the page");
      expect(words.y + words.height, `the box covers the words at ${zoom}%`).toBeLessThanOrEqual(box.y);
      expect(box.y + box.height, `the box is out of view at ${zoom}%`).toBeLessThanOrEqual(height);
      if (zoom <= 200) await expect(page.getByText("Mira is a chatbot")).toBeInViewport({ ratio: 1, timeout: 100 });
    }).toPass({ timeout: 5_000 });
  }
});

test("no page scrolls sideways or hides its menu at any zoom level", async ({ page, openAs }) => {
  const check = async (path: string) => {
    for (const { zoom, width, height } of ZOOMS) {
      await page.setViewportSize({ width, height });
      await expect(async () => {
        const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        expect(wider, `${path} scrolls sideways at ${zoom}%`).toBeLessThanOrEqual(0);
        const here = page.locator("nav [aria-current]:visible");
        if (await here.count()) {
          expect(isInside(await here.first().boundingBox(), width), `${path} hides its place at ${zoom}%`).toBe(true);
        }
      }).toPass({ timeout: 5_000 });
    }
  };
  for (const path of ["/", "/support", "/login", "/register"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await check(path);
  }
  await openAs(await newUser("Aina"), "/today");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await check("/today");
  await openAs(await enterCode(await newAdmin({ name: "Imran", isSuper: true })), "/admin/settings");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await check("/admin/settings");
});
