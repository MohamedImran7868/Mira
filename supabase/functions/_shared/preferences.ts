import type { Preferences } from "./contract/api.ts";
import { type Database, maybe } from "./database.ts";

export const START_PREFERENCES: Preferences = {
  look: "device",
  language: "en",
  pip: true,
  effects: null,
  sceneMoving: true,
  replyStyle: "listen",
  replyLength: "short",
  guessMood: false,
  countMe: true,
  quickExit: "weather",
};

const COLUMNS: Record<keyof Preferences, string> = {
  look: "look",
  language: "language",
  pip: "pip",
  effects: "effects",
  sceneMoving: "scene_moving",
  replyStyle: "reply_style",
  replyLength: "reply_length",
  guessMood: "guess_mood",
  countMe: "count_me",
  quickExit: "quick_exit",
};
const NAMES = Object.keys(COLUMNS) as (keyof Preferences)[];

export const readPreferences = async (db: Database, userId: string): Promise<Preferences> => {
  const row: Record<string, unknown> | null = await maybe(
    db.from("preferences").select("*").eq("user_id", userId).maybeSingle(),
  );
  if (!row) return START_PREFERENCES;
  return Object.fromEntries(NAMES.map((name) => [name, row[COLUMNS[name]]])) as Preferences;
};

export const toRow = (chosen: Partial<Preferences>): Record<string, unknown> =>
  Object.fromEntries(NAMES.filter((name) => chosen[name] !== undefined).map((name) => [COLUMNS[name], chosen[name]]));
