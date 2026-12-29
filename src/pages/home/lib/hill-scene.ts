import { clamp, ease as smooth, mix } from "@/shared/lib";
import { createPerson, type Pose } from "./person";
import { createStory } from "./story";

const NS = "http://www.w3.org/2000/svg";
type Values = Record<string, string | number>;
export const n = (value: number): string => value.toFixed(2);
export const put = (part: Element, values: Values): void => {
  for (const [name, value] of Object.entries(values)) part.setAttribute(name, String(value));
};
export const add = (parent: Element, name: string, values: Values = {}): SVGElement => {
  const part = document.createElementNS(NS, name);
  put(part, values);
  parent.append(part);
  return part;
};

const { sin, cos, PI, max, min, abs } = Math;
const ease = (amount: number): number => {
  const t = clamp(amount);
  return t * t * (3 - 2 * t);
};
const windAt = (time: number): number => 0.55 + 0.28 * sin(time * 0.42) + 0.17 * sin(time * 1.13 + 1);

/** Every scene colour, by day and by night. */
const SCENE_COLOURS = [
  "sky-top", "sky-low", "hill-1", "hill-2", "hill-3", "hill-4", "crown", "fold", "sprout", "glass", "trunk", "wood",
  "wood-dark", "leaf", "leaf-light", "top", "top-far", "sleeve", "cover", "cover-light", "leg", "leg-far", "skin",
  "skin-far", "hair", "scarf",
].map((name) => `--scene-${name}`); // prettier-ignore
/** The words and buttons on top of the scene. They change quickly, in the middle, so they stay readable. */
const WORD_COLOURS = [
  "--page-fill", "--text", "--text-muted", "--help", "--button", "--on-button", "--border", "--surface", "--field",
  "--selected", "--on-selected",
]; // prettier-ignore

type Rgb = [number, number, number];
const toRgb = (colour: string): Rgb => {
  const hex = colour.trim().replace("#", "");
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join("") : hex;
  return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16)) as Rgb;
};
/** Reads the theme's own colours from two hidden boxes, one by day and one by night. */
const readColours = (box: Element): Map<string, Rgb> => {
  const style = getComputedStyle(box);
  return new Map([...SCENE_COLOURS, ...WORD_COLOURS].map((name) => [name, toRgb(style.getPropertyValue(name))]));
};

const SECONDS_TO_NIGHT = 7;

type Setup = {
  svg: SVGSVGElement;
  /** Takes the changing colours, so the words on top follow the sky. */
  hero: HTMLElement;
  dayBox: Element;
  nightBox: Element;
  startsAtNight: boolean;
  isStill: boolean;
};

