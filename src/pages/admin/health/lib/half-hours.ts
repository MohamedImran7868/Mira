import { defineTexts } from "@/shared/i18n";

const useTexts = defineTexts("half-hours", {
  en: {
    now: "Just now",
    minutes: "30 minutes ago",
    hours_one: "{{count}} hour ago",
    hours_other: "{{count}} hours ago",
  },
  ms: { now: "Baru sahaja", minutes: "30 minit lalu", hours_other: "{{count}} jam lalu" },
});

/** Names one of the last 48 half hours. The last one is now. */
export const useHalfHourName = (): ((slot: number, slots: number) => string) => {
  const t = useTexts();
  return (slot, slots) => {
    const hours = (slots - 1 - slot) / 2;
    if (hours < 0.5) return t("now");
    return hours < 1 ? t("minutes") : t("hours", { count: hours });
  };
};
