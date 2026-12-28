/** How much something grew since the period before, in whole percent. Null when there was nothing to compare with. */
export const growth = (now: number, before: number): number | null =>
  before > 0 ? Math.round(((now - before) / before) * 100) : null;

/** Puts a plus or a real minus in front. */
export const signed = (number: number, decimals = 0): string =>
  `${number > 0 ? "+" : number < 0 ? "\u2212" : ""}${Math.abs(number).toFixed(decimals)}`;
