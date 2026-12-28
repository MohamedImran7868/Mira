import { useSiteState } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { dayOf, festivalOn, formatDay } from "@/shared/lib";

const useTexts = defineTexts("festive-note", {
  en: {
    cny: "Chinese New Year",
    fitri: "Hari Raya Aidilfitri",
    adha: "Hari Raya Aidiladha",
    deepavali: "Deepavali",
    christmas: "Christmas",
    now: "{{festival}} is showing now.",
    next: "Next is {{festival}} on {{day}}.",
  },
  ms: {
    cny: "Tahun Baharu Cina",
    fitri: "Hari Raya Aidilfitri",
    adha: "Hari Raya Aidiladha",
    deepavali: "Deepavali",
    christmas: "Krismas",
    now: "{{festival}} sedang dipaparkan.",
    next: "Seterusnya {{festival}} pada {{day}}.",
  },
});

/** Says which festival shows now, or which one is next. */
export const useFestiveNote = (): string => {
  const t = useTexts();
  const language = useLanguage();
  const site = useSiteState();
  const today = dayOf();
  const now = festivalOn(today, site);
  if (now) return t("now", { festival: t(now) });
  const next = site.festivals.find(({ day }) => day > today);
  return next ? t("next", { festival: t(next.kind), day: formatDay(next.day, language) }) : "";
};
