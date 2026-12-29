import { clamp, ease, prefersStill } from "@/shared/lib";
import { createBubble } from "./bubble";
import { createDrawing } from "./drawing";
import { type Body, type MoveName, MOVES } from "./moves";
import { bookPlace, createSprings, moveSprings, stepTowards } from "./springs";

/** Where Pip lives: on a writing box, along a free edge, in a scene beside a form, or in the breathing circle. */
export type PipPlace = "writing" | "free" | "scene" | "breathing";
export type PipWords = Record<
  | "hello"
  | "seeYou"
  | "goodPart"
  | "here"
  | "takeTime"
  | "pickUp"
  | "whee"
  | "again"
  | "nice"
  | "breatheIn"
  | "breatheOut",
  string
>;

/** The drawing is 68 wide. Everything inside it is measured in that. */
const DRAWN_WIDTH = 68;
const WALK_SPEED = 46;
const GRAVITY = 560;
const STEP = 1 / 120;
/** Pip can be lifted this high. */
const REACH = 46;

/** Pip says hello once on each kind of place, not each time someone comes back. */
const greeted = new Set<PipPlace>();

const TRICKS: [MoveName, keyof PipWords | ""][] = [
  ["wave", "hello"],
  ["breathe", ""],
  ["hop", "seeYou"],
  ["read", "goodPart"],
  ["dance", ""],
  ["wave", "here"],
  ["hop", "pickUp"],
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
  const talk = createBubble({ bubble, perch, isAbove: place === "scene" || place === "breathing" });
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
  // What Pip asks beside a form stays up, but each answer is readable for a moment first.
  let asked = "";
  let askNext = "";
  let holdUntil = 0;
  let isTrick = false;
  const pointer = { x: 0, y: 0, distance: 999, at: -9 };
  /** Set while a hand is on Pip. */
  let held: {
    id: number;
    fromX: number;
    fromY: number;
    grip: number;
    x: number;
    lift: number;
    isLifted: boolean;
  } | null = null;
  let wasLifted = false;
  let highest = 0;
  let stroked = 0;
  let strokedAt = -9;
  const halfWidth = () => button.offsetWidth / 2;
  const size = () => button.offsetWidth / DRAWN_WIDTH;

  const say = (text: string) => {
    talk.say(text, springs.bubble.value < 0.1);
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
    body.walkTime = Math.max(1.4, Math.abs(to - body.x) / (WALK_SPEED * size()));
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
      // Someone is close, so Pip leans over to see.
      if (pointer.distance < 130) {
        s.tilt.target = pointer.x * 5;
        s.smile.target = 0.3;
        s.leaf.speed += Math.sin(now * 9) * 0.5;
      }
    }
  };

  const carryOn = (seconds: number) => {
    if (!move) {
      // Nothing new while Pip is held, or before the last words are read.
      if (held || !talk.isRead(performance.now() / 1000)) rest = Math.max(rest, 1);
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
    }
  };

  const keepAsking = (now: number) => {
    if (place !== "scene") return;
    if (askNext && now > holdUntil) {
      asked = askNext;
      askNext = "";
    }
    if (!move && talk.isRead(now)) isTrick = false;
    if (!isTrick) say(asked);
  };

  /** Words stay up for as long as they take to read. */
  const finishTalking = (now: number) => {
    if (move !== "breathe" && !(place === "scene" && asked) && talk.isRead(now)) say("");
  };

  /** Hanging from a hand: Pip follows it, swings behind and holds the arms up. */
  const hang = (seconds: number) => {
    if (!held?.isLifted) {
      if (held) springs.stretch.target = 0.86;
      return;
    }
    const s = springs;
    const before = body.x;
    const follow = 1 - Math.exp(-seconds * 22);
    body.x += (held.x - body.x) * follow;
    body.height += (held.lift - body.height) * follow;
    highest = Math.max(highest, body.height);
    const speed = (body.x - before) / seconds;
    s.tilt.target = clamp(-speed / 14, -26, 26);
    s.leaf.speed -= speed * 0.02;
    s.stretch.target = 1.07;
    s.smile.target = 1;
    s.rightHandY.target = s.leftHandY.target = 30;
    s.rightHandX.target = 62;
    s.leftHandX.target = 6;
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
    if (held?.isLifted) return;
    if (body.walked < 1) {
      const before = ease(body.walked);
      body.walked = Math.min(1, body.walked + seconds / body.walkTime);
      const x = body.from + (body.to - body.from) * ease(body.walked);
      body.stride += (Math.abs(body.to - body.from) * (ease(body.walked) - before)) / (4.6 * size());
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
      if (highest > 24 && !isQuiet) say(words().again);
      highest = 0;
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
    finishTalking(now);
    // The mouth moves while the words come out.
    if (talk.isTalking(now)) springs.smile.target = 0.55 + 0.45 * Math.sin(now * 19);
    hang(seconds);
    if (isHiding) coverEyes();
    handleBook(seconds);
    travel(seconds);
    blink(seconds);
    springs.leaf.target = -springs.tilt.value * 1.1 + Math.sin(now / 0.9) * 4;
    moveSprings(springs, seconds);
  };

  const show = () => {
    draw(springs, body, performance.now() / 1000);
    button.style.transform = `translateX(${(body.x - halfWidth()).toFixed(2)}px)`;
    talk.place(body.x, body.height * size(), springs.bubble.value, button.offsetWidth);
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

  const lookAt = (clientX: number, clientY: number, isPointer: boolean) => {
    const box = button.getBoundingClientRect();
    const dx = clientX - box.left - box.width / 2;
    const dy = clientY - box.top - box.height / 2;
    const distance = Math.hypot(dx, dy) || 1;
    const amount = Math.min(1, distance / 60) / distance;
    Object.assign(pointer, {
      x: dx * amount,
      y: dy * amount,
      distance: isPointer ? distance : 999,
      at: performance.now() / 1000,
    });
  };
  const watchPointer = ({ clientX, clientY }: PointerEvent) => {
    if (!isQuiet) lookAt(clientX, clientY, true);
  };

  /** Someone writes: Pip puts the book away, wakes up, and follows the words. */
  const watchWriting = ({ target }: Event) => {
    const isBox = target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement;
    if (!isBox || isQuiet || breath || !perch.closest("main")?.contains(target)) return;
    if (move === "read" || move === "sleep") start("");
    rest = Math.max(rest, 4);
    const box = target.getBoundingClientRect();
    lookAt(box.left + Math.min(box.width, 20 + target.value.length * 8), box.top + box.height / 2, false);
  };

  const pickUp = (event: PointerEvent) => {
    wasLifted = false;
    if (event.button || isQuiet || breath) return;
    const grip = event.clientX - perch.getBoundingClientRect().left - body.x;
    held = {
      id: event.pointerId,
      fromX: event.clientX,
      fromY: event.clientY,
      grip,
      x: body.x,
      lift: 0,
      isLifted: false,
    };
    button.setPointerCapture(event.pointerId);
  };
  const stroke = ({ movementX, pointerType }: PointerEvent) => {
    const now = performance.now() / 1000;
    if (pointerType !== "mouse" || isQuiet || breath || move === "happy") return;
    stroked = Math.max(0, stroked - (now - strokedAt) * 70) + Math.abs(movementX);
    strokedAt = now;
    if (stroked < button.offsetWidth * 3) return;
    stroked = 0;
    isTrick = true;
    body.from = body.to = body.x;
    body.walked = 1;
    start("happy", words().nice);
  };
  const carry = (event: PointerEvent) => {
    if (held?.id !== event.pointerId) {
      stroke(event);
      return;
    }
    const [dx, dy] = [event.clientX - held.fromX, event.clientY - held.fromY];
    if (!held.isLifted && Math.hypot(dx, dy) < 7) return;
    if (!held.isLifted) {
      held.isLifted = true;
      isTrick = true;
      body.walked = 1;
      body.inAir = false;
      start("", words().whee);
    }
    held.x = clamp(
      event.clientX - perch.getBoundingClientRect().left - held.grip,
      halfWidth(),
      perch.clientWidth - halfWidth(),
    );
    held.lift = clamp(6 - dy / size(), 0, REACH);
  };
  const letGo = (event: PointerEvent) => {
    if (held?.id !== event.pointerId) return;
    wasLifted = held.isLifted;
    held = null;
    if (!wasLifted) return;
    body.from = body.to = body.x;
    body.inAir = true;
    body.rise = 0;
    rest = 3;
  };

  let greeting: ReturnType<typeof setTimeout> | undefined;
  if (isStill) {
    for (let i = 0; i < 60; i++) advance(1 / 60);
    show();
  } else {
    addEventListener("pointermove", watchPointer, { passive: true });
    addEventListener("input", watchWriting);
    button.addEventListener("pointerdown", pickUp);
    button.addEventListener("pointermove", carry);
    button.addEventListener("pointerup", letGo);
    button.addEventListener("pointercancel", letGo);
    frame = requestAnimationFrame(loop);
    if (place === "writing" && !greeted.has(place)) {
      greeting = setTimeout(() => {
        greeted.add(place);
        if (!move || move === "look") start("wave", words().takeTime);
      }, 1_100);
    }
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
      held = null;
      pointer.at = -9;
      move = "";
      body.wantsBook = false;
      say("");
    },
    /** What a tap does. */
    poke() {
      // Letting go of Pip ends in a click too.
      if (wasLifted) {
        wasLifted = false;
        return;
      }
      if (breath || isQuiet || body.inAir) return;
      body.from = body.to = body.x;
      body.walked = 1;
      isTrick = true;
      const [name, key] = TRICKS[tricks++ % TRICKS.length] ?? ["wave", "hello"];
      start(name, key && words()[key]);
    },
    stop() {
      cancelAnimationFrame(frame);
      clearTimeout(backToRest);
      clearTimeout(greeting);
      resized.disconnect();
      removeEventListener("pointermove", watchPointer);
      removeEventListener("input", watchWriting);
      button.removeEventListener("pointerdown", pickUp);
      button.removeEventListener("pointermove", carry);
      button.removeEventListener("pointerup", letGo);
      button.removeEventListener("pointercancel", letGo);
    },
  };
};
export type PipControls = Omit<ReturnType<typeof createPip>, "stop" | "poke">;
