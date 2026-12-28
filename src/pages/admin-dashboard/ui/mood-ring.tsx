import { Chart, ChartLogo, Note, Part, tip } from "@/features/console";
import { defineTexts } from "@/shared/i18n";
import { MoodFace, MOODS, useMoodName } from "@/shared/ui";
import styles from "./admin-dashboard-page.module.css";

const useTexts = defineTexts("mood-ring", {
  en: {
    title: "How everyone felt",
    note: "All users together, no names. Hidden when fewer than 10 people have moods.",
    hidden: "Not enough moods yet",
  },
  ms: {
    title: "Perasaan semua orang",
    note: "Semua pengguna bersama, tanpa nama. Disembunyikan apabila kurang daripada 10 orang mempunyai catatan perasaan.",
    hidden: "Belum cukup catatan perasaan",
  },
});

const RADIUS = 86;
const AROUND = 2 * Math.PI * RADIUS;
const GAP = 4;

/** Whole percents that always add up to 100. */
const toPercents = (moods: number[]): number[] => {
  const total = moods.reduce((sum, count) => sum + count, 0) || 1;
  const exact = moods.map((count) => (count / total) * 100);
  const percents = exact.map(Math.floor);
  const left = 100 - percents.reduce((sum, percent) => sum + percent, 0);
  exact
    .map((value, index) => ({ index, rest: value - percents[index] }))
    .sort((one, other) => other.rest - one.rest)
    .slice(0, left)
    .forEach(({ index }) => percents[index]++);
  return percents;
};

export const MoodRing = ({ moods }: { moods: number[] | null }) => {
  const t = useTexts();
  const nameOf = useMoodName();
  const percents = moods && toPercents(moods);
  const slices = MOODS.map((mood, index) => ({
    mood,
    percent: percents?.[index] ?? 0,
    before: percents?.slice(0, index).reduce((sum, percent) => sum + percent, 0) ?? 0,
  }));
  return (
    <Part title={t("title")}>
      <div className={styles.ring}>
        <Chart>
          <svg viewBox="-104 -104 208 208" role="group" aria-label={t("title")}>
            <circle className={styles.orbit} r={percents ? 70 : RADIUS} />
            {slices
              .filter(({ percent }) => percent > 0)
              .map(({ mood, percent, before }, index) => {
                const length = Math.max(1, (AROUND * percent) / 100 - GAP);
                return (
                  <g key={mood} className={styles.glowing} color={`var(--mood-${mood})`}>
                    <circle
                      className={styles.slice}
                      style={{ animationDelay: `${index * 150}ms` }}
                      r={RADIUS}
                      stroke="currentColor"
                      strokeDasharray={`${length} ${AROUND - length}`}
                      transform={`rotate(${before * 3.6 - 90 + 1.3})`}
                      role="img"
                      aria-label={`${nameOf(mood)}: ${percent}%`}
                      {...tip(`${percent}%`, nameOf(mood))}
                    />
                  </g>
                );
              })}
            <ChartLogo size={92} isThinking />
          </svg>
        </Chart>
        {percents ? (
          <ul>
            {slices.map(({ mood, percent }) => (
              <li key={mood}>
                <MoodFace mood={mood} size={24} />
                {nameOf(mood)}
                <b>{`${percent}%`}</b>
              </li>
            ))}
          </ul>
        ) : (
          <p>{t("hidden")}</p>
        )}
      </div>
      <Note>{t("note")}</Note>
    </Part>
  );
};
