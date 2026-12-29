import { ease } from "@/shared/lib";

type Spring = { value: number; target: number; speed: number; pull: number; drag: number };
const spring = (value: number, pull: number, damping: number): Spring => ({
  value,
  target: value,
  speed: 0,
  pull,
  drag: 2 * damping * Math.sqrt(pull),
});

/** One set of springs drives every part of Pip, so any move can flow into any other. */
export const createSprings = () => ({
  rightHandX: spring(60, 110, 0.72),
  rightHandY: spring(56, 110, 0.72),
  leftHandX: spring(8, 110, 0.72),
  leftHandY: spring(56, 110, 0.72),
  tilt: spring(0, 70, 0.62),
  stretch: spring(1, 190, 0.5),
  face: spring(0, 60, 0.95),
  eyeX: spring(0, 150, 0.9),
  eyeY: spring(0, 150, 0.9),
  lid: spring(0, 420, 1),
  smile: spring(0, 90, 0.9),
  leaf: spring(0, 85, 0.22),
  sleep: spring(0, 14, 1),
  bubble: spring(0, 200, 0.8),
});
export type Springs = ReturnType<typeof createSprings>;

export const moveSprings = (springs: Springs, seconds: number): void => {
  for (const each of Object.values(springs)) {
    each.speed += (each.pull * (each.target - each.value) - each.drag * each.speed) * seconds;
    each.value += each.speed * seconds;
  }
};

export const stepTowards = (value: number, target: number, amount: number): number =>
  value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);

/** The book goes from behind the back, out to the side, then round to the front. */
export const bookPlace = (out: number): [number, number] => {
  const a = ease(out);
  const b = 1 - a;
  return [b * b * 36 + 2 * b * a * 88 + a * a * 34, b * b * 50 + 2 * b * a * 44 + a * a * 59];
};
