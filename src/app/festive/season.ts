import type { FestivalKind } from "@contract/api.ts";
import { clamp, prefersStill } from "@/shared/lib";
import { FALLING, HANGING } from "./shapes";

const GONE = -999;
const PHONE = 820;
const STRINGS = [26, 58, 36, 64];
const FURTHEST = 1.15;

type Piece = {
  draw: (typeof FALLING)[FestivalKind][number]["draw"];
  x: number;
  y: number;
  size: number;
  spin: number;
  phase: number;
  speed: number;
};
type Swing = { angle: number; speed: number; isHeld: boolean; offset: number };
type Season = { festival: FestivalKind; fallCanvas: HTMLCanvasElement; hangCanvas: HTMLCanvasElement | null };

const contextOf = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const brush = canvas.getContext("2d");
  if (!brush) throw new Error("This browser can't draw");
  return brush;
};

/** Things drift down and part around the pointer. Others hang from the header and follow the hand. */
export const startSeason = ({ festival, fallCanvas, hangCanvas }: Season): (() => void) => {
  const fall = contextOf(fallCanvas);
  const hang = hangCanvas && contextOf(hangCanvas);
  const isStill = prefersStill();
  const kinds = FALLING[festival];
  const isSnow = kinds[0]?.draw === "snow";
  const swings: Swing[] = HANGING[festival].map(() => ({ angle: 0, speed: 0, isHeld: false, offset: 0 }));
  const pointer = { x: GONE, y: GONE };
  const before = { x: GONE, y: GONE };
  let pieces: Piece[] = [];

  const pick = (): Piece["draw"] => {
    let chance = Math.random();
    return kinds.find(({ share }) => (chance -= share) < 0)?.draw ?? "snow";
  };
  const newPiece = (): Piece => ({
    draw: pick(),
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    size: isSnow ? 1.2 + Math.random() * 2.8 : 0.55 + Math.random() * 0.6,
    spin: (Math.random() - 0.5) * 1.6,
    phase: Math.random() * 7,
    speed: 14 + Math.random() * 24,
  });

  const fit = () => {
    const sharpness = Math.min(2, devicePixelRatio);
    for (const brush of [fall, hang]) {
      if (!brush) continue;
      brush.canvas.width = innerWidth * sharpness;
      brush.canvas.height = innerHeight * sharpness;
      brush.setTransform(sharpness, 0, 0, sharpness, 0, 0);
    }
    const count = Math.min(90, (innerWidth * innerHeight) / 11_000) * (isSnow ? 1 : 0.38);
    pieces = Array.from({ length: Math.round(count) }, newPiece);
  };

  const drift = (piece: Piece, time: number, seconds: number) => {
    piece.y += piece.speed * seconds;
    piece.x += Math.sin(time / 1.4 + piece.phase) * 11 * seconds;
    const dx = piece.x - pointer.x;
    const dy = piece.y - pointer.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 90 && distance > 0) {
      piece.x += (dx / distance) * (90 - distance) * 1.7 * seconds;
      piece.y += (dy / distance) * (90 - distance) * 0.8 * seconds;
    }
    if (piece.y > innerHeight + 12) Object.assign(piece, { y: -12, x: Math.random() * innerWidth });
  };

  const drawPiece = (piece: Piece, time: number, isNight: boolean) => {
    fall.save();
    fall.globalAlpha = isNight ? 0.6 : 0.75;
    fall.translate(piece.x, piece.y);
    if (piece.draw === "snow") {
      fall.fillStyle = isNight ? "#fff" : "#9DBBDD";
      fall.beginPath();
      fall.arc(0, 0, piece.size, 0, Math.PI * 2);
      fall.fill();
    } else {
      fall.rotate(piece.phase + time * piece.spin);
      fall.scale(piece.size * (0.55 + 0.45 * Math.abs(Math.sin(time / 0.9 + piece.phase))), piece.size);
      piece.draw(fall, time);
    }
    fall.restore();
  };

  /** The hand takes hold where it touches, carries the piece with it, and lets go when it moves away. */
  const follow = (swing: Swing, x: number, top: number, reach: number, seconds: number) => {
    if (pointer.x === GONE) {
      swing.isHeld = false;
      return;
    }
    const start = before.x === GONE ? pointer : before;
    const dx = pointer.x - start.x;
    const dy = pointer.y - start.y;
    const moved = dx * dx + dy * dy;
    if (!swing.isHeld && moved > 0) {
      const pieceX = x + Math.sin(swing.angle) * reach;
      const pieceY = top + Math.cos(swing.angle) * reach;
      const along = clamp(((pieceX - start.x) * dx + (pieceY - start.y) * dy) / moved);
      const touchX = start.x + dx * along;
      const touchY = start.y + dy * along;
      if (Math.hypot(touchX - pieceX, touchY - pieceY) < 30) {
        swing.isHeld = true;
        swing.offset = swing.angle - Math.atan2(touchX - x, Math.max(12, touchY - top));
      }
    }
    if (!swing.isHeld) return;
    const target = Math.atan2(pointer.x - x, Math.max(12, pointer.y - top)) + swing.offset;
    const isTooFar = Math.hypot(pointer.x - x, pointer.y - top) > reach + 48;
    if (Math.abs(target) > 1 || pointer.y < top - 6 || isTooFar) {
      swing.isHeld = false;
      const push = moved > 0 ? Math.sign(dx) * Math.min(3, Math.abs(dx) * 0.06) : 0;
      swing.speed = clamp(swing.speed + push, -5, 5);
      return;
    }
    const was = swing.angle;
    swing.angle += (target - swing.angle) * (1 - Math.exp(-seconds * 26));
    swing.speed += ((swing.angle - was) / Math.max(seconds, 0.008) - swing.speed) * 0.4;
  };

  const swingBack = (swing: Swing, index: number, time: number, isPhone: boolean, seconds: number) => {
    if (!swing.isHeld) {
      const breeze = isStill ? 0 : Math.sin(time * 0.9 + index * 1.7) * 0.12;
      swing.speed += (-swing.angle * (isPhone ? 16 : 11) - swing.speed * 0.85 + breeze) * seconds;
      swing.angle += swing.speed * seconds;
    }
    if (Math.abs(swing.angle) > FURTHEST) {
      swing.angle = Math.sign(swing.angle) * FURTHEST;
      swing.speed *= -0.3;
    }
  };

  const drawHanging = (brush: CanvasRenderingContext2D, time: number, seconds: number, isNight: boolean) => {
    const top = (document.querySelector("[data-hang]")?.getBoundingClientRect().bottom ?? GONE) - 2;
    if (top < -150) return;
    const isPhone = innerWidth <= PHONE;
    const count = isPhone ? 1 : HANGING[festival].length;
    const scale = isPhone ? 0.5 : 0.92;
    const first = innerWidth * 0.64;
    const last = innerWidth - (isPhone ? 24 : 70);
    HANGING[festival].slice(0, count).forEach((draw, index) => {
      const swing = swings[index];
      if (!swing) return;
      const x = count < 2 ? last : first + ((last - first) * index) / (count - 1);
      const length = isPhone ? 8 : (STRINGS[index] ?? 30);
      follow(swing, x, top, length + 25 * scale, seconds);
      swingBack(swing, index, time, isPhone, seconds);
      brush.save();
      brush.translate(x, top);
      brush.rotate(-swing.angle);
      brush.scale(scale, scale);
      brush.strokeStyle = isNight ? "#D8A85A90" : "#8A6A2E80";
      brush.lineWidth = 1.5;
      brush.beginPath();
      brush.moveTo(0, 0);
      brush.lineTo(0, length / scale);
      brush.stroke();
      brush.translate(0, length / scale);
      draw(brush, time + index);
      brush.restore();
    });
  };

  let frame = 0;
  let last = performance.now();
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = now / 1000;
    const isNight = document.documentElement.dataset.theme === "dark";
    fall.clearRect(0, 0, innerWidth, innerHeight);
    for (const piece of pieces) {
      drift(piece, time, seconds);
      drawPiece(piece, time, isNight);
    }
    if (!hang) return;
    hang.clearRect(0, 0, innerWidth, innerHeight);
    drawHanging(hang, time, seconds, isNight);
    Object.assign(before, pointer);
  };

  const listening = new AbortController();
  const listen = { signal: listening.signal, passive: true };
  const handOff = () => Object.assign(pointer, { x: GONE, y: GONE });
  addEventListener("resize", fit, listen);
  addEventListener("pointermove", ({ clientX, clientY }) => Object.assign(pointer, { x: clientX, y: clientY }), listen);
  document.documentElement.addEventListener("pointerleave", handOff, listen);
  for (const type of ["pointerup", "pointercancel"] as const) {
    addEventListener(type, ({ pointerType }) => pointerType !== "mouse" && handOff(), listen);
  }
  fit();
  frame = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frame);
    listening.abort();
  };
};
