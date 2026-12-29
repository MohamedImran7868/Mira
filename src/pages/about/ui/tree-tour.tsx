import { useEffect, useRef, useState } from "react";
import { usePerson } from "@/shared/auth";
import { PATHS } from "@/shared/config";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { clamp, cn, mix, prefersStill } from "@/shared/lib";
import { Button, ButtonLink, Line, LogoShape } from "@/shared/ui";
import styles from "./tree-tour.module.css";

const useTexts = defineTexts("tree-tour", {
  en: {
    tour: "What the tree means",
    closer: "Look closer at the tree",
    lookCloser: "Look closer",
    whole: "See the whole tree",
    startAgain: "Start again",
    toToday: "Go to Today",
    start: "Start chatting",
    part: "Part {{part}} of 3",
    title0: "Meet the tree",
    text0: "Every part of it means something. Tap the tree to look closer.",
    title1: "The brain",
    text1:
      "Thoughts and feelings are what Mira is for. The light running along the folds is a thought finding its way.",
    note1: "Putting it into words is often how it starts to make sense.",
    title2: "The trunk",
    text2:
      "It holds everything up and carries what the tree needs, even on a windy day. Talking can do the same for you.",
    note2: "When a chatbot isn't enough, the helplines are one tap away.",
    title3: "The leaf",
    text3: "It is small and new. Feeling better often starts small too.",
    note3: "One honest message. One good night. One call to a friend.",
    title4: "Together, they make Mira",
    text4: "A place to say the hard things first, day or night.",
  },
  ms: {
    tour: "Maksud pokok ini",
    closer: "Lihat pokok dengan lebih dekat",
    lookCloser: "Lihat lebih dekat",
    whole: "Lihat seluruh pokok",
    startAgain: "Mula semula",
    toToday: "Ke Hari Ini",
    start: "Mula bersembang",
    part: "Bahagian {{part}} daripada 3",
    title0: "Kenali pokok ini",
    text0: "Setiap bahagiannya membawa maksud. Tekan pokok untuk melihat lebih dekat.",
    title1: "Otak",
    text1:
      "Mira wujud untuk fikiran dan perasaan. Cahaya yang bergerak di sepanjang lipatan ialah fikiran yang mencari jalannya.",
    note1: "Meluahkannya dengan kata-kata sering menjadi permulaan untuk memahaminya.",
    title2: "Batang",
    text2:
      "Ia menyokong semuanya dan membawa apa yang pokok perlukan, walaupun pada hari berangin. Bercakap juga boleh membantu anda begitu.",
    note2: "Apabila chatbot tidak mencukupi, talian bantuan hanya satu tekan sahaja.",
    title3: "Daun",
    text3: "Ia kecil dan baharu. Rasa lebih baik juga sering bermula dengan perkara kecil.",
    note3: "Satu mesej yang jujur. Satu malam yang lena. Satu panggilan kepada kawan.",
    title4: "Bersama-sama, itulah Mira",
    text4: "Tempat untuk meluahkan perkara sukar dahulu, siang atau malam.",
  },
});

/** What the picture shows at each stop: x, y, width and height on the logo's own grid. */
const VIEWS = [
  [-6, -3, 76, 72],
  [9, 3, 46, 43.6],
  [19.5, 43, 25, 23.7],
  [31, 48.5, 21.5, 20.4],
  [-6, -3, 76, 72],
] as const;
type Stop = 0 | 1 | 2 | 3 | 4;
type View = [number, number, number, number];
const TRAVEL_MS = 1_150;

const viewBox = (view: View): string => view.map((value) => value.toFixed(2)).join(" ");

