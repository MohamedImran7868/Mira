import type { ComponentProps } from "react";
import { cn } from "@/shared/lib";
import styles from "./switch.module.css";

export const Switch = ({ className, ...rest }: ComponentProps<"input">) => (
  <input type="checkbox" role="switch" className={cn(styles.switch, className)} {...rest} />
);
