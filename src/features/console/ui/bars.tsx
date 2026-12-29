import styles from "./bars.module.css";
import { tip } from "./tip";

type Bar = { name: string; value: number; tip?: string };
type Props = {
  bars: Bar[];
  /** Room for the names: a star, a word, or a line. */
  names?: "short" | "word" | "line";
};

/** Lying bars with their number at the end. */
export const Bars = ({ bars, names = "word" }: Props) => {
  const highest = Math.max(1, ...bars.map(({ value }) => value));
  return (
    <ul className={styles.bars} data-names={names}>
      {bars.map((bar) => (
        <li key={bar.name}>
          <span>{bar.name}</span>
          <i style={{ width: `${(bar.value / highest) * 100}%` }} {...(bar.tip ? tip(bar.tip, bar.name) : {})} />
          <b>{bar.value}</b>
        </li>
      ))}
    </ul>
  );
};
