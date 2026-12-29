import { Fragment } from "react";
import type { Health, HealthStatus } from "@contract/api.ts";
import { ColourKey, tip } from "@/features/console";
import { defineTexts } from "@/shared/i18n";
import { useHalfHourName } from "../lib/half-hours";
import styles from "./admin-health-page.module.css";
import { usePartTexts } from "./parts";

const useTexts = defineTexts("day-strips", {
  en: {
    working: "Working",
    slow: "Slow",
    down: "Down",
    not_set_up: "Not set up",
    unknown: "Not checked",
    seconds: "{{number}} s",
    milliseconds: "{{number}} ms",
    summary: "{{part}}: {{trouble}} of the last 48 half hours had a problem. Now: {{now}}.",
  },
  ms: {
    working: "Berfungsi",
    slow: "Perlahan",
    down: "Tergendala",
    not_set_up: "Belum disediakan",
    unknown: "Tidak disemak",
    seconds: "{{number}} s",
    milliseconds: "{{number}} ms",
    summary: "{{part}}: {{trouble}} daripada 48 setengah jam lepas bermasalah. Sekarang: {{now}}.",
  },
});

const COLOURS: Record<HealthStatus, string> = {
  working: "var(--chart-ok)",
  slow: "var(--chart-dial)",
  down: "var(--help)",
  not_set_up: "var(--chart-off)",
};
const STATUSES = ["working", "slow", "down", "not_set_up"] as const;

/** One strip for each part of Mira, with a bar for every half hour of the last day. */
export const DayStrips = ({ parts }: { parts: Health["parts"] }) => {
  const t = useTexts();
  const partName = usePartTexts();
  const timeName = useHalfHourName();
  const speed = (tookMs: number) =>
    tookMs < 1_000 ? t("milliseconds", { number: tookMs }) : t("seconds", { number: (tookMs / 1_000).toFixed(1) });
  return (
    <>
      <div className={styles.strips}>
        {parts.map(({ part, tookMs, now, halfHours }) => (
          <Fragment key={part}>
            <span>
              <b>{partName(part)}</b>
              <small>{now === "working" && tookMs !== null ? speed(tookMs) : t(now ?? "unknown")}</small>
            </span>
            <div
              className={styles.strip}
              role="img"
              aria-label={t("summary", {
                part: partName(part),
                trouble: halfHours.filter((status) => status === "slow" || status === "down").length,
                now: t(now ?? "unknown"),
              })}
            >
              {halfHours.map((status, slot) => (
                <i
                  key={slot}
                  className={status ? undefined : styles.unknown}
                  style={{ background: status ? COLOURS[status] : undefined, animationDelay: `${slot * 12}ms` }}
                  {...tip(t(status ?? "unknown"), partName(part), timeName(slot, halfHours.length))}
                  // Problems are listed below, so the keyboard doesn't have to stop at every bar.
                  tabIndex={-1}
                />
              ))}
            </div>
          </Fragment>
        ))}
      </div>
      <ColourKey items={STATUSES.map((status) => ({ name: t(status), colour: COLOURS[status] }))} />
    </>
  );
};
