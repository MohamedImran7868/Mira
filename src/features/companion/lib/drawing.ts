import { clamp, ease } from "@/shared/lib";
import type { Body } from "./moves";
import { bookPlace, type Springs } from "./springs";

const n = (value: number): string => value.toFixed(2);
const put = (part: Element, values: Record<string, string | number>): void => {
  for (const [name, value] of Object.entries(values)) part.setAttribute(name, String(value));
};

const PARTS = [
  "back", "all", "front", "footLeft", "footRight", "shadow", "face", "belly", "hair", "leaf", "eyes", "shut", "look",
  "mouth", "armRight", "armLeft", "book", "cover", "pages", "turning",
] as const; // prettier-ignore

/** Finds Pip's parts in the drawing and gives back a way to put them where the springs say. */
export const createDrawing = (svg: Element) => {
  const find = (name: string): Element => {
    const part = svg.querySelector(`[data-part=${name}]`);
    if (!part) throw new Error(`Pip has no ${name}`);
    return part;
  };
  const parts = Object.fromEntries(PARTS.map((name) => [name, find(name)])) as Record<(typeof PARTS)[number], Element>;
  const snores = [...svg.querySelectorAll("[data-part=snore]")];

  const drawBody = (s: Springs, body: Body, step: number) => {
    const tall = s.stretch.value;
    const wide = 1 / Math.sqrt(Math.max(0.5, tall));
    const bob = Math.abs(Math.sin(body.stride)) * 1.7 * step;
    const transform = `translate(0 ${n(-body.height - bob)}) translate(34 67) rotate(${n(s.tilt.value)}) scale(${n(wide)} ${n(tall)}) translate(-34 -67)`;
    for (const part of [parts.back, parts.all, parts.front]) put(part, { transform });
    const foot = (side: 1 | -1) =>
      `translate(${n(side * Math.cos(body.stride) * 4 * step)} ${n(-body.height - Math.max(0, -side * Math.sin(body.stride)) * 3.6 * step)})`;
    put(parts.footLeft, { transform: foot(-1) });
    put(parts.footRight, { transform: foot(1) });
    put(parts.shadow, { rx: n(19 * wide * (1 - body.height / 60)), opacity: n(0.18 * (1 - body.height / 45)) });
    put(parts.belly, { transform: `translate(${n(s.face.value * 0.6)} 0)` });
    put(parts.hair, {
      transform: `rotate(${n(-s.tilt.value * 0.25 + s.leaf.value * 0.05)} 34 28) translate(${n(s.face.value * 0.25)} 0)`,
    });
    put(parts.leaf, { transform: `rotate(${n(clamp(s.leaf.value, -40, 40))} 34 11)` });
  };

  const drawFace = (s: Springs) => {
    const lid = clamp(s.lid.value);
    const isShut = lid > 0.93;
    put(parts.face, { transform: `translate(${n(s.face.value)} 0)` });
    put(parts.eyes, {
      transform: `translate(0 ${n(43 * lid)}) scale(1 ${n(1 - lid * 0.94)})`,
      opacity: isShut ? 0 : 1,
    });
    put(parts.shut, { opacity: isShut ? 1 : 0 });
    put(parts.look, { transform: `translate(${n(s.eyeX.value)} ${n(s.eyeY.value)})` });
    const smile = s.smile.value;
    put(parts.mouth, {
      d: `M${n(30.5 - smile)} 48q${n(3.5 + smile)} ${n(3.5 + smile * 2.6)} ${n(7 + 2 * smile)} 0`,
      fill: smile > 0.4 ? "#17263B" : "none",
    });
  };

  const drawArms = (s: Springs) => {
    const arm = (side: 1 | -1, x: number, y: number) => {
      const shoulder = side > 0 ? 54 : 14;
      return `M${shoulder} 46Q${n((shoulder + x) / 2 + side * 3.5)} ${n((46 + y) / 2 + (y < 44 ? 1 : -1))} ${n(x)} ${n(y)}`;
    };
    put(parts.armRight, { d: arm(1, s.rightHandX.value, s.rightHandY.value) });
    put(parts.armLeft, { d: arm(-1, s.leftHandX.value, s.leftHandY.value) });
  };

  const drawBook = (body: Body) => {
    const open = ease(body.bookOpen);
    const out = ease(body.bookOut);
    const [x, y] = bookPlace(body.bookOut);
    const holder = body.bookOut > 0.5 ? parts.front : parts.back;
    if (parts.book.parentNode !== holder) holder.prepend(parts.book);
    put(parts.book, {
      opacity: body.bookOut > 0.02 ? 1 : 0,
      transform: `translate(${n(x)} ${n(y)}) rotate(${n(Math.sin(out * Math.PI) * 16)}) scale(${n(0.8 + 0.2 * out)})`,
    });
    const width = 3.2 + 11.3 * open;
    const lift = 2.6 * open;
    put(parts.cover, {
      d: `M0 -6L${n(width)} ${n(-6 - lift)}V${n(6 - lift)}L0 7L${n(-width)} ${n(6 - lift)}V${n(-6 - lift)}Z`,
    });
    put(parts.pages, {
      d: `M0 -6.500Q${n(width * 0.5)} ${n(-9.5 - lift)} ${n(width - 1)} ${n(-6.6 - lift)}L0 -5L${n(1 - width)} ${n(-6.6 - lift)}Q${n(-width * 0.5)} ${n(-9.5 - lift)} 0 -6.500Z`,
      opacity: n(Math.min(1, open * 3)),
    });
    if (body.page < 0 || open <= 0.9) {
      put(parts.turning, { opacity: 0 });
      return;
    }
    const across = Math.cos(body.page * Math.PI) * 12;
    const up = Math.sin(body.page * Math.PI) * 9;
    put(parts.turning, {
      opacity: 1,
      d: `M0 -6Q${n(across * 0.35)} ${n(-9 - up * 1.1)} ${n(across)} ${n(-8.5 - up)}L${n(across * 0.96)} ${n(-6.5 - up * 0.35)}Z`,
    });
  };

  const drawSnores = (s: Springs, seconds: number) =>
    snores.forEach((snore, index) => {
      const along = (seconds / 3.2 + index * 0.5) % 1;
      put(snore, {
        opacity: n(clamp(s.sleep.value) * Math.sin(along * Math.PI)),
        transform: `translate(${n(52 + along * 11 + Math.sin(along * 5 + index) * 2)} ${n(24 - along * 21)}) scale(${n(0.6 + along * 0.5)})`,
      });
    });

  return (springs: Springs, body: Body, seconds: number): void => {
    const step = body.walked < 1 ? Math.min(1, Math.sin(body.walked * Math.PI) * 2.5) : 0;
    drawBody(springs, body, step);
    drawFace(springs);
    drawArms(springs);
    drawBook(body);
    drawSnores(springs, seconds);
  };
};
