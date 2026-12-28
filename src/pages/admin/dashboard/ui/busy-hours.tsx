import { Fragment } from "react";
import { Part, tip } from "@/features/console";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { addDays, formatDay } from "@/shared/lib";
import styles from "./admin-dashboard-page.module.css";

const useTexts = defineTexts("busy-hours", {
  en: {
    title: "When people talk",
    messages_one: "{{count}} message",
    messages_other: "{{count}} messages",
    from: "{{day}}, from {{hour}}",
  },
  ms: {
    title: "Bila orang bersembang",
    messages_other: "{{count}} mesej",
    from: "{{day}}, dari {{hour}}",
  },
});

/** Any Monday will do, to get the names of the days. */
const MONDAY = "2026-01-05";
const PARTS = 8;
const HOURS = {
  en: ["12am", "3am", "6am", "9am", "12pm", "3pm", "6pm", "9pm"],
  ms: ["12 mlm", "3 pg", "6 pg", "9 pg", "12 tgh", "3 ptg", "6 ptg", "9 mlm"],
};

/** Messages in each three hours of the week. Darker is busier. */
export const BusyHours = ({ hours }: { hours: number[] }) => {
  const t = useTexts();
  const language = useLanguage();
  const busiest = Math.max(1, ...hours);
  const dayName = (index: number, weekday: "short" | "long") =>
    formatDay(addDays(MONDAY, index), language, { weekday });
  return (
    <Part title={t("title")}>
      <div className={styles.heat} role="group" aria-label={t("title")}>
        {Array.from({ length: 7 }, (_, day) => (
          <Fragment key={day}>
            <span>{dayName(day, "short")}</span>
            {hours.slice(day * PARTS, (day + 1) * PARTS).map((count, part) => {
              const when = t("from", { day: dayName(day, "long"), hour: HOURS[language][part] });
              const what = t("messages", { count });
              return (
                <i
                  key={part}
                  style={{
                    "--part": `${Math.round((count / busiest) * 100)}%`,
                    animationDelay: `${(day + part) * 35}ms`,
                  }}
                  role="img"
                  aria-label={`${when}: ${what}`}
                  {...tip(what, when)}
                />
              );
            })}
          </Fragment>
        ))}
        <span />
        {HOURS[language].map((hour) => (
          <span key={hour}>{hour}</span>
        ))}
      </div>
    </Part>
  );
};
