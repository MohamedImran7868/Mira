import { type Ref, useEffect, useImperativeHandle, useRef } from "react";
import { defineTexts } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { usePreferences } from "@/shared/preferences";
import { createPip, type PipControls, type PipPlace, type PipWords } from "../lib/pip";
import styles from "./pip.module.css";
import { PipDrawing } from "./pip-drawing";

const useTexts = defineTexts("pip", {
  en: {
    name: "Pip, Mira's mascot. Say hello",
    hello: "Hello!",
    seeYou: "Nice to see you.",
    goodPart: "Shh, good part.",
    here: "I'm here.",
    takeTime: "Hi! Take your time.",
    pickUp: "You can pick me up, you know.",
    whee: "Whee!",
    again: "Again?",
    nice: "Mmm, that's nice.",
    breatheIn: "Breathe in...",
    breatheOut: "and out.",
  },
  ms: {
    name: "Pip, maskot Mira. Tegur Pip",
    hello: "Hai!",
    seeYou: "Gembira jumpa anda.",
    goodPart: "Syy, bahagian menarik.",
    here: "Saya di sini.",
    takeTime: "Hai! Ambil masa anda.",
    pickUp: "Anda boleh angkat saya, tau.",
    whee: "Yeay!",
    again: "Sekali lagi?",
    nice: "Mmm, seronoknya.",
    breatheIn: "Tarik nafas...",
    breatheOut: "dan hembus.",
  },
});

const WORDS: (keyof PipWords)[] = [
  "hello",
  "seeYou",
  "goodPart",
  "here",
  "takeTime",
  "pickUp",
  "whee",
  "again",
  "nice",
  "breatheIn",
  "breatheOut",
];

type Props = { place: PipPlace; ref?: Ref<PipControls>; isQuiet?: boolean };

const LivingPip = ({ place, ref, isQuiet = false }: Props) => {
  const t = useTexts();
  const button = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const pip = useRef<ReturnType<typeof createPip> | null>(null);
  const words = useRef<PipWords | null>(null);

  useEffect(() => {
    words.current = Object.fromEntries(WORDS.map((key) => [key, t(key)])) as PipWords;
  }, [t]);

  useEffect(() => {
    if (!button.current || !bubble.current) return;
    const alive = createPip({
      button: button.current,
      bubble: bubble.current,
      place,
      words: () => words.current as PipWords,
    });
    pip.current = alive;
    return () => {
      alive.stop();
      pip.current = null;
    };
  }, [place]);
  useEffect(() => pip.current?.beQuiet(isQuiet), [isQuiet]);

  useImperativeHandle(ref, () => ({
    start: (...args) => pip.current?.start(...args),
    ask: (...args) => pip.current?.ask(...args),
    hide: (...args) => pip.current?.hide(...args),
    follow: (...args) => pip.current?.follow(...args),
    beQuiet: (...args) => pip.current?.beQuiet(...args),
  }));

  return (
    <div className={cn(styles.perch, styles[place])}>
      <button
        ref={button}
        type="button"
        className={styles.pip}
        aria-label={t("name")}
        onClick={() => pip.current?.poke()}
      >
        <PipDrawing />
      </button>
      <div ref={bubble} className={styles.bubble} role="status" />
    </div>
  );
};

/** Shows nothing for people who turned Pip off. */
export const Pip = (props: Props) => (usePreferences().pip ? <LivingPip {...props} /> : null);
