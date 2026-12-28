import type { ReactNode } from "react";
import { cn } from "@/shared/lib";
import { Title } from "@/shared/ui";
import styles from "./console.module.css";
import { TipArea } from "./tip";

type Props = { title: string; about?: ReactNode; actions?: ReactNode; children: ReactNode };

/** The upper part of every admin page: its name, what can be done, and the pictures of how it's going. */
export const Console = ({ title, about, actions, children }: Props) => (
  <div className={styles.console} data-console>
    <div className={styles.inside}>
      <header className={styles.head}>
        <div>
          <Title>{title}</Title>
          {about && <div className={styles.about}>{about}</div>}
        </div>
        <div className={styles.actions}>{actions}</div>
      </header>
      <TipArea>{children}</TipArea>
    </div>
  </div>
);

/** Two parts side by side on a computer. */
export const Halves = ({ isTop, children }: { isTop?: boolean; children: ReactNode }) => (
  <div className={cn(styles.halves, isTop && styles.top)}>{children}</div>
);

export const Part = ({ title, aside, children }: { title?: ReactNode; aside?: ReactNode; children: ReactNode }) => (
  <section className={styles.part}>
    {title && (
      <div className={styles.partHead}>
        <h2>{title}</h2>
        {aside}
      </div>
    )}
    {children}
  </section>
);

export const Note = ({ children }: { children: ReactNode }) => <p className={styles.note}>{children}</p>;

/** A drawing that keeps its shape. */
export const Chart = ({ children }: { children: ReactNode }) => <div className={styles.chart}>{children}</div>;

/** A small light that beats while things work. */
export const Working = ({ isWorking = true, children }: { isWorking?: boolean; children: ReactNode }) => (
  <span className={cn(styles.working, !isWorking && styles.trouble)}>
    <i />
    {children}
  </span>
);