export const createHillScene = ({ svg, hero, dayBox, nightBox, startsAtNight, isStill }: Setup) => {
  const part = (name: string): Element => {
    const found = svg.querySelector(`[data-part=${name}]`);
    if (!found) throw new Error(`The scene has no ${name}`);
    return found;
  };
  const day = readColours(dayBox);
  const night = readColours(nightBox);

  // ---------- the sky ----------
  const STARS = [
    [150, 45], [330, 40], [455, 20], [530, 60], [600, 62], [560, 250], [735, 30], [745, 205], [830, 60], [1010, 60], [1120, 170],
  ] as const; // prettier-ignore
  STARS.forEach(([cx, cy], index) => add(part("stars"), "circle", { cx, cy, r: index % 3 ? 1.7 : 2.7 }));
  const clouds = (
    [
      [980, 62, 1, 5],
      [420, 40, 0.62, 3.4],
      [1330, 150, 0.7, 4],
      [130, 215, 0.5, 2.6],
    ] as const
  ).map(([x, y, size, speed]) => ({
    x,
    y,
    size,
    speed,
    shape: add(part("clouds"), "path", { d: "M-80 26q10-34 46-28 18-34 56-14 40-8 44 28 26 0 26 20H-96q-6-6 16-6z" }),
  }));
  const gusts = [345, 415, 255].map((y, index) => ({
    y,
    index,
    shape: add(part("wind"), "path", {
      d: "M0 0c60-16 110 14 170-2 34-10 30-38 8-34-14 3-12 20 2 20",
      pathLength: 100,
    }),
  }));

  // ---------- the tree, a lantern and a bench, all measured from the foot of the trunk ----------
  const grove = part("grove");
  add(grove, "ellipse", { cx: -30, cy: 5, rx: 190, ry: 11, fill: "var(--scene-hill-4)", opacity: 0.5 });
  const lamp = add(grove, "g");
  const tree = add(grove, "g");
  add(tree, "path", {
    fill: "var(--scene-trunk)",
    d: "M-17 5C-9-40-9-90-12-150L-52-196l9-8 36 30 1-46h12l1 44 38-34 8 8-43 46C8-90 10-40 21 5z",
  });
  // The crown is the logo's brain, drawn 5.6 times larger.
  const SCALE = 5.6;
  const HALF_CROWN = [
    [22, 28, 15],
    [25, 12.5, 8.5],
    [15.5, 18, 8.5],
    [10.5, 28, 8],
    [13.5, 38, 8],
    [23, 42.5, 8],
  ] as const;
  const crown = HALF_CROWN.flatMap(([x, y, r]) => [
    { x, y, r },
    { x: 64 - x, y, r },
  ]).map(({ x, y, r }, index) => ({
    x: (x - 32) * SCALE,
    y: (y - 50) * SCALE - 112,
    index,
    give: index < 2 ? 0.5 : 1,
    shape: add(tree, "circle", { r: r * SCALE, fill: "var(--scene-crown)" }),
  }));
  add(tree, "path", { d: "M-45-347H45V-123H-45z", fill: "var(--scene-crown)" });
  const folds = add(tree, "g", {
    fill: "none", stroke: "var(--scene-fold)", "stroke-width": 2.2, opacity: 0.6, "stroke-linecap": "round", "stroke-linejoin": "round",
  }); // prettier-ignore
  add(folds, "path", { d: "M32 8v38" });
  const FOLDS = [
    "M26 11c-1 5-4 6.500-8.500 6",
    "M7.500 27c4-3.500 9-3 11 .5 1.500 3-1 6-4 5",
    "M26.500 21.500c-3.500.5-4 4-1.500 6 3 2.500 2.500 6.500-1 7.500-4 1-5 4-3.500 7",
  ];
  const foldSides = [1, -1].map((side) => {
    const shape = add(folds, "g");
    for (const d of FOLDS) add(shape, "path", { d });
    return { side, shape };
  });
  add(lamp, "path", { d: "M0 0V34", stroke: "var(--scene-trunk)", "stroke-width": 2 });
  const lampGlow = add(lamp, "circle", { cx: 0, cy: 46, r: 118, fill: "url(#home-glow)" });
  add(lamp, "path", { d: "M-9 38h18l-2-6H-7zM-8 58H8l1 4H-9z", fill: "var(--scene-trunk)" });
  add(lamp, "rect", { x: -8, y: 38, width: 16, height: 20, rx: 3, fill: "var(--scene-glass)" });

  const BENCH_X = -122;
  const bench = add(grove, "g", {
    transform: `translate(${BENCH_X} 0)`,
    fill: "none",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
  const BENCH = [
    { d: "M18-39V-10M52-39V-10", colour: "wood-dark", width: 4.5 },
    { d: "M54-40 62-78", colour: "wood-dark", width: 5 },
    { d: "M23.500-39 57-53M26-50 59.500-64M28.500-61 62-75", colour: "wood", width: 6.5 },
    { d: "M-25-25H21L55-39H9z", colour: "wood", width: 3, isFilled: true },
    { d: "M-10-25 24-39M6-25 40-39", colour: "wood-dark", width: 1.5 },
    { d: "M-19-23V4M18-23V4M20-26 29-64", colour: "wood-dark", width: 5.5 },
    { d: "M-25-23.500H21", colour: "wood-dark", width: 3 },
  ];
  for (const { d, colour, width, isFilled } of BENCH) {
    const paint = `var(--scene-${colour})`;
    add(bench, "path", { d, stroke: paint, "stroke-width": width, ...(isFilled ? { fill: paint } : {}) });
  }

  const holder = add(grove, "g");
  const drawPerson = createPerson(holder);
  const story = createStory(BENCH_X);

  // ---------- leaves and grass ----------
  let seed = 7;
  const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
  const ground = { x: 870, y: 500, scale: 1, left: 0, right: 1200, isWide: true };
  const sky = { sunX: 655, sunY: 88, size: 0.78 };
  type Leaf = Record<"x" | "y" | "blown" | "fall" | "phase" | "size" | "land" | "rest", number>;
  const newLeaf = (): Leaf => ({
    x: ground.x + ground.scale * (random() * 300 - 160),
    y: ground.y - ground.scale * (130 + random() * 190),
    blown: 26 + random() * 30,
    fall: 9 + random() * 10,
    phase: random() * 7,
    size: 0.55 + random() * 0.5,
    land: 500 + random() * 70,
    rest: 0,
  });
  const leaves = Array.from({ length: 16 }, (_, index) => {
    const leaf = newLeaf();
    const along = random();
    leaf.x -= along * 600;
    leaf.y += along * 150;
    const shape = add(part("leaves"), "path", {
      d: "M-8 0C-4-7 4-7 8 0 4 7-4 7-8 0z",
      fill: `var(--scene-leaf${index % 3 ? "" : "-light"})`,
    });
    return { leaf, shape };
  });
  const TUFTS = [
    [60, 552], [150, 547], [235, 546], [330, 549], [455, 556], [520, 559], [585, 561], [650, 561], [735, 559], [900, 545],
    [985, 541], [1060, 541], [1150, 545],
  ] as const; // prettier-ignore
  const tufts = TUFTS.map(([x, y]) => ({ x, y, shape: add(part("grass"), "path") }));

  // ---------- each frame ----------
  let darkness = startsAtNight ? 1 : 0;
  let darknessGoal = darkness;

  const paintSky = (time: number) => {
    const across = smooth(darkness);
    const words = ease((darkness - 0.42) / 0.045);
    const lit = ease((darkness - 0.5) / 0.4);
    const sunDown = ease(darkness / 0.52);
    const moonUp = ease((darkness - 0.5) / 0.5);
    const dusk = sin(PI * clamp(darkness));
    const amountFor = (name: string) => (name === "--scene-glass" ? lit : WORD_COLOURS.includes(name) ? words : across);
    for (const [name, from] of day) {
      const to = night.get(name) ?? from;
      const amount = amountFor(name);
      hero.style.setProperty(
        name,
        `rgb(${from.map((value, at) => Math.round(mix(value, to[at] ?? value, amount))).join(" ")})`,
      );
    }
    hero.style.setProperty("--sun", `rgb(255 ${Math.round(255 - 75 * sunDown)} ${Math.round(255 - 155 * sunDown)})`);
    put(part("dusk"), { opacity: n(0.85 * dusk * dusk) });
    const { sunX, sunY, size } = sky;
    const horizon = ground.isWide ? 430 : 425;
    put(part("sun"), {
      transform: `translate(${n(sunX + (ground.isWide ? 34 : 14) * sin((sunDown * PI) / 2))} ${n(mix(sunY, horizon + 30, sunDown))}) scale(${size * (1 + 0.18 * sunDown)})`,
      opacity: sunDown < 1 ? 1 : 0,
    });
    put(part("moon"), {
      transform: `translate(${n(sunX + (ground.isWide ? 26 : 0) * sin(PI * moonUp))} ${n(mix(horizon + 30, sunY, moonUp))}) rotate(${n(-24 * (1 - moonUp))}) scale(${size})`,
      opacity: moonUp > 0 ? 1 : 0,
    });
    put(part("stars"), { opacity: n(ease((darkness - 0.55) / 0.45) * (0.88 + 0.12 * sin(time * 1.3))) });
    put(part("clouds"), { opacity: n(mix(0.78, 0.16, across)) });
    put(lampGlow, { opacity: n(lit * (0.94 + 0.06 * sin(time * 5.1) * sin(time * 2.3))) });
  };

  const blowAir = (time: number, wind: number, seconds: number) => {
    for (const cloud of clouds as { x: number; y: number; size: number; speed: number; shape: SVGElement }[]) {
      cloud.x -= cloud.speed * (0.6 + wind) * seconds;
      if (cloud.x < -140) cloud.x = 1340;
      put(cloud.shape, { transform: `translate(${n(cloud.x)} ${cloud.y}) scale(${cloud.size})` });
    }
    for (const { y, index, shape } of gusts) {
      const turn = time + index * 3.1;
      const along = (turn % 9) / 2.6;
      const x = ground.left + ((Math.floor(turn / 9) * 0.37 + index * 0.33) % 1) * (ground.right - ground.left - 60);
      put(shape, {
        transform: `translate(${n(x + 160)} ${y}) scale(-.8 .8)`,
        "stroke-dasharray": "38 200",
        "stroke-dashoffset": n(38 - along * 140),
        opacity: along < 1 ? n(0.55 * sin(PI * along)) : 0,
      });
    }
  };

  const swayTree = (time: number, wind: number) => {
    put(tree, { transform: `rotate(${n(-(0.5 + 1.1 * wind) - 0.7 * sin(time * 1.25) * wind)})` });
    for (const { x, y, index, give, shape } of crown) {
      put(shape, {
        cx: n(x + (-3 * wind + sin(time * 1.5 + index * 1.3) * 3.2 * wind) * give),
        cy: n(y + cos(time * 1.15 + index * 1.9) * 2.3 * wind * give),
      });
    }
    put(folds, { transform: `translate(${n(-179.2 - 2 * wind)} -392) scale(${SCALE})` });
    for (const { side, shape } of foldSides) {
      const x = side * (0.35 * sin(time * 1.5 + side) - 0.25) * wind;
      const y = 0.3 * wind * cos(time * 1.15 + side);
      put(shape, { transform: `${side < 0 ? "translate(64 0) scale(-1 1) " : ""}translate(${n(x)} ${n(y)})` });
    }
    put(lamp, { transform: `translate(-84 -150) rotate(${n(5 * wind - 2 + 3 * sin(time * 1.7))})` });
  };

  const blowLeaves = (time: number, wind: number, seconds: number) => {
    for (const { x, y, shape } of tufts) {
      const bend = -9 * wind - 4 * sin(time * 2.2 + x * 0.03) * wind;
      put(shape, {
        d: `M${x} ${y}q0-9 ${n(bend * 0.7)}-15M${x + 5} ${y}q1-12 ${n(bend + 2)}-21M${x + 11} ${y}q2-8 ${n(bend * 0.6 + 5)}-13`,
      });
    }
    for (const { leaf, shape } of leaves) {
      if (leaf.y < leaf.land) {
        leaf.x -= leaf.blown * (0.5 + 1.3 * wind) * seconds;
        leaf.y += (leaf.fall + 16 * sin(time * 1.7 + leaf.phase) * wind) * seconds;
      } else leaf.rest += seconds;
      if (leaf.x < ground.left - 20 || leaf.rest > 5) Object.assign(leaf, newLeaf());
      const isFalling = !leaf.rest;
      const turn = leaf.phase * 50 + (isFalling ? time * 70 + 40 * sin(time * 2 + leaf.phase) : 0);
      const flat = isFalling ? 0.35 + 0.65 * abs(cos(time * 1.9 + leaf.phase)) : 0.5;
      put(shape, {
        transform: `translate(${n(leaf.x)} ${n(leaf.y)}) rotate(${n(turn)}) scale(${n(leaf.size)} ${n(leaf.size * flat)})`,
        opacity: n(clamp(5 - leaf.rest)),
      });
    }
  };

  let clock = 0;
  let storyStart = 0;
  const showPerson = (pose: Pose, time: number, wind: number) => {
    put(holder, {
      transform: `translate(${n(pose.x + 7 * pose.sitting)} ${n(-5 * pose.sitting)}) scale(${n(pose.facing * pose.turning)} 1)`,
    });
    drawPerson(pose, time, wind);
  };
  const draw = (seconds: number) => {
    const wind = windAt(clock);
    paintSky(clock);
    blowAir(clock, wind, seconds);
    swayTree(clock, wind);
    blowLeaves(clock, wind, seconds);
    showPerson(story.poseAt(clock - storyStart), clock, wind);
  };

  const measure = () => {
    const box = svg.getBoundingClientRect();
    if (!box.width) return;
    const scale = max(box.width / 1200, box.height / 600);
    const visible = box.width / scale;
    ground.left = 600 - visible / 2;
    ground.right = 600 + visible / 2;
    ground.isWide = visible > 560;
    ground.x = ground.isWide ? min(870, ground.right - 215) : ground.right - 128;
    ground.scale = ground.isWide ? 1 : 0.68;
    ground.y = ground.isWide ? 500 : 504;
    put(grove, { transform: `translate(${n(ground.x)} ${ground.y}) scale(${ground.scale})` });
    if (ground.isWide) Object.assign(sky, { sunX: ground.x - 215, sunY: 88, size: 0.78 });
    else Object.assign(sky, { sunX: ground.left + 50, sunY: 296, size: 0.6 });
    story.startFrom(max(-660, (ground.left - ground.x) / ground.scale - 30));
  };

  let isMoving = true;
  let frame = 0;
  let last = performance.now();
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const seconds = min(0.05, (now - last) / 1000);
    last = now;
    const isTurning = darkness !== darknessGoal;
    if (isTurning) {
      const step = isStill ? 1 : seconds / SECONDS_TO_NIGHT;
      darkness = darknessGoal > darkness ? min(darknessGoal, darkness + step) : max(darknessGoal, darkness - step);
    }
    if (isMoving) clock += seconds;
    if (isMoving || isTurning) draw(isMoving ? seconds : 0);
  };

  measure();
  const resized = new ResizeObserver(() => {
    measure();
    draw(0);
  });
  resized.observe(svg);
  frame = requestAnimationFrame(loop);

  return {
    setNight(isNight: boolean) {
      darknessGoal = isNight ? 1 : 0;
    },
    setMoving(shouldMove: boolean) {
      isMoving = shouldMove;
      // Without motion, the person already sits and reads.
      if (!shouldMove && clock === 0) {
        storyStart = -story.seatedAfter();
        draw(0);
      }
    },
    replay() {
      storyStart = clock;
    },
    stop() {
      cancelAnimationFrame(frame);
      resized.disconnect();
      for (const holderName of ["stars", "clouds", "wind", "grove", "leaves", "grass"])
        part(holderName).replaceChildren();
    },
  };
};
export type HillScene = ReturnType<typeof createHillScene>;
