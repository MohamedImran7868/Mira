import { clamp, mix } from "@/shared/lib";
import { add, n, put } from "./hill-scene";

const { sin, cos, PI, hypot, atan2, acos } = Math;
type Point = [x: number, y: number];

/** Where every part of the person is, 100 units tall and facing right. */
export type Pose = {
  x: number;
  sitting: number;
  facing: 1 | -1;
  turning: number;
  /** Which way the wind takes the scarf, seen from the person. */
  windSide: 1 | -1;
  hipX: number;
  hipY: number;
  lean: number;
  breath: number;
  head: number;
  nearFoot: [x: number, y: number, tilt: number];
  farFoot: [x: number, y: number, tilt: number];
  nearHand: Point;
  farHand: Point;
  book: Point;
  bookTilt: number;
  bookOpen: number;
  pageTurn: number;
  isBlinking: boolean;
};

const THIGH = 25;
const ARM = 16;
const FAR_COVER = 0.3;

/** Where a knee or an elbow goes, when both ends are known. */
const bendTo = (from: Point, to: Point, length: number, side: 1 | -1): [Point, Point] => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const reach = clamp(hypot(dx, dy), 1, 2 * length - 0.05);
  const angle = atan2(dy, dx);
  const bend = acos(clamp(reach / (2 * length), -1, 1)) * side;
  return [
    [from[0] + length * cos(angle + bend), from[1] + length * sin(angle + bend)],
    [from[0] + reach * cos(angle), from[1] + reach * sin(angle)],
  ];
};

/** A page turns around the spine: 0 lies flat on the far side, PI flat on the near side. */
const SPINE_TOP: Point = [8, -13];
export const pageEdge = (angle: number): Point => [
  -7.6 * cos(angle) - 8.5 * sin(angle),
  -3.3 * cos(angle) - 5 * sin(angle),
];
const pageShape = (angle: number, size: number, curve: number) => {
  const edge = pageEdge(angle);
  const at = (u: number, v: number) =>
    `${n(edge[0] * u * size + SPINE_TOP[0] * v - 1.7 * curve * sin(u * PI))} ${n(edge[1] * u * size + SPINE_TOP[1] * v - curve * sin(u * PI))}`;
  const outline = `M0 0Q${at(0.5, 0)} ${at(1, 0)}L${at(1, 1)}Q${at(0.5, 1)} ${n(SPINE_TOP[0])} ${n(SPINE_TOP[1])}z`;
  const lines = [0.8, 0.65, 0.5, 0.35, 0.2]
    .map((v, index) => `M${at(0.2, v)}Q${at(0.5, v)} ${at(index === 4 ? 0.55 : 0.84, v)}`)
    .join("");
  return { outline, lines };
};

