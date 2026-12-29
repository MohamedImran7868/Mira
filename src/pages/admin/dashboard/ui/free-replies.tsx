import type { DashboardNumbers } from "@contract/api.ts";
import { Chart, Note, Part } from "@/features/console";
import { LIMITS } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import styles from "./admin-dashboard-page.module.css";

const useTexts = defineTexts("free-replies", {
  en: {
    title: "Free AI used today",
    of: "of about {{total}} replies",
    guests: "Guests used {{used}} of their {{pool}}.",
  },
  ms: {
    title: "AI percuma digunakan hari ini",
    of: "daripada kira-kira {{total}} jawapan",
    guests: "Tetamu menggunakan {{used}} daripada {{pool}} bahagian mereka.",
  },
});

const ARC = "M-80 0A80 80 0 0 1 80 0";

export const FreeReplies = ({ numbers }: { numbers: DashboardNumbers }) => {
  const t = useTexts();
  const { usedToday, guestsUsedToday, guestPool } = numbers;
  const total = LIMITS.freeRepliesPerDay;
  const of = t("of", { total });
  return (
    <Part title={t("title")}>
      <div className={styles.gauge}>
        <Chart>
          <svg viewBox="-104 -100 208 124" role="img" aria-label={`${usedToday} ${of}`}>
            <path className={styles.gaugeBack} d={ARC} />
            {usedToday > 0 && (
              <path
                className={styles.gaugeUsed}
                d={ARC}
                pathLength={1}
                strokeDasharray={`${Math.min(1, usedToday / total)} 2`}
              />
            )}
            <text className={styles.gaugeNumber} y="-14" textAnchor="middle">
              {usedToday}
            </text>
            <text y="8" textAnchor="middle">
              {of}
            </text>
          </svg>
        </Chart>
      </div>
      <Note>{t("guests", { used: guestsUsedToday, pool: guestPool })}</Note>
    </Part>
  );
};
