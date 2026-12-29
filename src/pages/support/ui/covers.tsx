import type { ReactNode } from "react";
import type { Read } from "@contract/api.ts";

const WHITE = "var(--set-trim)";
const LIGHT = "var(--set-lit)";
const BARK = "var(--set-soil)";
const SOUND = [14, 30, 52, 34, 62, 44, 24, 40, 18];

const DRAWINGS = {
  air: (
    <g fill="none" stroke={WHITE} strokeWidth="5">
      <circle cx="150" cy="62" r="20" />
      <circle cx="150" cy="62" r="34" opacity=".65" />
      <circle cx="150" cy="62" r="49" opacity=".35" />
    </g>
  ),
  moon: (
    <>
      <path fill={LIGHT} d="M166 88a34 34 0 1 1-6-62 28 28 0 0 0 6 62z" />
      <g fill={WHITE}>
        <circle cx="206" cy="34" r="3" />
        <circle cx="228" cy="62" r="2" />
        <circle cx="84" cy="44" r="2.5" />
        <circle cx="62" cy="74" r="1.8" />
      </g>
    </>
  ),
  talk: (
    <>
      <path
        fill={WHITE}
        d="M92 26h62a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12h-36l-16 14v-14h-10a12 12 0 0 1-12-12V38a12 12 0 0 1 12-12z"
      />
      <path
        fill={LIGHT}
        d="M160 50h48a11 11 0 0 1 11 11v18a11 11 0 0 1-11 11h-6v13l-15-13h-27a11 11 0 0 1-11-11V61a11 11 0 0 1 11-11z"
      />
    </>
  ),
  sign: (
    <>
      <path fill={BARK} d="M146 24h8v92h-8z" />
      <path fill={WHITE} d="M112 32h68l14 12-14 12h-68z" />
      <path fill={LIGHT} d="M188 64h-62l-14 12 14 12h62z" />
    </>
  ),
  trees: (
    <>
      <path fill={BARK} d="M116 72h7v44h-7zM182 80h7v36h-7z" />
      <circle fill="var(--set-leaf-2)" cx="119" cy="56" r="29" />
      <circle fill="var(--set-leaf-3)" cx="186" cy="66" r="23" />
    </>
  ),
  sound: (
    <g>
      {SOUND.map((height, index) => (
        <rect
          key={index}
          x={90 + index * 14}
          y={64 - height / 2}
          width="7"
          height={height}
          rx="3.5"
          fill={index % 3 === 1 ? LIGHT : WHITE}
        />
      ))}
    </g>
  ),
} satisfies Record<string, ReactNode>;

const drawingFor = ({ kind, topics }: Read): keyof typeof DRAWINGS => {
  if (kind === "audio") return "sound";
  if (kind === "exercise") return "air";
  if (kind === "helpline") return "talk";
  if (topics[0] === "sleep") return "moon";
  if (topics[0] === "family") return "talk";
  return topics[0] === "friend" ? "trees" : "sign";
};

/** A small hill scene that fits what the entry is about. */
export const Cover = ({ read }: { read: Read }) => (
  <svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path fill="var(--scene-sky-top)" d="M0 0h300v130H0z" />
    <path fill="var(--scene-sky-low)" d="M0 40Q150 10 300 48V130H0z" opacity=".7" />
    <path fill="var(--scene-hill-1)" d="M0 96Q90 66 170 92T300 84V130H0z" />
    {DRAWINGS[drawingFor(read)]}
    <path fill="var(--scene-hill-2)" d="M0 116Q100 98 190 112T300 108V130H0z" />
  </svg>
);
