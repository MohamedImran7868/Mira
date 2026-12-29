import type { Look } from "@contract/api.ts";
import { createStore, prefersStill } from "@/shared/lib";

export type Theme = "light" | "dark";
const root = document.documentElement;
const device = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;

const themeFor = (look: Look): Theme => {
  if (look === "device") return device?.matches ? "dark" : "light";
  return look === "night" ? "dark" : "light";
};

const theme = createStore<Theme>(root.dataset.theme === "dark" ? "dark" : "light");
export const useTheme = theme.use;

/** The home page turns its own sky, so the usual change stands back there. */
let hasOwnSky = false;
export const setOwnSky = (isOwn: boolean): void => {
  hasOwnSky = isOwn;
};

const put = (next: Theme): void => {
  root.dataset.theme = next;
  theme.set(next);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next === "dark" ? "#1c2344" : "#ffffff");
};

let origin: { x: number; y: number } | null = null;
addEventListener("pointerdown", ({ clientX, clientY }) => (origin = { x: clientX, y: clientY }), { passive: true });

/** Night spreads out slowly from where the person tapped. Pages with a sun of their own let it set meanwhile. */
const turnSlowly = (next: Theme): void => {
  const { x, y } = origin ?? { x: innerWidth / 2, y: 0 };
  root.style.setProperty("--turn-x", `${x}px`);
  root.style.setProperty("--turn-y", `${y}px`);
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty("--turn-reach", `${reach + 420}px`);
  root.dataset.turning = next;
  const turn = document.startViewTransition(() => put(next));
  void turn.finished.finally(() => {
    if (root.dataset.turning === next) delete root.dataset.turning;
  });
};

const show = (next: Theme): void => {
  if (next === theme.get() && root.dataset.theme) return;
  const canTurn = root.dataset.theme && !hasOwnSky && !prefersStill() && "startViewTransition" in document;
  if (canTurn) turnSlowly(next);
  else put(next);
};

let look: Look = "device";
export const applyLook = (next: Look): void => {
  look = next;
  show(themeFor(next));
};
device?.addEventListener("change", () => show(themeFor(look)));
