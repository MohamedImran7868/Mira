import type { ComponentProps } from "react";
import { Link, type LinkProps } from "react-router";
import { cn } from "@/shared/lib";
import styles from "./button.module.css";

type Variant = "main" | "quiet" | "plain" | "danger";
type Look = { variant?: Variant; isWide?: boolean };

const classFor = ({ variant = "main", isWide }: Look, className?: string) =>
  cn(styles.button, styles[variant], isWide && styles.wide, className);

export const Button = ({ variant, isWide, className, type = "button", ...rest }: Look & ComponentProps<"button">) => (
  <button type={type} className={classFor({ variant, isWide }, className)} {...rest} />
);

export const ButtonLink = ({ variant, isWide, className, ...rest }: Look & LinkProps) => (
  <Link className={classFor({ variant, isWide }, className)} {...rest} />
);

/** For calls, WhatsApp and other addresses outside the site. */
export const ButtonAnchor = ({ variant, isWide, className, ...rest }: Look & ComponentProps<"a">) => (
  <a className={classFor({ variant, isWide }, className)} {...rest} />
);
