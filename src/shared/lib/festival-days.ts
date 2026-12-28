import type { FestivalKind, SiteState } from "@contract/api.ts";
import { addDays } from "./malaysia-time";

/** Twenty days: ten before the day, the day itself, and nine after. */
export const festivalOn = (
  day: string,
  { festivals, festiveOn }: Pick<SiteState, "festivals" | "festiveOn">,
): FestivalKind | null => {
  if (!festiveOn) return null;
  return festivals.find((each) => day >= addDays(each.day, -10) && day <= addDays(each.day, 9))?.kind ?? null;
};
