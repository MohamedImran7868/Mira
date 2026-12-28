import { useLayoutEffect, useRef } from "react";
import type { Language } from "@contract/api.ts";
import { useLanguage } from "@/shared/i18n";
import { ease, mix, prefersStill } from "@/shared/lib";

const LASTS = 900;

const write = (number: number, decimals: number, language: Language): string =>
  number.toLocaleString(language === "ms" ? "ms-MY" : "en-GB", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

/** A number that runs to its value, and from the old value to a new one. */
export const CountUp = ({ value, decimals = 0 }: { value: number; decimals?: number }) => {
  const language = useLanguage();
  const place = useRef<HTMLSpanElement>(null);
  const reached = useRef(0);
  useLayoutEffect(() => {
    const element = place.current;
    if (!element || prefersStill()) return;
    const from = reached.current;
    let start = 0;
    let frame = 0;
    const step = (now: number) => {
      start ||= now;
      const part = Math.min(1, (now - start) / LASTS);
      reached.current = mix(from, value, ease(part));
      element.textContent = write(reached.current, decimals, language);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    element.textContent = write(from, decimals, language);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, decimals, language]);
  return <span ref={place}>{write(value, decimals, language)}</span>;
};
