import { useId } from "react";
import styles from "./hills.module.css";

/** The hills behind Mira's pages. */
export const Hills = () => {
  const sky = useId();
  return (
    <svg className={styles.hills} viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor="var(--scene-sky-top)" />
          <stop offset="1" stopColor="var(--scene-sky-low)" />
        </linearGradient>
      </defs>
      <path fill={`url(#${sky})`} d="M0 0h1200v600H0z" />
      <path fill="var(--scene-hill-1)" d="M0 380C180 300 330 330 520 370S900 270 1200 350V600H0z" />
      <path fill="var(--scene-hill-2)" d="M0 450C240 380 420 470 640 430S1010 350 1200 420V600H0z" />
      <path fill="var(--scene-hill-3)" d="M0 510C200 550 420 540 640 510S1020 470 1200 520V600H0z" />
    </svg>
  );
};
