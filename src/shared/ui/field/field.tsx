import { type ComponentProps, type ReactNode, useId } from "react";
import type { ErrorCode } from "@contract/error-codes.ts";
import { useErrorText } from "@/shared/errors";
import { cn } from "@/shared/lib";
import styles from "./field.module.css";

type FrameProps = { label: ReactNode; hint?: ReactNode; error?: ErrorCode };
type BoxProps = { id: string; className: string; "aria-describedby"?: string; "aria-invalid"?: true };

/** A name, a box and what is wrong with it. For boxes that aren't an ordinary input. */
export const FieldFrame = ({ label, hint, error, box }: FrameProps & { box: (props: BoxProps) => ReactNode }) => {
  const id = useId();
  const errorText = useErrorText();
  const about = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={styles.field}>
      <div className={styles.name}>
        <label htmlFor={id}>{label}</label>
        {hint && <small id={`${id}-hint`}>{hint}</small>}
      </div>
      {box({ id, className: styles.box, "aria-describedby": about, "aria-invalid": error ? true : undefined })}
      {error && (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {errorText(error)}
        </p>
      )}
    </div>
  );
};

export const TextField = ({ label, hint, error, className, ...rest }: FrameProps & ComponentProps<"input">) => (
  <FieldFrame
    label={label}
    hint={hint}
    error={error}
    box={(box) => <input type="text" {...rest} {...box} className={cn(box.className, className)} />}
  />
);

export const TextArea = ({ label, hint, error, className, ...rest }: FrameProps & ComponentProps<"textarea">) => (
  <FieldFrame
    label={label}
    hint={hint}
    error={error}
    box={(box) => <textarea rows={3} {...rest} {...box} className={cn(box.className, className)} />}
  />
);

type Options<T extends string> = readonly { value: T; label: string }[];
type SelectProps<T extends string> = Omit<ComponentProps<"select">, "value" | "defaultValue" | "onChange"> & {
  options: Options<T>;
  value?: T;
  defaultValue?: T;
  onChoose?: (value: T) => void;
};

export const Select = <T extends string>({ options, onChoose, className, ...rest }: SelectProps<T>) => (
  <select
    className={cn(styles.box, styles.select, className)}
    onChange={(event) => onChoose?.(event.target.value as T)}
    {...rest}
  >
    {options.map(({ value, label }) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </select>
);

export const SelectField = <T extends string>({ label, hint, error, ...rest }: FrameProps & SelectProps<T>) => (
  <FieldFrame label={label} hint={hint} error={error} box={(box) => <Select {...rest} {...box} />} />
);

export const Checkbox = ({
  label,
  error,
  ...rest
}: { label: ReactNode; error?: ErrorCode } & ComponentProps<"input">) => {
  const errorText = useErrorText();
  const id = useId();
  return (
    <div>
      <label className={styles.check}>
        <input type="checkbox" aria-describedby={error && id} aria-invalid={error ? true : undefined} {...rest} />
        <span>{label}</span>
      </label>
      {error && (
        <p id={id} className={styles.error} role="alert">
          {errorText(error)}
        </p>
      )}
    </div>
  );
};

/** Two boxes side by side, one above the other on a phone. */
export const FieldPair = ({ children }: { children: ReactNode }) => <div className={styles.pair}>{children}</div>;
export const Fields = ({ children }: { children: ReactNode }) => <div className={styles.fields}>{children}</div>;