/** Draws the person once and gives back a way to put them in any pose. */
export const createPerson = (parent: Element) => {
  const colour = (name: string) => `var(--scene-${name})`;
  const line = (width: number, name: string) =>
    add(parent, "path", {
      fill: "none",
      stroke: colour(name),
      "stroke-width": width,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });
  const shape = (name: string) => add(parent, "path", { fill: colour(name) });
  const dot = (r: number, name: string) => add(parent, "circle", { r, fill: colour(name) });

  // From back to front.
  const farArm = line(7, "top-far");
  const farHand = dot(3.5, "skin-far");
  const farLeg = line(9, "leg-far");
  const farShoe = shape("wood-dark");
  const nearLeg = line(9.5, "leg");
  const nearShoe = shape("wood-dark");
  const scarfTail = line(5, "scarf");
  const torso = shape("top");
  const head = add(parent, "g");
  const scarf = line(6.5, "scarf");
  const book = add(parent, "g");
  const nearArm = line(7.5, "sleeve");
  const nearHand = dot(3.7, "skin");

  add(head, "path", { d: "M-3-2 2 8", stroke: colour("skin"), "stroke-width": 6, "stroke-linecap": "round" });
  add(head, "circle", { cx: 1, cy: -8, r: 8.6, fill: colour("skin") });
  add(head, "path", { d: "M8-8q3.4 1.6 1.4 3.4L7-4z", fill: colour("skin") });
  add(head, "path", {
    d: "M8.4-13C5-20-7-20-9.6-11-11-4-8 0-3.6-1-4-5-2-8 0-9q5 0 8.4-4z",
    fill: colour("hair"),
  });
  add(head, "circle", { cx: -9.5, cy: -14, r: 4.4, fill: colour("hair") });
  const eye = add(head, "path", { stroke: colour("hair"), "stroke-width": 1.5, "stroke-linecap": "round" });

  const paper = { fill: "#FFFDF6", stroke: "#D9DDE2", "stroke-width": 0.5, "stroke-linejoin": "round" };
  const hard = { fill: colour("cover"), stroke: colour("cover"), "stroke-width": 2.4, "stroke-linejoin": "round" };
  const ink = { fill: "none", stroke: "#A9B4C2", "stroke-width": 0.75, "stroke-linecap": "round" };
  const farCover = add(book, "path", hard);
  const nearCover = add(book, "path", hard);
  const farPage = add(book, "path", paper);
  const farLines = add(book, "path", ink);
  const nearPage = add(book, "path", paper);
  const nearLines = add(book, "path", ink);
  const turningPage = add(book, "path", { ...paper, stroke: "#C3CCD6" });
  const spine = add(book, "path", {
    d: `M0 0L${SPINE_TOP.join(" ")}`,
    stroke: colour("cover-light"),
    "stroke-width": 1.4,
    "stroke-linecap": "round",
  });

  const drawLeg = (leg: Element, shoe: Element, hip: Point, [x, y, tilt]: Pose["nearFoot"]) => {
    const [knee, ankle] = bendTo(hip, [x, y - 5], THIGH, -1);
    put(leg, { d: `M${n(hip[0])} ${n(hip[1])}L${n(knee[0])} ${n(knee[1])} ${n(ankle[0])} ${n(ankle[1])}` });
    put(shoe, {
      d: "M-5.5-3Q-5.5 5-4 5H10Q11 1 5 0L3.5-4H-5z",
      transform: `translate(${n(ankle[0])} ${n(ankle[1])}) rotate(${n(tilt)})`,
    });
  };
  const drawArm = (arm: Element, hand: Element, shoulder: Point, target: Point) => {
    const [elbow, end] = bendTo(shoulder, target, ARM, 1);
    put(arm, { d: `M${n(shoulder[0])} ${n(shoulder[1])}L${n(elbow[0])} ${n(elbow[1])} ${n(end[0])} ${n(end[1])}` });
    put(hand, { cx: n(end[0]), cy: n(end[1]) });
  };

  const drawBook = ({ book: [x, y], bookTilt, bookOpen, pageTurn }: Pose) => {
    put(book, { transform: `translate(${n(x)} ${n(y)}) rotate(${n(bookTilt)})` });
    const nearAngle = mix(0.34, PI - 0.3, bookOpen);
    const isWide = nearAngle > 1.5;
    const far = pageShape(FAR_COVER, 0.9, 1);
    const near = pageShape(nearAngle, 0.9, 1);
    put(farCover, { d: pageShape(FAR_COVER, 1, 0).outline });
    put(nearCover, { d: pageShape(nearAngle, 1, 0).outline });
    put(farPage, { d: far.outline, opacity: bookOpen > 0.05 ? 1 : 0 });
    put(farLines, { d: far.lines, opacity: bookOpen > 0.05 ? 1 : 0 });
    put(nearPage, { d: near.outline, opacity: isWide ? 1 : 0 });
    put(nearLines, { d: near.lines, opacity: isWide ? 1 : 0 });
    put(spine, { opacity: n(1 - bookOpen * 0.75) });
    const turning = pageShape(mix(FAR_COVER, PI - 0.3, pageTurn), 0.9, 1 + 1.6 * sin(PI * pageTurn));
    put(turningPage, { d: turning.outline, opacity: pageTurn > 0 && pageTurn < 1 ? 1 : 0 });
  };

  return (pose: Pose, time: number, wind: number): void => {
    const { hipX, hipY, breath } = pose;
    const upX = sin(pose.lean);
    const upY = -cos(pose.lean);
    const shoulder: Point = [hipX + upX * 31, hipY + upY * (31 + breath) + 2];
    const neck: Point = [hipX + upX * 37, hipY + upY * (37 + breath)];
    drawLeg(farLeg, farShoe, [hipX, hipY], pose.farFoot);
    drawLeg(nearLeg, nearShoe, [hipX, hipY], pose.nearFoot);
    drawArm(farArm, farHand, shoulder, pose.farHand);
    drawArm(nearArm, nearHand, shoulder, pose.nearHand);
    const at = (up: number, side: number) => `${n(hipX + upX * up - upY * side)} ${n(hipY + upY * up + upX * side)}`;
    put(torso, {
      d: `M${at(-5, -7)}Q${at(16, -10)} ${at(33 + breath, -6)}Q${at(38 + breath, 0)} ${at(33 + breath, 6)}Q${at(18, 10 + breath)} ${at(-5, 8)}Q${at(-8, 0)} ${at(-5, -7)}z`,
    });
    put(head, { transform: `translate(${n(neck[0])} ${n(neck[1] - 3)}) rotate(${n(pose.head)})` });
    put(scarf, {
      d: `M${n(neck[0] - 4.5)} ${n(neck[1] + 1)}Q${n(neck[0] + 1)} ${n(neck[1] + 4)} ${n(neck[0] + 5)} ${n(neck[1])}`,
    });
    const wave = sin(time * 4.3) * 3 * wind;
    put(scarfTail, {
      d: `M${n(neck[0] - 4)} ${n(neck[1] + 2)}q${n(pose.windSide * 9)} ${n(3 - 4 * wind + wave * 0.5)} ${n(pose.windSide * (14 + 7 * wind))} ${n(11 - 9 * wind + wave)}`,
    });
    drawBook(pose);
    put(eye, { d: pose.isBlinking ? "M4.8-8h2" : "M5.6-9v2.2" });
  };
};
