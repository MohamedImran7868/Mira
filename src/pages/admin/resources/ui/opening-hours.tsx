import { Fragment } from "react";
import type { CheckedHelpline } from "@contract/api.ts";
import { tip } from "@/features/console";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { cn, formatHours, minuteOfDay, useClock } from "@/shared/lib";
import { WHOLE_DAY } from "../lib/clock-time";
import styles from "./admin-resources-page.module.css";

const useTexts = defineTexts("opening-hours", { en: { now: "Now" }, ms: { now: "Sekarang" } });

const HOURS = {
  en: ["12am", "6am", "12pm", "6pm", "12am"],
  ms: ["12 mlm", "6 pg", "12 tgh", "6 ptg", "12 mlm"],
};

/** When each helpline is open, on one day, with a line for this moment. Its word sits on the side with more room. */
export const OpeningHours = ({ helplines }: { helplines: CheckedHelpline[] }) => {
  const t = useTexts();
  const language = useLanguage();
  const now = minuteOfDay(useClock()) / WHOLE_DAY;
  return (
    <div className={styles.day}>
      {helplines.map((line) => {
        const hours = formatHours(line, language);
        return (
          <Fragment key={line.id}>
            <span>
              {line.name}
              <small>{hours}</small>
            </span>
            <div className={styles.whole}>
              <i
                style={{
                  left: `${(line.opensMinute / WHOLE_DAY) * 100}%`,
                  width: `${((line.closesMinute - line.opensMinute) / WHOLE_DAY) * 100}%`,
                }}
                role="img"
                aria-label={`${line.name}: ${hours}`}
                {...tip(line.name, hours)}
              />
            </div>
          </Fragment>
        );
      })}
      <span />
      <div className={styles.scale} aria-hidden="true">
        {HOURS[language].map((hour, index) => (
          <span key={index}>{hour}</span>
        ))}
      </div>
      <div className={cn(styles.now, now > 0.5 && styles.late)} style={{ "--now": now }} aria-hidden="true">
        <b>{t("now")}</b>
      </div>
    </div>
  );
};
