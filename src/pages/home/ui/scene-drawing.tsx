import type { Ref } from "react";
import styles from "./home-page.module.css";

/** The parts that never move. The scene fills in the rest. */
export const SceneDrawing = ({ ref }: { ref: Ref<SVGSVGElement> }) => (
  <svg
    ref={ref}
    className={styles.scene}
    viewBox="0 0 1200 600"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="home-sky" x2="0" y2="1">
        <stop stopColor="var(--scene-sky-top)" />
        <stop offset="1" stopColor="var(--scene-sky-low)" />
      </linearGradient>
      <radialGradient id="home-glow">
        <stop stopColor="#FFE2A0" stopOpacity=".55" />
        <stop offset="1" stopColor="#FFE2A0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="home-dusk" x2="0" y2="1">
        <stop offset=".08" stopColor="#F3A683" stopOpacity="0" />
        <stop offset=".42" stopColor="#F3A683" stopOpacity=".55" />
        <stop offset=".68" stopColor="#FFD49A" />
      </linearGradient>
    </defs>
    <path fill="url(#home-sky)" d="M0 0h1200v600H0z" />
    <path data-part="dusk" fill="url(#home-dusk)" d="M0 0h1200v600H0z" opacity="0" />
    <g data-part="stars" fill="#FBE9CB" />
    <g data-part="sun">
      <circle r="70" fill="#fff" opacity=".25" />
      <circle r="44" fill="var(--sun)" />
    </g>
    <path data-part="moon" fill="#FBE9CB" d="M10-45A46 46 0 1 0 45 14 38 38 0 1 1 10-45z" />
    <g data-part="clouds" fill="#fff" />
    <path fill="var(--scene-hill-1)" d="M0 380C180 300 330 330 520 370S900 270 1200 350V600H0z" />
    <path fill="var(--scene-hill-2)" d="M0 450C240 380 420 470 640 430S1010 350 1200 420V600H0z" />
    <g data-part="wind" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    <path fill="var(--scene-hill-3)" d="M0 480C200 520 420 510 640 480S1020 440 1200 490V600H0z" />
    <g data-part="grove" />
    <g data-part="leaves" />
    <path fill="var(--scene-hill-4)" d="M0 560C260 520 560 580 820 550S1100 530 1200 548V600H0z" />
    <g data-part="grass" fill="none" stroke="var(--scene-hill-4)" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
