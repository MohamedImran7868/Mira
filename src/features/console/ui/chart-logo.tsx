import { LogoShape } from "@/shared/ui";
import styles from "./chart-logo.module.css";

type Props = {
  /** How wide it is, in the units of the drawing around it. */
  size: number;
  /** Lets sparks run along the folds of the brain. */
  isThinking?: boolean;
};

/** Mira's logo in the middle of a round chart. */
export const ChartLogo = ({ size, isThinking }: Props) => {
  const scale = size / 64;
  return (
    <g transform={`translate(${-32 * scale} ${-32.7 * scale}) scale(${scale})`} aria-hidden="true">
      <LogoShape />
      {isThinking && (
        <g className={styles.sparks}>
          <LogoShape />
        </g>
      )}
    </g>
  );
};
