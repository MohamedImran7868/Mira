import type { Mood } from "@contract/api.ts";
import { useCommonTexts } from "@/shared/i18n";
import styles from "./mood.module.css";

export const MOODS: Mood[] = [1, 2, 3, 4, 5];

const MOUTHS: Record<Mood, string> = {
  1: "M13 25q8 8 16 0",
  2: "M14 27q7 2.5 14 0",
  3: "M14 29q7-5 14 0",
  4: "M13 28q4-4 8 0t8 0",
  5: "M14 28h14M11 12l6 2.5M31 12l-6 2.5",
};

/** A face for one mood, or a dotted ring when nothing is noted. */
export const MoodFace = ({ mood, size = 46 }: { mood: Mood | null; size?: number }) => (
  <svg viewBox="0 0 42 42" width={size} height={size} aria-hidden="true">
    {mood ? (
      <>
        <circle cx="21" cy="21" r="21" fill={`var(--mood-${mood})`} />
        <g
          fill="none"
          stroke={mood > 3 ? "var(--mood-ink-light)" : "var(--mood-ink)"}
          strokeWidth="2.6"
          strokeLinecap="round"
        >
          <path d="M14.5 16.5v1.5M27.5 16.5v1.5" />
          <path d={MOUTHS[mood]} />
        </g>
      </>
    ) : (
      <circle cx="21" cy="21" r="19.5" fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeDasharray="4 4" />
    )}
  </svg>
);

const NAMES = { 1: "good", 2: "okay", 3: "low", 4: "worried", 5: "upset" } as const;

export const useMoodName = (): ((mood: Mood | null) => string) => {
  const t = useCommonTexts();
  return (mood) => t(mood ? NAMES[mood] : "noMood");
};

export const MoodLegend = () => {
  const nameOf = useMoodName();
  return (
    <ul className={styles.legend}>
      {[...MOODS, null].map((mood) => (
        <li key={mood ?? 0}>
          <MoodFace mood={mood} size={22} />
          {nameOf(mood)}
        </li>
      ))}
    </ul>
  );
};

type PickerProps = { label: string; value: Mood | null; onPick: (mood: Mood) => void; isBusy?: boolean };
export const MoodPicker = ({ label, value, onPick, isBusy }: PickerProps) => {
  const nameOf = useMoodName();
  return (
    <div className={styles.picker} role="group" aria-label={label}>
      {MOODS.map((mood) => (
        <button key={mood} type="button" aria-pressed={mood === value} disabled={isBusy} onClick={() => onPick(mood)}>
          <MoodFace mood={mood} size={40} />
          <span>{nameOf(mood)}</span>
        </button>
      ))}
    </div>
  );
};
