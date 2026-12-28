import { clamp, ease, prefersStill } from "@/shared/lib";
import { createDrawing } from "./drawing";
import { type Body, type MoveName, MOVES } from "./moves";
import { bookPlace, createSprings, moveSprings, stepTowards } from "./springs";

/** Where Pip lives: on a writing box, along a free edge, in a scene beside a form, or in the breathing circle. */
export type PipPlace = "writing" | "free" | "scene" | "breathing";
export type PipWords = Record<"hello" | "seeYou" | "goodPart" | "here" | "breatheIn" | "breatheOut", string>;

const HALF_WIDTH = 34;
const WALK_SPEED = 46;
const GRAVITY = 560;
const STEP = 1 / 120;

const TRICKS: [MoveName, keyof PipWords | ""][] = [
  ["wave", "hello"],
  ["breathe", ""],
  ["hop", "seeYou"],
  ["read", "goodPart"],
  ["wave", "here"],
];

const spanOf = (place: PipPlace, width: number): [number, number] => {
  if (place === "breathing") return [width * 0.5, width * 0.5];
  if (place === "scene") return [width * 0.05, width * (width > 300 ? 0.34 : 0.4)];
  if (place === "writing") return [width * (width > 600 ? 0.62 : 0.74), width * 0.94];
  return [width * 0.12, width * 0.9];
};

type Setup = { button: HTMLElement; bubble: HTMLElement; place: PipPlace; words: () => PipWords };

