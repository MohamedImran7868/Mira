import type { Preferences } from "@contract/api.ts";
import { callServer } from "@/shared/api";
import { isSignedIn } from "@/shared/auth";
import { changeLanguage, currentLanguage } from "@/shared/i18n";
import { createStore, readStored, store } from "@/shared/lib";
import { applyLook } from "@/shared/theme";

const STORED = "mira-preferences";

const START: Preferences = {
  look: "device",
  language: currentLanguage(),
  pip: true,
  effects: null,
  sceneMoving: true,
  replyStyle: "listen",
  replyLength: "short",
  guessMood: false,
  countMe: true,
  quickExit: "weather",
};

const preferences = createStore<Preferences>({ ...START, ...readStored<Partial<Preferences>>(STORED) });
export const usePreferences = preferences.use;
export const readPreferences = preferences.get;

/** Makes this device follow the choices, without telling the server. */
export const showPreferences = (next: Preferences): void => {
  preferences.set(next);
  store(STORED, next);
  applyLook(next.look);
  if (next.language !== currentLanguage()) changeLanguage(next.language);
};

/** Changes a choice now, here and in the account. */
export const savePreferences = async (change: Partial<Preferences>): Promise<void> => {
  showPreferences({ ...preferences.get(), ...change });
  if (isSignedIn()) await callServer("me", "savePreferences", change);
};
