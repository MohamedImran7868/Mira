import type { DayMood } from "@contract/api.ts";

/** Fewer days than this say nothing yet. */
const ENOUGH = 5;

export type Insight =
  | { kind: "tooFew"; noted: number }
  | { kind: "mostly"; isLight: boolean; days: number; noted: number; hardWeekday: number | null };

/** Counts only what is there. It never explains why, and never sounds like a diagnosis. */
export const whatStandsOut = (moods: DayMood[]): Insight => {
  const noted = moods.length;
  if (noted < ENOUGH) return { kind: "tooFew", noted };
  const light = moods.filter(({ mood }) => mood <= 2).length;
  const isLight = light * 2 >= noted;
  const hard = new Map<number, number>();
  for (const { day, mood } of moods) {
    if (mood <= 2) continue;
    const weekday = new Date(day).getUTCDay();
    hard.set(weekday, (hard.get(weekday) ?? 0) + 1);
  }
  const [first, second] = [...hard].sort((a, b) => b[1] - a[1]);
  // One weekday has to stand out clearly, at least twice and more often than any other.
  const stands = first && first[1] >= 2 && first[1] > (second?.[1] ?? 0);
  return {
    kind: "mostly",
    isLight,
    days: isLight ? light : noted - light,
    noted,
    hardWeekday: stands ? first[0] : null,
  };
};
