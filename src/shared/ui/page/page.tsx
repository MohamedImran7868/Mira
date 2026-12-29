import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/shared/lib";
import { Hills } from "../hills";
import styles from "./page.module.css";

type Width = "narrow" | "medium" | "full";

/** The main part of a page. */
export const Page = ({ width = "full", children }: { width?: Width; children: ReactNode }) => (
  <main className={cn(styles.page, styles[width])}>{children}</main>
);

/** A band of hills behind the top of a page. It fills the page when isWhole is set. */
export const HillBand = ({ isWhole, children }: { isWhole?: boolean; children: ReactNode }) => {
  const Tag = isWhole ? "main" : "div";
  return (
    <Tag className={cn(styles.band, isWhole && styles.whole)}>
      <Hills />
      <div className={cn(styles.page, styles.full, styles.onHills)}>{children}</div>
    </Tag>
  );
};

type TitleProps = {
  children: ReactNode;
  /** What the browser tab says, when it should differ from the title on the page. */
  tab?: string;
  className?: string;
};
/** The page's title. It takes the focus when the page opens, so screen readers start there. */
export const Title = ({ children, tab, className }: TitleProps) => {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  return (
    <>
      <title>{`${tab ?? (typeof children === "string" ? children : "")} | Mira`.replace(/^ \| /, "")}</title>
      <h1 ref={title} tabIndex={-1} className={className}>
        {children}
      </h1>
    </>
  );
};

export const Section = ({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) => (
  <section className={styles.section}>
    {title && (
      <div className={styles.head}>
        <h2>{title}</h2>
        {actions}
      </div>
    )}
    {children}
  </section>
);

/** Things next to each other that wrap when there's no room. */
export const Line = ({ isSpread, children }: { isSpread?: boolean; children: ReactNode }) => (
  <div className={cn(styles.line, isSpread && styles.spread)}>{children}</div>
);

/** Two parts side by side on a computer. */
export const Columns = ({ children }: { children: ReactNode }) => <div className={styles.columns}>{children}</div>;

type TextProps = { as?: "p" | "span"; look?: "lead" | "muted" | "small"; children: ReactNode };
export const Text = ({ as: Tag = "p", look, children }: TextProps) => (
  <Tag className={look && styles[look]}>{children}</Tag>
);
