import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import type { FestivalKind } from "@contract/api.ts";
import { PATHS } from "@/shared/config";
import { cn } from "@/shared/lib";
import { useFestival } from "./festival";
import styles from "./festive-effects.module.css";
import { startSeason } from "./season";

/** Chats stay calm, so nothing hangs there. */
const HUNG: string[] = [PATHS.home, PATHS.today, PATHS.about, PATHS.support, PATHS.profile];

const Season = ({ festival, isHung, isInFront }: { festival: FestivalKind; isHung: boolean; isInFront: boolean }) => {
  const fall = useRef<HTMLCanvasElement>(null);
  const hang = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!fall.current) return;
    return startSeason({ festival, fallCanvas: fall.current, hangCanvas: isHung ? hang.current : null });
  }, [festival, isHung]);
  return (
    <div aria-hidden="true">
      <canvas ref={fall} className={cn(styles.canvas, isInFront && styles.inFront)} />
      {isHung && <canvas ref={hang} className={cn(styles.canvas, styles.hanging)} />}
    </div>
  );
};

export const FestiveEffects = () => {
  const { pathname } = useLocation();
  const { festival, isOn } = useFestival();
  if (!festival || !isOn) return null;
  return <Season festival={festival} isHung={HUNG.includes(pathname)} isInFront={pathname === PATHS.home} />;
};
