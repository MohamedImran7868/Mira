import { useWeekName } from "../lib/week-name";
import { tip } from "./tip";
import styles from "./week-columns.module.css";

/** Names both ends of a chart that shows weeks. */
export const WeekAxis = ({ weeks }: { weeks: number }) => {
  const nameOf = useWeekName();
  return (
    <div className={styles.axis}>
      <span>{nameOf(weeks - 1)}</span>
      <span>{nameOf(0)}</span>
    </div>
  );
};

type Props = {
  label: string;
  /** One for each week, oldest first. */
  values: (number | null)[];
  /** What the tallest column could reach. The highest value when left out. */
  max?: number;
  show: (value: number) => string;
  tell: (value: number) => string;
};

export const WeekColumns = ({ label, values, max, show, tell }: Props) => {
  const nameOf = useWeekName();
  const top = max ?? Math.max(1, ...values.map((value) => value ?? 0));
  const last = values.length - 1;
  return (
    <>
      <div className={styles.columns} role="group" aria-label={label}>
        {values.map((value, index) => (
          <i
            key={index}
            className={index === last ? styles.now : undefined}
            style={{ "--part": (value ?? 0) / top, animationDelay: `${index * 45}ms` }}
            role="img"
            aria-label={value === null ? nameOf(last - index) : `${nameOf(last - index)}: ${tell(value)}`}
            {...(value === null ? {} : tip(tell(value), nameOf(last - index)))}
          >
            {index === last && value !== null && <b>{show(value)}</b>}
          </i>
        ))}
      </div>
      <WeekAxis weeks={values.length} />
    </>
  );
};
