import { clamp, ease } from "@/shared/lib";
import type { Springs } from "./springs";

/** Everything about Pip that isn't a spring. */
export type Body = {
  x: number;
  from: number;
  to: number;
  /** How far along a walk is, from 0 to 1. */
  walked: number;
  walkTime: number;
  stride: number;
  /** The book: out from behind the back, then open, then a page turning. */
  wantsBook: boolean;
  bookOut: number;
  bookOpen: number;
  page: number;
  inAir: boolean;
  height: number;
  rise: number;
};
export type MoveName = "wave" | "breathe" | "hop" | "read" | "sleep" | "look" | "walk" | "happy" | "dance";
type Scene = {
  springs: Springs;
  body: Body;
  say: (words: "" | "breatheIn" | "breatheOut") => void;
  /** A breath led from outside, from 0 to 1. */
  breath: (() => number) | null;
};
/** Sets where the springs should go at this moment of the move, and says if the move is over. */
type Move = (seconds: number, scene: Scene) => boolean;

const jump = (body: Body, speed: number): void => {
  body.inAir = true;
  body.rise = speed;
};

const wave: Move = (t, { springs: s }) => {
  s.tilt.target = -5;
  s.smile.target = 1;
  if (t < 0.16) s.stretch.target = 0.93;
  const swing = Math.sin((t - 0.3) * 13);
  s.rightHandX.target = t < 0.3 ? 62 : 62 + swing * 6;
  s.rightHandY.target = t < 0.3 ? 30 : 25 - Math.abs(swing) * 1.5;
  s.face.target = 2;
  s.leaf.speed += swing * 0.9;
  return t > 2.4;
};

const breathe: Move = (t, { springs: s, say, breath }) => {
  const phase = t % 8;
  const full = breath ? breath() : phase < 4 ? ease(phase / 4) : 1 - ease((phase - 4) / 4);
  if (!breath) say(phase < 4 ? "breatheIn" : "breatheOut");
  s.stretch.target = 1 + full * 0.17;
  s.lid.target = 0.9;
  s.eyeX.target = s.eyeY.target = 0;
  s.rightHandX.target = 60 + full * 5;
  s.leftHandX.target = 8 - full * 5;
  s.rightHandY.target = s.leftHandY.target = 56 - full * 9;
  return !breath && t > 15.8;
};

const hop: Move = (t, { springs: s, body }) => {
  s.smile.target = 1;
  for (const start of [0, 0.95]) {
    if (t >= start && t < start + 0.2) {
      s.stretch.target = 0.8;
      s.rightHandY.target = s.leftHandY.target = 60;
    } else if (t >= start + 0.2 && t < start + 0.24 && !body.inAir) {
      jump(body, 150);
      s.stretch.speed = 4;
    }
  }
  if (body.inAir) {
    s.rightHandY.target = s.leftHandY.target = 36;
    s.rightHandX.target = 65;
    s.leftHandX.target = 3;
  }
  return t > 1.9;
};

const read: Move = (t, { springs: s, body }) => {
  body.wantsBook = t < 14;
  const open = body.bookOpen;
  s.lid.target = 0.22 * open;
  if (body.bookOut > 0.95) {
    const alongLine = (t * 0.8) % 1;
    s.eyeX.target = (-2.4 + alongLine * 4.8) * open;
    s.eyeY.target = 3 * open;
    s.tilt.target = Math.sin(t * 0.7) * 1.5;
    const turn = (t - 3.4) % 3.3;
    if (t > 3.4 && t < 12.5 && turn < 0.7) {
      body.page = ease(turn / 0.7);
      s.rightHandY.target = 54 - Math.sin(body.page * Math.PI) * 5;
      s.rightHandX.target = 49 - body.page * 8;
    } else body.page = -1;
  }
  return t > 14 && !body.bookOut;
};

const sleep: Move = (t, { springs: s }) => {
  const deep = ease(t / 1.8);
  s.lid.target = t < 13.4 ? deep : 0;
  s.tilt.target = 6 * deep;
  s.stretch.target = 1 - 0.05 * deep + Math.sin(t * 1.5) * 0.022 * deep;
  s.rightHandY.target = s.leftHandY.target = 56 + 4 * deep;
  s.rightHandX.target = 57;
  s.leftHandX.target = 11;
  s.eyeY.target = 1.5;
  s.sleep.target = t > 2.4 && t < 13 ? 1 : 0;
  if (t > 13.4) {
    s.tilt.target = 0;
    s.stretch.target = 1.09;
    s.rightHandY.target = s.leftHandY.target = 30;
    s.rightHandX.target = 64;
    s.leftHandX.target = 4;
  }
  return t > 14.6;
};

const look: Move = (t, { springs: s }) => {
  const side = t < 1.3 ? -1 : t < 2.8 ? 1 : 0;
  s.face.target = 4 * side;
  s.eyeX.target = 2 * side;
  s.tilt.target = 2.5 * side;
  return t > 3.6;
};

const walk: Move = (_t, { springs: s, body }) => {
  const direction = Math.sign(body.to - body.from);
  const pace = Math.sin(body.walked * Math.PI);
  s.face.target = 5 * direction * clamp(pace * 2);
  s.eyeX.target = 1.6 * direction;
  s.tilt.target = 3.5 * direction * pace + Math.sin(body.stride) * 2.6 * pace;
  s.rightHandX.target = 60 + Math.cos(body.stride) * 4 * pace;
  s.leftHandX.target = 8 + Math.cos(body.stride) * 4 * pace;
  s.rightHandY.target = 55 - Math.max(0, Math.cos(body.stride)) * 4 * pace;
  s.leftHandY.target = 55 - Math.max(0, -Math.cos(body.stride)) * 4 * pace;
  return body.walked >= 1;
};

/** Someone strokes Pip's leaves. */
const happy: Move = (t, { springs: s }) => {
  s.lid.target = 1;
  s.smile.target = 0.35;
  s.tilt.target = Math.sin(t * 4.2) * 4;
  s.stretch.target = 0.97 + Math.sin(t * 8.4) * 0.015;
  s.rightHandX.target = 50;
  s.leftHandX.target = 18;
  s.rightHandY.target = s.leftHandY.target = 51;
  return t > 2.6;
};

const dance: Move = (t, { springs: s }) => {
  const beat = Math.sin(t * 6.6);
  const amount = clamp(t * 3) * clamp((3.4 - t) * 3);
  s.smile.target = 1;
  s.tilt.target = beat * 9 * amount;
  s.face.target = beat * 2.5 * amount;
  s.stretch.target = 1 + Math.abs(beat) * 0.06 * amount;
  s.rightHandX.target = 62;
  s.leftHandX.target = 6;
  s.rightHandY.target = 46 - beat * 17 * amount;
  s.leftHandY.target = 46 + beat * 17 * amount;
  return t > 3.4;
};

export const MOVES: Record<MoveName, Move> = { wave, breathe, hop, read, sleep, look, walk, happy, dance };
