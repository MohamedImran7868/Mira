import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib";
import styles from "./chip.module.css";

/** A small thing to tap. Give it isOn when it switches something. */
export const Chip = ({ isOn, className, ...rest }: { isOn?: boolean } & ComponentProps<"button">) => (
  <button
    type="button"
    className={cn(styles.chip, isOn === false && styles.off, className)}
    aria-pressed={isOn}
    {...rest}
  />
);

export const ChipGroup = ({ label, children }: { label: string; children: ReactNode }) => (
  <div role="group" aria-label={label} className={styles.group}>
    {children}
  </div>
);

type ChoiceProps<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  onChoose: (value: T) => void;
};
/** One of a few. */
export const ChipChoice = <T extends string>({ label, value, options, onChoose }: ChoiceProps<T>) => (
  <ChipGroup label={label}>
    {options.map((option) => (
      <Chip key={option.value} isOn={option.value === value} onClick={() => onChoose(option.value)}>
        {option.label}
      </Chip>
    ))}
  </ChipGroup>
);
