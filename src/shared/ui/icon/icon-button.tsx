import type { ComponentProps } from "react";
import { cn } from "@/shared/lib";
import { Icon, type IconName } from "./icon";
import styles from "./icon-button.module.css";

type Props = Omit<ComponentProps<"button">, "children" | "aria-label"> & {
  icon: IconName;
  /** Read out by screen readers and shown on hover. */
  name: string;
  isRound?: boolean;
};

export const IconButton = ({ icon, name, isRound, className, ...rest }: Props) => (
  <button
    type="button"
    className={cn(styles.button, isRound && styles.round, className)}
    aria-label={name}
    title={name}
    {...rest}
  >
    <Icon name={icon} />
  </button>
);
