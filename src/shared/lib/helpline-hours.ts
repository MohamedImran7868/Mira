import type { Helpline, Language } from "@contract/api.ts";
import { minuteOfDay } from "./malaysia-time";

const clock = (minute: number, language: Language): string => {
  if (minute % 1440 === 0) return language === "en" ? "midnight" : "tengah malam";
  const hour = Math.floor(minute / 60);
  const time = `${hour % 12 || 12}${minute % 60 ? `:${String(minute % 60).padStart(2, "0")}` : ""}`;
  if (language === "en") return `${time}${hour < 12 ? "am" : "pm"}`;
  return `${time} ${hour < 12 ? "pagi" : hour < 14 ? "tengah hari" : hour < 19 ? "petang" : "malam"}`;
};

type Hours = Pick<Helpline, "opensMinute" | "closesMinute">;

export const isAlwaysOpen = ({ opensMinute, closesMinute }: Hours): boolean => closesMinute - opensMinute >= 1440;

export const isOpenNow = (line: Hours, now = minuteOfDay()): boolean =>
  now >= line.opensMinute && now < line.closesMinute;

export const formatHours = (line: Hours, language: Language): string => {
  if (isAlwaysOpen(line)) return language === "en" ? "24 hours" : "24 jam";
  return `${clock(line.opensMinute, language)} ${language === "en" ? "to" : "hingga"} ${clock(line.closesMinute, language)}`;
};

export const opensAt = (line: Hours, language: Language): string => clock(line.opensMinute, language);
export const closesAt = (line: Hours, language: Language): string => clock(line.closesMinute, language);

/** The address that starts a call. */
export const telLink = (number: string): string => `tel:${number.replace(/[^\d+]/g, "")}`;
/** WhatsApp wants the number with Malaysia's 60 in front. */
export const whatsappLink = (number: string): string =>
  `https://wa.me/${number.replace(/\D/g, "").replace(/^0/, "60")}`;
