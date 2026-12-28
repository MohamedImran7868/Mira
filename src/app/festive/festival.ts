import type { FestivalKind, SiteState } from "@contract/api.ts";
import { useSiteState } from "@/shared/api";
import { usePerson } from "@/shared/auth";
import { addDays, dayOf, usePrefersStill } from "@/shared/lib";
import { usePreferences } from "@/shared/preferences";

/** Twenty days: ten before the day, the day itself, and nine after. */
export const festivalOn = (day: string, { festivals, festiveOn }: SiteState): FestivalKind | null => {
  if (!festiveOn) return null;
  return festivals.find((each) => day >= addDays(each.day, -10) && day <= addDays(each.day, 9))?.kind ?? null;
};

/** The festival showing now, and whether this person wants to see it. */
export const useFestival = (): { festival: FestivalKind | null; isOn: boolean } => {
  const site = useSiteState();
  const { effects } = usePreferences();
  const prefersStill = usePrefersStill();
  const { me } = usePerson();
  const festival = me?.role === "admin" ? null : festivalOn(dayOf(), site);
  return { festival, isOn: festival !== null && (effects ?? !prefersStill) };
};
