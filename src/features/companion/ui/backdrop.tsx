import { cn } from "@/shared/lib";
import styles from "./backdrop.module.css";

const CLOUDS = [
  { left: 30, top: 24, width: 150, seconds: 58 },
  { left: 71, top: 7, width: 190, seconds: 66 },
  { left: 90, top: 30, width: 120, seconds: 80 },
  { left: 7, top: 38, width: 74, seconds: 62 },
];

/** Spread out evenly without looking like a grid. */
const STARS = Array.from({ length: 46 }, (_, index) => ({
  left: (index * 61.8 + 4) % 100,
  top: (index * 38.2 + (index % 5) * 3) % 62,
  size: 2 + (index % 3),
}));
const FIREFLIES = Array.from({ length: 9 }, (_, index) => ({
  left: 4 + index * 11.4,
  bottom: 6 + ((index * 47) % 20),
}));

/** Little trees far away. `up` is how high on the hills they stand. */
const TREES = [
  { left: 3, up: 306, size: 0.5 },
  { left: 6.5, up: 300, size: 0.7 },
  { left: 47, up: 262, size: 0.62 },
  { left: 50, up: 268, size: 0.46 },
  { left: 92, up: 330, size: 0.7 },
  { left: 95.5, up: 326, size: 0.52 },
];

const Tree = () => (
  <svg viewBox="0 0 60 80" aria-hidden="true">
    <path fill="var(--set-bark)" d="M27 46h6v34h-6z" />
    <circle cx="30" cy="28" r="24" fill="var(--set-leaf-2)" />
    <circle cx="22" cy="22" r="13" fill="var(--set-leaf-3)" />
  </svg>
);

/** The sky and the hills behind a sign-in page, from edge to edge. Clouds by day, stars and fireflies by night. */
export const Backdrop = () => (
  <div className={styles.backdrop} aria-hidden="true">
    <div className={styles.light}>
      <i className={styles.sun} />
      <i className={styles.moon} />
    </div>
    <div className={styles.day}>
      {CLOUDS.map(({ left, top, width, seconds }) => (
        <svg
          key={left}
          className={styles.cloud}
          viewBox="0 0 88 38"
          style={{ left: `${left}%`, top: `${top}%`, width, animationDuration: `${seconds}s` }}
        >
          <path d="M14 36a13 13 0 0 1 1-26 19 19 0 0 1 35-3 15 15 0 0 1 24 12 9 9 0 0 1-2 17z" />
        </svg>
      ))}
    </div>
    <div className={styles.night}>
      {STARS.map(({ left, top, size }, index) => (
        <i
          key={index}
          className={styles.star}
          style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${-index * 0.7}s` }}
        />
      ))}
    </div>
    <div className={styles.land}>
      <svg viewBox="0 0 1200 420" preserveAspectRatio="none">
        <path fill="var(--scene-hill-1)" d="M0 130C170 40 330 80 520 120S900 20 1200 90V420H0z" />
        <path fill="var(--scene-hill-2)" d="M0 190C240 110 420 200 640 170S1010 90 1200 160V420H0z" />
      </svg>
      {TREES.map(({ left, up, size }) => (
        <span key={left} className={styles.tree} style={{ left: `${left}%`, bottom: up, scale: size }}>
          <Tree />
        </span>
      ))}
      <svg viewBox="0 0 1200 420" preserveAspectRatio="none">
        <path fill="var(--scene-hill-3)" d="M0 236C200 282 420 262 640 238S1020 206 1200 250V420H0z" />
      </svg>
      <div className={cn(styles.night, styles.fireflies)}>
        {FIREFLIES.map(({ left, bottom }, index) => (
          <i key={left} style={{ left: `${left}%`, bottom: `${bottom}%`, animationDelay: `${-index * 1.7}s` }} />
        ))}
      </div>
    </div>
  </div>
);
