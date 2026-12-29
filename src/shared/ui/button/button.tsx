import type { ComponentProps } from "react";
import { Link, type LinkProps } from "react-router";
import { cn } from "@/shared/lib";
import { Leaves } from "../loading/leaves";
import styles from "./button.module.css";

type Variant = "main" | "quiet" | "plain" | "danger";
type Look = { variant?: Variant; isWide?: boolean };

const classFor = ({ variant = "main", isWide }: Look, className?: string) =>
  cn(styles.button, styles[variant], isWide && styles.wide, className);

type ButtonProps = Look & {
  /** Waiting for an answer. It keeps its size and its name. */ isBusy?: boolean;
} & ComponentProps<"button">;

export const Button = ({
  variant,
  isWide,
  isBusy,
  className,
  type = "button",
  disabled,
  children,
  ...rest
}: ButtonProps) => (
  <button
    type={type}
    className={cn(classFor({ variant, isWide }, className), isBusy && styles.busy)}
    disabled={disabled || isBusy}
    aria-busy={isBusy || undefined}
    {...rest}
  >
    {isBusy ? <span className={styles.name}>{children}</span> : children}
    {isBusy && (
      <span className={styles.leaves}>
        <Leaves />
      </span>
    )}
  </button>
);

export const ButtonLink = ({ variant, isWide, className, ...rest }: Look & LinkProps) => (
  <Link className={classFor({ variant, isWide }, className)} {...rest} />
);

/** For calls, WhatsApp and other addresses outside the site. */
export const ButtonAnchor = ({ variant, isWide, className, ...rest }: Look & ComponentProps<"a">) => (
  <a className={classFor({ variant, isWide }, className)} {...rest} />
);
