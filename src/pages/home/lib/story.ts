import { clamp, mix } from "@/shared/lib";
import { pageEdge, type Pose } from "./person";

const { sin, cos, PI, max, abs } = Math;
const ease = (amount: number): number => {
  const t = clamp(amount);
  return t * t * (3 - 2 * t);
};

const STRIDE = 15;
const CYCLE = (2 * STRIDE) / 0.58;
const SPEED = 34;
const OPENED = 5.6;
const PAGE_SECONDS = 7.5;

type Foot = [x: number, y: number, tilt: number];

/** A foot stays on the ground for a little over half of each step, then swings forward. */
const footAt = (phase: number): Foot => {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.58) {
    const tilt = p < 0.08 ? mix(-16, 0, p / 0.08) : p > 0.46 ? mix(0, 24, (p - 0.46) / 0.12) : 0;
    return [mix(STRIDE, -STRIDE, p / 0.58), 0, tilt];
  }
  const along = (p - 0.58) / 0.42;
  return [mix(-STRIDE, STRIDE, ease(along)), -8 * sin(PI * along), mix(24, -16, ease(along))];
};

/** Someone walks in, turns, sits down on the bench, opens a book and reads. Now and then they look up. */
export const createStory = (benchX: number) => {
  const stopX = benchX - 26;
  let startX = -600;

  const walkingPose = (seconds: number): Pose => {
    const x = startX + SPEED * seconds;
    const pace = ease((stopX - x) / 22);
    const cycle = (x - stopX) / CYCLE;
    const near = footAt(cycle + 0.29);
    const far = footAt(cycle + 0.79);
    const swing = cos(cycle * 2 * PI + 0.3) * 10 * pace;
    const hipY = -51.5 + 1.3 * cos(cycle * 4 * PI) * pace;
    const slowed = ([a, b, c]: Foot): Foot => [a * pace, b * pace, c * pace];
    return {
      x, sitting: 0, facing: 1, turning: 1, windSide: -1, hipX: 0, hipY,
      lean: 0.05 * pace + 0.01, breath: 0, head: 2 + 1.5 * sin(cycle * 4 * PI) * pace,
      nearFoot: slowed(near), farFoot: slowed(far),
      nearHand: [swing - 1, hipY - 2 - abs(swing) * 0.12], farHand: [mix(9, 5, pace) + 3, hipY - 13],
      book: [12, hipY - 10], bookTilt: 20, bookOpen: 0, pageTurn: 0, isBlinking: false,
    }; // prettier-ignore
  };

  const benchPose = (seconds: number): Pose => {
    const turn = ease((seconds - 0.5) / 0.8);
    const facing = turn < 0.5 ? 1 : -1;
    const sitting = ease((seconds - 1.7) / 1.7);
    const dip = sin(PI * sitting);
    const open = ease((seconds - 4) / 1.1);
    const reading = seconds - OPENED;
    const isReading = reading > 0;
    const hipX = mix(0, -26, sitting);
    const hipY = mix(-51.5, -33, sitting);
    const page = isReading ? (reading % PAGE_SECONDS) / PAGE_SECONDS : 0;
    const pageTurn = isReading ? clamp((page - 0.8) / 0.13) : 0;
    const looksUp = isReading ? ease(((reading % 26) - 15) / 0.9) * (1 - ease(((reading % 26) - 18.5) / 0.9)) : 0;
    const breath = sin(seconds * 1.5) * 0.55;
    const isTapping = isReading && reading % 11 > 7 && reading % 11 < 9.4;
    const tap = isTapping ? max(0, sin((reading % 11) * 7)) * 13 : 0;
    const book: [number, number] = [
      mix(mix(12, hipX + 16, sitting), hipX + 18, open),
      mix(hipY - 10, -46 + breath * 0.7 + looksUp * 3, open),
    ];
    const edge = pageEdge(mix(0.3, PI - 0.3, pageTurn));
    const reaches = isReading ? ease((page - 0.68) / 0.12) * (1 - ease((page - 0.93) / 0.07)) : 0;
    return {
      x: stopX, sitting, facing, turning: max(0.3, abs(1 - 2 * turn)), windSide: facing < 0 ? 1 : -1, hipX, hipY,
      lean: 0.01 + 0.42 * dip - 0.13 * sitting,
      breath: breath * sitting,
      head: mix(2, 17 + (isReading ? 3 * sin(reading * 0.55) : 0) - 22 * looksUp, open) + 8 * dip,
      nearFoot: [mix(0, 1, sitting), 0, -tap], farFoot: [mix(0, -5, sitting), 0, 0],
      nearHand: [mix(mix(-1, 14, sitting), book[0] + 4, open), mix(mix(hipY - 2, hipY - 3, sitting), book[1] + 1, open)],
      farHand: [book[0] + mix(mix(-3, -8, open), edge[0] + 5, reaches), book[1] + mix(mix(-3, -5, open), edge[1] - 9, reaches)],
      book, bookTilt: mix(12, 0, open), bookOpen: open, pageTurn, isBlinking: seconds % 4.3 < 0.13,
    }; // prettier-ignore
  };

  const walkSeconds = () => (stopX - startX) / SPEED;
  return {
    startFrom(x: number) {
      startX = x;
    },
    poseAt: (seconds: number): Pose =>
      seconds < walkSeconds() ? walkingPose(seconds) : benchPose(seconds - walkSeconds()),
    seatedAfter: () => walkSeconds() + 8,
  };
};
