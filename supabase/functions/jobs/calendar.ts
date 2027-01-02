import type { FestivalKind } from "../_shared/contract/api.ts";

/** Google's public list of Malaysian holidays. The saved dates stay in use when it can't be read. */
const CALENDAR =
  "https://calendar.google.com/calendar/ical/en.malaysia%23holiday%40group.v.calendar.google.com/public/basic.ics";

const NAMES: [RegExp, FestivalKind][] = [
  [/^(chinese|lunar) new year/i, "cny"],
  [/^hari raya (puasa|aidilfitri)/i, "fitri"],
  [/^hari raya (haji|aidiladha|qurban)/i, "adha"],
  [/^(deepavali|diwali)/i, "deepavali"],
  [/^christmas day/i, "christmas"],
];
const NOT_THE_DAY = /\b(eve|holiday|observed|second day|day 2|joint|in lieu)\b/i;

/** The first day of each festival from the calendar's text. */
export const findFestivals = (calendar: string, from: string): { kind: FestivalKind; day: string }[] => {
  const first = new Map<string, { kind: FestivalKind; day: string }>();
  for (const event of calendar.split("BEGIN:VEVENT").slice(1)) {
    // Google marks Deepavali itself as a "(regional holiday)", because Sarawak doesn't have the day off.
    const name = event.match(/^SUMMARY:(.*)$/m)?.[1].replace("(regional holiday)", "").trim() ?? "";
    const date = event.match(/^DTSTART(?:;VALUE=DATE)?:(\d{4})(\d{2})(\d{2})/m);
    const kind = NAMES.find(([pattern]) => pattern.test(name))?.[1];
    if (!date || !kind || NOT_THE_DAY.test(name)) continue;
    const day = date.slice(1).join("-");
    if (day < from) continue;
    // Two Aidilfitris can fall in one year, so the festival is told apart by month as well.
    const key = `${kind} ${Math.round(Date.parse(day) / (60 * 86_400_000))}`;
    const known = first.get(key);
    if (!known || day < known.day) first.set(key, { kind, day });
  }
  return [...first.values()].sort((one, other) => one.day.localeCompare(other.day));
};

export const readFestiveDays = async (from: string): Promise<{ kind: FestivalKind; day: string }[]> => {
  try {
    const response = await fetch(CALENDAR, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`status ${response.status}`);
    return findFestivals(await response.text(), from);
  } catch (error) {
    console.error("The holiday calendar couldn't be read:", (error as Error).message);
    return [];
  }
};
