import { useEffect, useState } from "react";
import { createStore } from "@/shared/lib";
import styles from "./toast.module.css";

const latest = createStore<{ text: string } | null>(null);

/** A short line at the bottom that goes away by itself. */
export const toast = (text: string): void => latest.set({ text });

export const Toaster = () => {
  const current = latest.use();
  const [hidden, setHidden] = useState<object | null>(null);
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setHidden(current), 3_500);
    return () => clearTimeout(timer);
  }, [current]);
  return (
    <div className={styles.place} role="status">
      {current && current !== hidden && <span className={styles.toast}>{current.text}</span>}
    </div>
  );
};
