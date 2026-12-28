import type { Attack } from "@contract/api.ts";
import { Chart, ChartLogo, tip } from "@/features/console";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { formatTime, minuteOfDay } from "@/shared/lib";
import styles from "./admin-security-page.module.css";
import { isWorthALook, useAttackTexts } from "./attacks";

const useTexts = defineTexts("radar", {
  en: { label: "Attempts in the last 24 hours, placed on a 24-hour clock. The list below has every one." },
  ms: { label: "Percubaan dalam 24 jam lepas, disusun pada jam 24 waktu. Senarai di bawah memuatkan semuanya." },
});

const CLOCK = {
  en: ["12am", "6am", "12pm", "6pm"],
  ms: ["12 mlm", "6 pg", "12 tgh", "6 ptg"],
};
const SHIELD = 74;

const placeAt = (hour: number, far: number) => {
  const angle = ((hour / 24) * 360 - 90) * (Math.PI / 180);
  return { x: far * Math.cos(angle), y: far * Math.sin(angle) };
};

/** Mira behind a shield, with every attempt that was stopped at the hour it happened. */
export const Radar = ({ attacks }: { attacks: Attack[] }) => {
  const t = useTexts();
  const what = useAttackTexts();
  const language = useLanguage();
  return (
    <Chart>
      <svg viewBox="-190 -172 380 344" role="group" aria-label={t("label")}>
        <circle className={styles.shield} r={SHIELD} />
        <circle className={styles.edge} r="142" />
        <path className={styles.sweep} d="M0 -76V-140" />
        <ChartLogo size={74} />
        {CLOCK[language].map((name, quarter) => {
          const { x, y } = placeAt(quarter * 6, 160);
          return (
            <text key={name} x={x} y={y + 5} textAnchor="middle">
              {name}
            </text>
          );
        })}
        {attacks.map((attack, index) => {
          const hour = minuteOfDay(Date.parse(attack.at)) / 60;
          const place = placeAt(hour, 90 + ((index * 37) % 42));
          const stopped = placeAt(hour, SHIELD + 2);
          const isBig = isWorthALook(attack);
          return (
            <g
              key={attack.id}
              className={styles.attempt}
              style={{ animationDelay: `${Math.min(index, 12) * 90 + 200}ms` }}
              color={isBig ? "var(--chart-guest)" : "var(--chart-user)"}
            >
              <path d={`M${place.x} ${place.y}L${stopped.x} ${stopped.y}`} />
              <circle className={styles.light} cx={place.x} cy={place.y} r={isBig ? 8 : 6} />
              <circle
                className={styles.reach}
                cx={place.x}
                cy={place.y}
                r="15"
                role="img"
                aria-label={`${what(attack.kind)}, ${formatTime(attack.at, language)}`}
                {...tip(what(attack.kind), formatTime(attack.at, language), what("times", { count: attack.hits }))}
              />
            </g>
          );
        })}
      </svg>
    </Chart>
  );
};
