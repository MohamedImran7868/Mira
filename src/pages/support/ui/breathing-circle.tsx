import type { Ref } from "react";
import { Pip, type PipControls } from "@/features/companion";
import { defineTexts } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { Button, Line } from "@/shared/ui";
import type { useBreath } from "../model/use-breath";
import styles from "./support-page.module.css";

const useTexts = defineTexts("breathing", {
  en: {
    rest: "Breathe with Pip",
    in: "Breathe in",
    out: "Breathe out",
    done: "Well done. Stay as long as you like.",
    minutes_one: "{{count}} minute",
    minutes_other: "{{count}} minutes",
    stop: "Stop",
  },
  ms: {
    rest: "Bernafas bersama Pip",
    in: "Tarik nafas",
    out: "Hembus nafas",
    done: "Syabas. Berehatlah selama yang anda mahu.",
    minutes_other: "{{count}} minit",
    stop: "Berhenti",
  },
});

type Props = { circle: Ref<HTMLDivElement>; pip: Ref<PipControls>; breath: ReturnType<typeof useBreath> };

export const BreathingCircle = ({ circle, pip, breath: { part, isOn, start, stop } }: Props) => {
  const t = useTexts();
  return (
    <div className={styles.breathing}>
      <div ref={circle} className={cn(styles.circle, !isOn && styles.resting)}>
        <i />
        <i />
        <i />
        <div className={styles.pip}>
          <Pip ref={pip} place="breathing" />
        </div>
      </div>
      <p className={styles.cue} role="status">
        {t(part)}
      </p>
      <Line>
        {isOn ? (
          <Button variant="quiet" onClick={stop}>
            {t("stop")}
          </Button>
        ) : (
          <>
            <Button onClick={() => start(1)}>{t("minutes", { count: 1 })}</Button>
            <Button variant="quiet" onClick={() => start(2)}>
              {t("minutes", { count: 2 })}
            </Button>
          </>
        )}
      </Line>
    </div>
  );
};
