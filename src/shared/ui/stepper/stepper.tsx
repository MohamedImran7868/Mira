import { useCommonTexts } from "@/shared/i18n";
import { clamp } from "@/shared/lib";
import styles from "./stepper.module.css";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
};

/** A number with minus and plus. Steps land on round numbers. */
export const Stepper = ({ label, value, min, max, step = 5, onChange }: Props) => {
  const t = useCommonTexts();
  const move = (direction: 1 | -1) =>
    onChange(clamp((direction > 0 ? Math.floor(value / step) + 1 : Math.ceil(value / step) - 1) * step, min, max));
  return (
    <span className={styles.stepper}>
      <button type="button" aria-label={`${label}: ${t("fewer")}`} disabled={value <= min} onClick={() => move(-1)}>
        &minus;
      </button>
      <input
        type="number"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const typed = event.target.valueAsNumber;
          if (Number.isInteger(typed)) onChange(clamp(typed, min, max));
        }}
      />
      <button type="button" aria-label={`${label}: ${t("more")}`} disabled={value >= max} onClick={() => move(1)}>
        +
      </button>
    </span>
  );
};
