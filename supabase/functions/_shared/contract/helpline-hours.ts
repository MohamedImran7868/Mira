import type { Helpline, Language } from "./api.ts";

type Hours = Pick<Helpline, "opensMinute" | "closesMinute">;

const WHOLE_DAY = 1_440;

export const isAlwaysOpen = ({ opensMinute, closesMinute }: Hours): boolean => closesMinute - opensMinute >= WHOLE_DAY;

/** Minutes after midnight, the way people say it: "8am", "8 pagi". */
export const sayTime = (minute: number, language: Language): string => {
  if (minute % WHOLE_DAY === 0) return language === "en" ? "midnight" : "tengah malam";
  const hour = Math.floor(minute / 60);
  const time = `${hour % 12 || 12}${minute % 60 ? `:${String(minute % 60).padStart(2, "0")}` : ""}`;
  if (language === "en") return `${time}${hour < 12 ? "am" : "pm"}`;
  return `${time} ${hour < 12 ? "pagi" : hour < 14 ? "tengah hari" : hour < 19 ? "petang" : "malam"}`;
};

export const formatHours = (line: Hours, language: Language): string => {
  if (isAlwaysOpen(line)) return language === "en" ? "24 hours" : "24 jam";
  const until = language === "en" ? "to" : "hingga";
  return `${sayTime(line.opensMinute, language)} ${until} ${sayTime(line.closesMinute, language)}`;
};
