import type { ReactNode } from "react";
import { cn } from "@/shared/lib";
import styles from "./group.module.css";

type GroupProps = { title: string; help: string; isStacked?: boolean; children: ReactNode };

/** A titled panel of rows. Stacked puts the title above, for panels that sit side by side. */
export const Group = ({ title, help, isStacked, children }: GroupProps) => (
  <section className={cn(styles.group, isStacked && styles.stacked)}>
    <div className={styles.about}>
      <h2>{title}</h2>
      <p>{help}</p>
    </div>
    <div className={styles.rows}>{children}</div>
  </section>
);

/** Panels side by side on a computer. */
export const Groups = ({ children }: { children: ReactNode }) => <div className={styles.columns}>{children}</div>;

type RowProps = { title: string; note?: ReactNode; children?: ReactNode };
const Words = ({ title, note }: RowProps) => (
  <span className={styles.words}>
    <b>{title}</b>
    {note && <small>{note}</small>}
  </span>
);

/** One setting with its control on the right. Tapping the words works too. */
export const Row = ({ title, note, children }: RowProps) => (
  <label className={cn(styles.row, styles.tappable)}>
    <Words title={title} note={note} />
    {children}
  </label>
);

/** A row that holds buttons or plain text instead of one control. */
export const PlainRow = ({ title, note, children }: RowProps) => (
  <div className={styles.row}>
    <Words title={title} note={note} />
    {children}
  </div>
);
export const FreeRow = ({ children }: { children: ReactNode }) => (
  <div className={cn(styles.row, styles.free)}>{children}</div>
);
export const rowControl = styles.control;
/** Rows outside a group, for example in a dialog. */
export const Rows = ({ children }: { children: ReactNode }) => <div className={styles.rows}>{children}</div>;
