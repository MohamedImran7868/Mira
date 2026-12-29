import { addDays } from "@/shared/lib";

/** A month looks like 2026-12. */
export const monthOf = (day: string): string => day.slice(0, 7);

export const moveMonth = (month: string, by: number): string => {
  const [year = 0, number = 1] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7);
};

export const daysOf = (month: string): string[] => {
  const first = `${month}-01`;
  const length = Math.round((Date.parse(`${moveMonth(month, 1)}-01`) - Date.parse(first)) / 86_400_000);
  return Array.from({ length }, (_, index) => addDays(first, index));
};

/** How many empty places come before the first day, in a week that starts on Monday. */
export const emptyBefore = (month: string): number => (new Date(`${month}-01`).getUTCDay() + 6) % 7;
