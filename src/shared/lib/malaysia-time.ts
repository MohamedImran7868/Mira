import type { Language } from "@contract/api.ts";

const ZONE = "Asia/Kuala_Lumpur";
const LOCALE: Record<Language, string> = { en: "en-GB", ms: "ms-MY" };
export const DAY_MS = 86_400_000;

/** Days look like 2026-12-28 everywhere, counted in Malaysia. */
export const dayOf = (at: number | string | Date = Date.now()): string =>
  new Date(new Date(at).getTime() + 8 * 3_600_000).toISOString().slice(0, 10);

export const addDays = (day: string, days: number): string =>
  new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

export const minuteOfDay = (now = Date.now()): number => Math.floor(now / 60_000 + 8 * 60) % 1440;

export const formatDay = (
  day: string,
  language: Language,
  style: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" },
): string => new Date(day).toLocaleDateString(LOCALE[language], { ...style, timeZone: "UTC" });

export const formatTime = (at: string, language: Language): string =>
  new Date(at).toLocaleTimeString(LOCALE[language], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: ZONE,
  });

const TODAY: Record<Language, string> = { en: "Today", ms: "Hari ini" };
const YESTERDAY: Record<Language, string> = { en: "Yesterday", ms: "Semalam" };

/** "Today", "Yesterday", the weekday within a week, then the date. */
export const formatWhen = (at: string, language: Language): string => {
  const day = dayOf(at);
  const days = Math.round((Date.parse(dayOf()) - Date.parse(day)) / DAY_MS);
  if (days <= 0) return TODAY[language];
  if (days === 1) return YESTERDAY[language];
  if (days < 7) return formatDay(day, language, { weekday: "long" });
  const sameYear = day.slice(0, 4) === dayOf().slice(0, 4);
  return formatDay(day, language, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
};
