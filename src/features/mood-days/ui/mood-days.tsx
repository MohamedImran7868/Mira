import { type ReactNode, useState } from "react";
import type { DayMood } from "@contract/api.ts";
import { useChange } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { cn, dayOf, formatDay } from "@/shared/lib";
import { Dialog, Failure, MoodFace, MoodPicker, useMoodName } from "@/shared/ui";
import styles from "./mood-days.module.css";

const useTexts = defineTexts("mood-days", {
  en: { change: "{{day}}: {{mood}}. Change", ask: "How did {{day}} feel?" },
  ms: { change: "{{day}}: {{mood}}. Ubah", ask: "Bagaimana perasaan anda pada {{day}}?" },
});

const WHOLE_DAY = { weekday: "short", day: "numeric", month: "long" } as const;

type Props = {
  /** The days to show, oldest first. Days that haven't come yet can't be tapped. */
  days: string[];
  moods: DayMood[];
  labelOf: (day: string) => string;
};

const ChangeMood = ({ day, moods, onClose }: { day: string; moods: DayMood[]; onClose: () => void }) => {
  const t = useTexts();
  const language = useLanguage();
  const save = useChange("moods", "save", { refresh: [["moods"]], onDone: onClose });
  const title = t("ask", { day: formatDay(day, language) });
  return (
    <Dialog title={title} onClose={onClose}>
      <MoodPicker
        label={title}
        value={moods.find((entry) => entry.day === day)?.mood ?? null}
        isBusy={save.isPending}
        onPick={(mood) => save.mutate({ day, mood })}
      />
      <Failure error={save.error} />
    </Dialog>
  );
};

/** One face for each day, seven in a row. Tap a day to change it. */
export const MoodDays = ({ days, moods, labelOf }: Props) => {
  const t = useTexts();
  const language = useLanguage();
  const nameOf = useMoodName();
  const [asking, setAsking] = useState<string | null>(null);
  const today = dayOf();
  return (
    <>
      {days.map((day) => {
        const mood = moods.find((entry) => entry.day === day)?.mood ?? null;
        return (
          <button
            key={day}
            type="button"
            className={cn(styles.day, day > today && styles.later)}
            disabled={day > today}
            aria-label={t("change", { day: formatDay(day, language, WHOLE_DAY), mood: nameOf(mood) })}
            onClick={() => setAsking(day)}
          >
            {/* A new key makes the face pop when it changes. */}
            <span key={mood ?? 0}>
              <MoodFace mood={mood} />
            </span>
            {labelOf(day)}
          </button>
        );
      })}
      {asking && <ChangeMood day={asking} moods={moods} onClose={() => setAsking(null)} />}
    </>
  );
};

export const WeekGrid = ({ children }: { children: ReactNode }) => <div className={styles.grid}>{children}</div>;