/** Pip, brought to life. The person's page only sees `controls`. */
export const createPip = ({ button, bubble, place, words }: Setup) => {
  const perch = button.parentElement ?? button;
  const draw = createDrawing(button);
  const springs = createSprings();
  const isStill = prefersStill();
  const [left, right] = spanOf(place, perch.clientWidth);
  const x = left + (right - left) * 0.7;
  const body: Body = {
    x, from: x, to: x, walked: 1, walkTime: 1, stride: 0,
    wantsBook: false, bookOut: 0, bookOpen: 0, page: -1,
    inAir: false, height: 0, rise: 0,
  }; // prettier-ignore

  let move: MoveName | "" = "";
  let moveTime = 0;
  let rest = 2.5;
  let idles = 0;
  let tricks = 0;
  let nextBlink = 2;
  let blinking = 0;
  let isHiding = false;
  let isQuiet = false;
  let breath: (() => number) | null = null;
  let said = "";
  // What Pip asks beside a form stays up, but each answer is readable for a moment first.
  let asked = "";
  let askNext = "";
  let holdUntil = 0;
  let isTrick = false;
  const pointer = { x: 0, y: 0, at: -9 };

  const say = (text: string) => {
    if (said === text) return;
    said = text;
    if (text) bubble.textContent = text;
    springs.bubble.target = text ? 1 : 0;
  };

  const start = (name: MoveName | "", text = "") => {
    move = name;
    moveTime = 0;
    body.wantsBook = false;
    body.page = -1;
    say(text);
    if (isStill) settle();
  };

  const stroll = () => {
    const [a, b] = spanOf(place, perch.clientWidth);
    let to = a + Math.random() * (b - a);
    if (Math.abs(to - body.x) < (b - a) * 0.25) to = body.x < (a + b) / 2 ? b : a;
    body.from = body.x;
    body.to = to;
    body.walked = 0;
    body.walkTime = Math.max(1.4, Math.abs(to - body.x) / WALK_SPEED);
    start("walk");
  };
  const IDLES = [stroll, () => start("look"), () => start("read"), stroll, () => start("sleep"), () => start("look")];

  const beIdle = () => {
    if (place === "breathing" || isQuiet) {
      start("look");
      return;
    }
    if (place !== "scene") IDLES[idles++ % IDLES.length]?.();
    else if (document.activeElement?.matches("input, textarea")) rest = 2;
    else if (idles++ % 2) stroll();
    else start("look");
  };

  const relax = (now: number) => {
    const s = springs;
    for (const each of [s.tilt, s.face, s.eyeX, s.eyeY, s.lid, s.smile, s.sleep]) each.target = 0;
    s.stretch.target = 1 + Math.sin(now / 0.62) * 0.012;
    s.rightHandX.target = 60;
    s.leftHandX.target = 8;
    s.rightHandY.target = s.leftHandY.target = 56;
    if (now - pointer.at < 2.5) {
      s.eyeX.target = pointer.x * 2;
      s.eyeY.target = pointer.y * 1.8;
      s.face.target = pointer.x * 1.6;
    }
  };

  const carryOn = (seconds: number) => {
    if (!move) {
      rest -= seconds;
      if (rest < 0 && !isStill) beIdle();
      return;
    }
    const sayMove = (key: "" | "breatheIn" | "breatheOut") => say(key && words()[key]);
    if (MOVES[move](moveTime, { springs, body, say: sayMove, breath })) {
      move = "";
      rest = 2.5 + Math.random() * 3;
      body.page = -1;
      body.wantsBook = false;
      say("");
    } else if (moveTime > 3 && move !== "breathe") say("");
  };

  const keepAsking = (now: number) => {
    if (place !== "scene") return;
    if (askNext && now > holdUntil) {
      asked = askNext;
      askNext = "";
    }
    if (!move) isTrick = false;
    if (!isTrick) say(asked);
  };

  /** The book comes out from behind before it opens, and closes before it goes back. */
  const handleBook = (seconds: number) => {
    if (body.wantsBook) {
      body.bookOut = stepTowards(body.bookOut, 1, seconds / 0.95);
      if (body.bookOut > 0.97) body.bookOpen = stepTowards(body.bookOpen, 1, seconds / 0.75);
    } else {
      body.bookOpen = stepTowards(body.bookOpen, 0, seconds / 0.6);
      if (!body.bookOpen) body.bookOut = stepTowards(body.bookOut, 0, seconds / 0.85);
    }
    if (!body.bookOut) return;
    const s = springs;
    const [x, y] = bookPlace(body.bookOut);
    const isTurning = body.page >= 0;
    if (body.bookOut < 1) {
      s.rightHandX.target = x + 5;
      s.rightHandY.target = y + 3;
      s.eyeX.target = 2.2 * Math.sin(body.bookOut * Math.PI);
      s.eyeY.target = 1.5;
    } else if (!isTurning) {
      s.rightHandX.target = 37 + 11 * ease(body.bookOpen);
      s.rightHandY.target = 60;
    }
    if (body.bookOut > 0.6) {
      const reach = ease((body.bookOut - 0.6) / 0.4);
      s.leftHandX.target = 8 + (23 - 11 * ease(body.bookOpen)) * reach;
      s.leftHandY.target = 56 + 4 * reach;
    }
    s.tilt.target += Math.sin(body.bookOut * Math.PI) * 4;
  };

  const travel = (seconds: number) => {
    if (body.walked < 1) {
      const before = ease(body.walked);
      body.walked = Math.min(1, body.walked + seconds / body.walkTime);
      const x = body.from + (body.to - body.from) * ease(body.walked);
      body.stride += (Math.abs(body.to - body.from) * (ease(body.walked) - before)) / 4.6;
      springs.leaf.speed -= (x - body.x) * 1.2;
      body.x = x;
    }
    if (!body.inAir) return;
    body.rise -= GRAVITY * seconds;
    body.height += body.rise * seconds;
    springs.stretch.target = 1 + Math.abs(body.rise) / 1500;
    if (body.height < 0) {
      body.height = 0;
      body.inAir = false;
      springs.stretch.speed = -3.2;
      springs.leaf.speed -= 160;
    }
  };

  const blink = (seconds: number) => {
    nextBlink -= seconds;
    if (nextBlink < 0) {
      blinking = 0.11;
      nextBlink = 2 + Math.random() * 3.5;
    }
    blinking -= seconds;
    if (blinking > 0) springs.lid.target = 1;
  };

  const coverEyes = () => {
    const s = springs;
    s.lid.target = 1;
    s.face.target = 0;
    s.rightHandX.target = 43;
    s.leftHandX.target = 25;
    s.rightHandY.target = s.leftHandY.target = 40;
    s.smile.target = 0.3;
  };

  const advance = (seconds: number) => {
    const now = performance.now() / 1000;
    moveTime += seconds;
    relax(now);
    carryOn(seconds);
    keepAsking(now);
    if (isHiding) coverEyes();
    handleBook(seconds);
    travel(seconds);
    blink(seconds);
    springs.leaf.target = -springs.tilt.value * 1.1 + Math.sin(now / 0.9) * 4;
    moveSprings(springs, seconds);
  };

  const placeBubble = () => {
    const width = bubble.offsetWidth;
    const room = perch.clientWidth;
    const besideHead = body.x - width - 40;
    const x = place === "writing" ? besideHead : clamp(body.x - width * 0.72, 0, Math.max(0, room - width));
    const shown = springs.bubble.value;
    bubble.style.transform = `translate(${x.toFixed(1)}px, ${((1 - shown) * 7).toFixed(1)}px) scale(${(0.9 + 0.1 * shown).toFixed(3)})`;
    bubble.style.opacity = clamp(shown).toFixed(2);
  };

  const show = () => {
    draw(springs, body, performance.now() / 1000);
    button.style.transform = `translateX(${(body.x - HALF_WIDTH).toFixed(2)}px)`;
    placeBubble();
  };

  let backToRest: ReturnType<typeof setTimeout> | undefined;
  /** With less motion on, Pip takes the pose at once and goes back to standing a little later. */
  function settle() {
    const jumpAhead = (steps: number) => {
      for (let i = 0; i < steps; i++) advance(1 / 60);
      show();
    };
    jumpAhead(100);
    clearTimeout(backToRest);
    backToRest = setTimeout(() => {
      move = "";
      say("");
      jumpAhead(150);
    }, 4_200);
  }

  let frame = 0;
  let last = performance.now();
  const loop = (time: number) => {
    frame = requestAnimationFrame(loop);
    let seconds = Math.min(0.05, (time - last) / 1000);
    last = time;
    for (; seconds > 1e-4; seconds -= STEP) advance(Math.min(seconds, STEP));
    show();
  };

  const keepInside = () => {
    const [a, b] = spanOf(place, perch.clientWidth);
    if (body.x >= a && body.x <= b) return;
    body.x = clamp(body.x, a, b);
    if (move === "walk") move = "";
    body.walked = 1;
  };
  const resized = new ResizeObserver(() => {
    keepInside();
    show();
  });
  resized.observe(perch);

  const watchPointer = ({ clientX, clientY }: PointerEvent) => {
    const box = button.getBoundingClientRect();
    const dx = clientX - box.left - HALF_WIDTH;
    const dy = clientY - box.top - 40;
    const distance = Math.hypot(dx, dy) || 1;
    const amount = Math.min(1, distance / 60) / distance;
    Object.assign(pointer, { x: dx * amount, y: dy * amount, at: performance.now() / 1000 });
  };

  if (isStill) {
    for (let i = 0; i < 60; i++) advance(1 / 60);
    show();
  } else {
    addEventListener("pointermove", watchPointer, { passive: true });
    frame = requestAnimationFrame(loop);
  }

  return {
    /** Does a move, and may say something with it. */
    start(name: MoveName, text = "") {
      if (!isQuiet) start(name, text);
    },
    /** Beside a form: asks something and keeps the question up. */
    ask(text: string, moveWith?: MoveName) {
      if (asked === text && !askNext) return;
      const now = performance.now() / 1000;
      if (!moveWith && !isStill && now < holdUntil) {
        askNext = text;
        return;
      }
      askNext = "";
      asked = text;
      if (moveWith) {
        holdUntil = now + 1.7;
        start(moveWith, text);
      } else if (move === "read" || move === "sleep") start("", text);
      else if (isStill) settle();
    },
    hide(isLookingAway: boolean) {
      isHiding = isLookingAway;
    },
    /** Follows a breath from outside until it is set to null. */
    follow(next: (() => number) | null) {
      breath = next;
      body.from = body.to = body.x;
      body.walked = 1;
      if (next && !isStill) start("breathe");
      else if (!next) move = "";
    },
    /** Stands still and keeps quiet, for hard moments. */
    beQuiet(shouldBeQuiet: boolean) {
      if (isQuiet === shouldBeQuiet) return;
      isQuiet = shouldBeQuiet;
      move = "";
      body.wantsBook = false;
      say("");
    },
    /** What a tap does. */
    poke() {
      if (breath || isQuiet) return;
      body.from = body.to = body.x;
      isTrick = true;
      const [name, key] = TRICKS[tricks++ % TRICKS.length] ?? ["wave", "hello"];
      start(name, key && words()[key]);
    },
    stop() {
      cancelAnimationFrame(frame);
      clearTimeout(backToRest);
      resized.disconnect();
      removeEventListener("pointermove", watchPointer);
    },
  };
};
export type PipControls = Omit<ReturnType<typeof createPip>, "stop" | "poke">;
