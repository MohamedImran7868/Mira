import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib";
import styles from "./writing-box.module.css";

type Props = ComponentProps<"form"> & {
  /** Sits on the top edge of the box, where Pip walks. */
  onTop?: ReactNode;
};

/** The one writing box on the hills, for first messages and feedback. */
export const WritingBox = ({ onTop, className, children, ...rest }: Props) => (
  <form className={cn(styles.box, onTop ? styles.withTop : null, className)} noValidate {...rest}>
    {onTop && <div className={styles.top}>{onTop}</div>}
    {children}
  </form>
);

export const WritingArea = (props: ComponentProps<"textarea">) => (
  <textarea rows={3} {...props} className={styles.area} />
);
