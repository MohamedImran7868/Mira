import type { Helpline } from "@contract/api.ts";
import { minuteOfDay } from "./malaysia-time";

export { formatHours, isAlwaysOpen, sayTime } from "@contract/helpline-hours.ts";

export const isOpenNow = (
  { opensMinute, closesMinute }: Pick<Helpline, "opensMinute" | "closesMinute">,
  now = minuteOfDay(),
): boolean => now >= opensMinute && now < closesMinute;

/** The address that starts a call. */
export const telLink = (number: string): string => `tel:${number.replace(/[^\d+]/g, "")}`;
/** WhatsApp wants the number with Malaysia's 60 in front. */
export const whatsappLink = (number: string): string =>
  `https://wa.me/${number.replace(/\D/g, "").replace(/^0/, "60")}`;
