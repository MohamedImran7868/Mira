import { defineTexts } from "@/shared/i18n";

const useTexts = defineTexts("weeks", {
  en: { now: "This week", last: "Last week", ago_one: "{{count}} week ago", ago_other: "{{count}} weeks ago" },
  ms: { now: "Minggu ini", last: "Minggu lepas", ago_other: "{{count}} minggu lalu" },
});

/** Names a week by how many weeks ago it was. */
export const useWeekName = (): ((weeksAgo: number) => string) => {
  const t = useTexts();
  return (weeksAgo) => {
    if (weeksAgo === 0) return t("now");
    return weeksAgo === 1 ? t("last") : t("ago", { count: weeksAgo });
  };
};
