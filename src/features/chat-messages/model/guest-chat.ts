import type { GuestLine } from "@contract/api.ts";
import { createStore } from "@/shared/lib";

export type GuestChat = {
  /** Agreed to the terms and the privacy notice, in this tab. */
  agreed: boolean;
  lines: GuestLine[];
  left: number | null;
  /** After a crisis reply, nothing here asks for an account. */
  hadCrisis: boolean;
};

const NAME = "mira-guest-chat";
const EMPTY: GuestChat = { agreed: false, lines: [], left: null, hadCrisis: false };

/** Lives in this tab only and goes when the tab closes. */
const read = (): GuestChat => {
  try {
    return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(NAME) ?? "{}") };
  } catch {
    return EMPTY;
  }
};

const chat = createStore<GuestChat>(read());
export const useGuestChat = chat.use;
export const readGuestChat = chat.get;

export const changeGuestChat = (change: Partial<GuestChat>): void => {
  chat.set({ ...chat.get(), ...change });
  try {
    sessionStorage.setItem(NAME, JSON.stringify(chat.get()));
  } catch {
    // A private window can refuse. The chat still works until the page reloads.
  }
};

export const forgetGuestChat = (): void => {
  chat.set(EMPTY);
  try {
    sessionStorage.removeItem(NAME);
  } catch {
    // Nothing was kept.
  }
};
