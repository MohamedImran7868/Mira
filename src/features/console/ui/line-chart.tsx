import { type KeyboardEvent, type PointerEvent, useId, useState } from "react";
import { defineTexts } from "@/shared/i18n";
import { clamp, cn } from "@/shared/lib";
import { Table } from "@/shared/ui";
import { areaPath, linePath, roundUp, splitAtGaps } from "../lib/chart-paths";
import { useWidth } from "../lib/use-width";
import styles from "./line-chart.module.css";
import { useShowTip } from "./tip";

const useTexts = defineTexts("line-chart", {
  en: { keys: "{{label}} Use the arrow keys to read each one.", table: "Show as a table", none: "None" },
  ms: {
    keys: "{{label}} Gunakan kekunci anak panah untuk membaca setiap satu.",
    table: "Tunjuk sebagai jadual",
    none: "Tiada",
  },
});

type Line = { name: string; colour: string; values: (number | null)[] };
type Props = {
  label: string;
  /** The name of each point along the bottom, oldest first. */
  points: string[];
  pointsName: string;
  lines: Line[];
  /** The lowest and highest value of the chart. The highest is found when left out. */
  from?: number;
  to?: number;
  show?: (value: number) => string;
  /** Which points get their name below the chart. */
  named: number[];
  height?: number;
};

const SPACE = { left: 40, right: 12, top: 12, bottom: 28 };

/** Lines over time with one scale. Point, or use the arrow keys, to read a value. */
export const LineChart = ({
  label,
  points,
  pointsName,
  lines,
  from = 0,
  to: fixedTo,
  show = String,
  named,
  height = 250,
}: Props) => {
  const t = useTexts();
  const id = useId();
  const showTip = useShowTip();
  const [box, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const last = points.length - 1;
  const to = fixedTo ?? roundUp(Math.max(0, ...lines.flatMap(({ values }) => values.map((value) => value ?? 0))));
  const right = Math.max(SPACE.left + 1, width - SPACE.right);
  const floor = height - SPACE.bottom;
  const xOf = (index: number) => SPACE.left + (right - SPACE.left) * (last ? index / last : 1);
  const yOf = (value: number) => SPACE.top + (floor - SPACE.top) * (1 - (value - from) / (to - from));
  const heading = (value: number | null) => (value === null ? t("none") : show(value));

  const goTo = (index: number) => {
    const place = clamp(index, 0, last);
    setAt(place);
    const frame = box.current?.getBoundingClientRect();
    if (!frame) return;
    const highest = Math.max(from, ...lines.map(({ values }) => values[place] ?? from));
    showTip({
      x: frame.left + xOf(place),
      y: frame.top + yOf(highest),
      title: points[place],
      lines: lines.map(({ name, values }) => `${name}: ${heading(values[place])}`),
    });
  };
  const leave = () => {
    setAt(null);
    showTip(null);
  };
  const onPointer = (event: PointerEvent<HTMLDivElement>) => {
    const inside = event.clientX - event.currentTarget.getBoundingClientRect().left - SPACE.left;
    goTo(Math.round((inside / (right - SPACE.left)) * last));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    goTo((at ?? last) + step);
  };

  return (
    <div>
      <div
        ref={box}
        className={styles.chart}
        style={{ height }}
        role="img"
        aria-label={t("keys", { label })}
        tabIndex={0}
        onPointerMove={onPointer}
        onPointerLeave={leave}
        onFocus={(event) => event.target.matches(":focus-visible") && goTo(last)}
        onBlur={leave}
        onKeyDown={onKeyDown}
      >
        {width > 0 && (
          <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
            {[from, (from + to) / 2, to].map((value) => (
              <g key={value}>
                <path className={styles.grid} d={`M${SPACE.left} ${yOf(value)}H${right}`} />
                <text x={SPACE.left - 8} y={yOf(value) + 5} textAnchor="end">
                  {show(value)}
                </text>
              </g>
            ))}
            {named.map((index) => (
              <text
                key={index}
                x={xOf(index)}
                y={height - 6}
                textAnchor={index === 0 ? "start" : index === last ? "end" : "middle"}
              >
                {points[index]}
              </text>
            ))}
            {lines.map(({ name, colour, values }, order) => {
              const places = values.map((value, index) => (value === null ? null : { x: xOf(index), y: yOf(value) }));
              const end = places[last];
              return (
                <g key={name} style={{ "--line": colour }}>
                  <linearGradient id={`${id}-${order}`} x2="0" y2="1">
                    <stop className={styles.shadeTop} />
                    <stop className={styles.shadeEnd} offset="1" />
                  </linearGradient>
                  {splitAtGaps(places).map((part) => (
                    <g key={part[0].x}>
                      <path className={styles.shade} fill={`url(#${id}-${order})`} d={areaPath(part, floor)} />
                      {/* The key draws the line again when the period changes. */}
                      <path key={points.length} className={styles.line} pathLength={1} d={linePath(part)} />
                      {part.length === 1 && <circle className={styles.dot} cx={part[0].x} cy={part[0].y} r="4" />}
                    </g>
                  ))}
                  {end && <circle className={cn(styles.dot, styles.end)} cx={end.x} cy={end.y} r="5" />}
                </g>
              );
            })}
            {at !== null && at <= last && (
              <g>
                <path className={styles.cross} d={`M${xOf(at)} ${SPACE.top}V${floor}`} />
                {lines.map(({ name, colour, values }) => {
                  const value = values[at];
                  return (
                    value !== null &&
                    value !== undefined && (
                      <circle
                        key={name}
                        className={styles.dot}
                        style={{ "--line": colour }}
                        cx={xOf(at)}
                        cy={yOf(value)}
                        r="6"
                      />
                    )
                  );
                })}
              </g>
            )}
          </svg>
        )}
      </div>
      <details className={styles.table}>
        <summary>{t("table")}</summary>
        <div tabIndex={0} role="group" aria-label={label}>
          <Table
            label={label}
            items={points.map((_, index) => last - index)}
            keyOf={(index) => index}
            columns={[
              { title: pointsName, show: (index) => points[index] },
              ...lines.map(({ name, values }) => ({
                title: name,
                show: (index: number) => heading(values[index]),
              })),
            ]}
          />
        </div>
      </details>
    </div>
  );
};
