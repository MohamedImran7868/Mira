export const WHOLE_DAY = 1_440;

/** Minutes after midnight as a time box writes them. The end of the day shows as midnight. */
export const toClock = (minute: number): string => {
  const at = minute % WHOLE_DAY;
  return `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;
};

export const fromClock = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

/** A line that closes at midnight closes at the end of the day, not at its start. */
export const closingMinute = (time: string): number => fromClock(time) || WHOLE_DAY;
