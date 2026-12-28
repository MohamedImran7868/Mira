import type { ReactNode } from "react";
import { cn } from "@/shared/lib";
import styles from "./tag.module.css";

export type TagTone = "main" | "soft" | "plain" | "warning";
export const Tag = ({ tone = "main", children }: { tone?: TagTone; children: ReactNode }) => (
  <span className={cn(styles.tag, styles[tone])}>{children}</span>
);
export const tagClass = (tone: TagTone): string => cn(styles.tag, styles[tone]);
