import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import type { PipControls } from "@/features/companion";
import { ease, prefersStill } from "@/shared/lib";

/** In for four seconds, out for six. */
const IN = 4;
const ROUND = 10;

export const fullnessAt = (seconds: number): number => {
  const at = seconds % ROUND;
  return at < IN ? ease(at / IN) : 1 - ease((at - IN) / (ROUND - IN));
};

export type BreathPart = "rest" | "in" | "out" | "done";

/** Runs one breathing exercise. The circle grows through a style value, and Pip breathes along. */
export const useBreath = (circle: RefObject<HTMLElement | null>, pip: RefObject<PipControls | null>) => {
  const [part, setPart] = useState<BreathPart>("rest");
  const frame = useRef(0);

  const end = useCallback(
    (next: "rest" | "done") => {
      cancelAnimationFrame(frame.current);
      circle.current?.style.setProperty("--full", "0");
      pip.current?.follow(null);
      setPart(next);
    },
    [circle, pip],
  );
  const start = useCallback(
    (minutes: number) => {
      cancelAnimationFrame(frame.current);
      const began = performance.now();
      const passed = () => Math.max(0, (performance.now() - began) / 1000);
      const isStill = prefersStill();
      setPart("in");
      pip.current?.follow(() => fullnessAt(passed()));
      const step = () => {
        const seconds = passed();
        if (seconds >= minutes * 60) {
          end("done");
          return;
        }
        if (!isStill) circle.current?.style.setProperty("--full", fullnessAt(seconds).toFixed(3));
        setPart(seconds % ROUND < IN ? "in" : "out");
        frame.current = requestAnimationFrame(step);
      };
      step();
    },
    [circle, pip, end],
  );
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { part, isOn: part === "in" || part === "out", start, stop: () => end("rest") };
};