/** Moves the picture's frame, so the drawing stays sharp at any distance. It pulls back a little between close-ups. */
const travel = (svg: SVGSVGElement, now: { view: View }, stop: Stop): (() => void) => {
  const from: View = [...now.view];
  const to = VIEWS[stop];
  const start = performance.now();
  const length = prefersStill() ? 1 : TRAVEL_MS;
  let frame = 0;
  const step = (time: number) => {
    const amount = clamp((time - start) / length);
    const eased = amount < 0.5 ? 4 * amount ** 3 : 1 - (2 - 2 * amount) ** 3 / 2;
    const back = Math.sin(amount * Math.PI) * (from[2] < 60 && to[2] < 60 ? 14 : 0);
    now.view = from.map((value, at) => mix(value, to[at] ?? value, eased) + (at < 2 ? -back / 2 : back)) as View;
    svg.setAttribute("viewBox", viewBox(now.view));
    if (amount < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
};

const HalfOfThought = () => (
  <>
    <path pathLength={1} d="M26 11c-1 5-4 6.500-8.500 6" />
    <path pathLength={1} d="M7.500 27c4-3.500 9-3 11 .5 1.500 3-1 6-4 5" />
    <path pathLength={1} d="M26.500 21.500c-3.500.5-4 4-1.500 6 3 2.500 2.500 6.500-1 7.500-4 1-5 4-3.500 7" />
  </>
);

export const TreeTour = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const { me } = usePerson();
  const [stop, setStop] = useState<Stop>(0);
  const [hasMoved, setHasMoved] = useState(false);
  const picture = useRef<SVGSVGElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const now = useRef<{ view: View }>({ view: [...VIEWS[0]] });

  useEffect(() => (picture.current ? travel(picture.current, now.current, stop) : undefined), [stop]);

  const go = (next: number) => {
    setStop(clamp(next, 0, 4) as Stop);
    setHasMoved(true);
    title.current?.focus({ preventScroll: true });
  };
  const goOn = () => go(stop === 4 ? 0 : stop + 1);
  const isPart = stop === 1 || stop === 2 || stop === 3;
  const note = isPart && t(`note${stop}`);

  return (
    <section className={styles.tour} aria-label={t("tour")}>
      <button
        type="button"
        className={cn(styles.stage, hasMoved && styles.moved)}
        aria-label={t("closer")}
        onClick={goOn}
      >
        <svg ref={picture} viewBox={viewBox([...VIEWS[0]])} aria-hidden="true">
          <g className={styles.tree}>
            <LogoShape />
          </g>
          <g className={cn(styles.thought, (stop === 1 || stop === 4) && styles.shown)}>
            <path pathLength={1} d="M32 46V8" />
            <HalfOfThought />
            <g transform="matrix(-1 0 0 1 64 0)">
              <HalfOfThought />
            </g>
          </g>
          <g className={cn(styles.thought, styles.sap, (stop === 2 || stop === 4) && styles.shown)}>
            <path pathLength={1} d="M30.200 61.500c.7-4 .9-7 .7-10.500" />
            <path pathLength={1} d="M32 62V51" />
            <path pathLength={1} d="M33.800 61.500c-.7-4-.9-7-.7-10.500" />
          </g>
          <g className={cn(styles.leaf, stop === 3 && styles.shown)}>
            <path pathLength={1} d="M36.500 59.800c3-3 6.500-5 11-6" />
            <path
              pathLength={1}
              d="M40 57.200l.6-2.700M43.200 55.400l.9-1.900M40.600 56.900l3 .9M43.800 55.300l2.700.7"
            />
            <circle className={styles.dew} cx="45.5" cy="57" r=".9" />
          </g>
          <g fill="transparent">
            {(
              [
                [1, "M2 2h60v48H2z"],
                [2, "M25 50h11v14H25z"],
                [3, "M36 50h15v13H36z"],
              ] as const
            ).map(([part, d]) => (
              <path
                key={part}
                d={d}
                onClick={(event) => {
                  if (stop !== 0) return;
                  event.stopPropagation();
                  go(part);
                }}
              />
            ))}
          </g>
        </svg>
      </button>
      <div className={styles.tell}>
        <div key={stop} className={cn(styles.words, hasMoved && styles.moved)} role="status">
          <h2 ref={title} tabIndex={-1}>
            {t(`title${stop}`)}
          </h2>
          <p>{t(`text${stop}`)}</p>
          {note && <p className={styles.note}>{note}</p>}
        </div>
        <Line>
          {stop === 4 ? (
            <>
              <ButtonLink viewTransition to={me ? PATHS.today : PATHS.guestChat}>
                {t(me ? "toToday" : "start")}
              </ButtonLink>
              <Button variant="plain" onClick={goOn}>
                {t("startAgain")}
              </Button>
            </>
          ) : (
            <Button onClick={goOn}>{stop === 0 ? t("lookCloser") : stop === 3 ? t("whole") : common("next")}</Button>
          )}
          {isPart && (
            <Button variant="plain" onClick={() => go(stop - 1)}>
              {common("back")}
            </Button>
          )}
        </Line>
        {isPart && (
          <div className={styles.dots} role="img" aria-label={t("part", { part: stop })}>
            {[1, 2, 3].map((part) => (
              <i key={part} className={cn(part === stop && styles.now)} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
