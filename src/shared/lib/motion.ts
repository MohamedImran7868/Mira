import { useSyncExternalStore } from "react";

const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

/** True when the device asks for less motion. */
export const prefersStill = (): boolean => query?.matches ?? false;

const listen = (listener: () => void) => {
  query?.addEventListener("change", listener);
  return () => query?.removeEventListener("change", listener);
};
export const usePrefersStill = (): boolean => useSyncExternalStore(listen, prefersStill, () => false);

export const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));
export const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;
/** Starts and ends gently. */
export const ease = (amount: number): number => {
  const t = clamp(amount);
  return t * t * t * (t * (6 * t - 15) + 10);
};
