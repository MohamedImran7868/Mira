import type { FestivalKind } from "@contract/api.ts";
import { useSiteState } from "@/shared/api";
import { usePerson } from "@/shared/auth";
import { dayOf, festivalOn, usePrefersStill } from "@/shared/lib";
import { usePreferences } from "@/shared/preferences";

/** The festival showing now, and whether this person wants to see it. */
export const useFestival = (): { festival: FestivalKind | null; isOn: boolean } => {
  const site = useSiteState();
  const { effects } = usePreferences();
  const prefersStill = usePrefersStill();
  const { me } = usePerson();
  const festival = me?.role === "admin" ? null : festivalOn(dayOf(), site);
  return { festival, isOn: festival !== null && (effects ?? !prefersStill) };
};
