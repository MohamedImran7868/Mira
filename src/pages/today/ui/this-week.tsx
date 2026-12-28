import { MoodDays, WeekGrid } from "@/features/mood-days";
import { useServer } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { addDays, dayOf, formatDay } from "@/shared/lib";
import { usePreferences } from "@/shared/preferences";
import { Loaded, MoodLegend, Section, Text } from "@/shared/ui";

const useTexts = defineTexts("this-week", {
  en: {
    title: "How your week felt",
    guess: "Some days are a guess by Mira. Tap a day to change it.",
    tap: "Tap a day to note how it felt.",
  },
  ms: {
    title: "Bagaimana minggu anda",
    guess: "Ada hari yang diteka oleh Mira. Tekan satu hari untuk mengubahnya.",
    tap: "Tekan satu hari untuk mencatat perasaan anda.",
  },
});

export const ThisWeek = () => {
  const t = useTexts();
  const language = useLanguage();
  const { guessMood } = usePreferences();
  const today = dayOf();
  const days = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
  const moods = useServer("moods", "list", { from: addDays(today, -6), to: today });
  return (
    <Section title={t("title")}>
      <Loaded query={moods}>
        {(found) => (
          <WeekGrid>
            <MoodDays days={days} moods={found} labelOf={(day) => formatDay(day, language, { weekday: "short" })} />
          </WeekGrid>
        )}
      </Loaded>
      <MoodLegend />
      <Text look="muted">{t(guessMood ? "guess" : "tap")}</Text>
    </Section>
  );
};
