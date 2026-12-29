import { type RefObject, useRef, useState } from "react";
import type { ReadTopic } from "@contract/api.ts";
import type { PipControls } from "@/features/companion";
import { defineTexts } from "@/shared/i18n";
import { prefersStill } from "@/shared/lib";
import { HillBand, Icon, type IconName, Page, Text, Title } from "@/shared/ui";
import { useBreath } from "../model/use-breath";
import { BreathingCircle } from "./breathing-circle";
import { Helplines } from "./helplines";
import { Reads } from "./reads";
import { SupportCardPart } from "./support-card";
import styles from "./support-page.module.css";

const useTexts = defineTexts("support", {
  en: {
    tab: "Support",
    title: "You don't have to sit with it alone",
    text: "Real people you can call, a slow breath with Pip, and things to read.",
    danger: "In immediate danger, call now",
    ask: "What would help right now?",
    talk: "Talking to someone",
    calm: "Slowing down",
    sleep: "Getting to sleep",
    friend: "Helping a friend",
  },
  ms: {
    tab: "Sokongan",
    title: "Anda tidak perlu menanggungnya sendirian",
    text: "Orang sebenar untuk dihubungi, nafas perlahan bersama Pip, dan bahan bacaan.",
    danger: "Dalam bahaya sekarang, hubungi",
    ask: "Apa yang boleh membantu sekarang?",
    talk: "Bercakap dengan seseorang",
    calm: "Bertenang seketika",
    sleep: "Mudah tidur",
    friend: "Membantu kawan",
  },
});

const NEEDS: { need: "talk" | "calm" | "sleep" | "friend"; icon: IconName }[] = [
  { need: "talk", icon: "talk" },
  { need: "calm", icon: "wind" },
  { need: "sleep", icon: "night" },
  { need: "friend", icon: "friends" },
];

const goTo = (place: HTMLElement | null) => {
  place?.scrollIntoView({ behavior: prefersStill() ? "auto" : "smooth" });
  place?.querySelector("h2")?.focus({ preventScroll: true });
};

export const SupportPage = () => {
  const t = useTexts();
  const lines = useRef<HTMLElement>(null);
  const reads = useRef<HTMLElement>(null);
  const circle = useRef<HTMLDivElement>(null);
  const pip = useRef<PipControls>(null);
  const breath = useBreath(circle, pip);
  const [topic, setTopic] = useState<ReadTopic | "all">("all");

  const showCircle = (minutes: number) => {
    circle.current?.scrollIntoView({ behavior: prefersStill() ? "auto" : "smooth", block: "center" });
    breath.start(minutes);
  };
  const help = (need: (typeof NEEDS)[number]["need"]) => {
    if (need === "talk") goTo(lines.current);
    else if (need === "calm") showCircle(1);
    else {
      setTopic(need);
      goTo(reads.current);
    }
  };
  return (
    <>
      <HillBand>
        <div className={styles.top}>
          <div>
            <Title tab={t("tab")} className={styles.title}>
              {t("title")}
            </Title>
            <Text look="lead">{t("text")}</Text>
            <a className={styles.emergency} href="tel:999">
              <b>999</b>
              {t("danger")}
            </a>
            <h2 className={styles.ask}>{t("ask")}</h2>
            <div className={styles.needs}>
              {NEEDS.map(({ need, icon }) => (
                <button key={need} type="button" onClick={() => help(need)}>
                  <span>
                    <Icon name={icon} size={26} />
                  </span>
                  {t(need)}
                </button>
              ))}
            </div>
          </div>
          <BreathingCircle circle={circle} pip={pip as RefObject<PipControls>} breath={breath} />
        </div>
      </HillBand>
      <Page>
        <Helplines ref={lines} />
        <SupportCardPart />
        <Reads ref={reads} topic={topic} onTopic={setTopic} onBreathe={() => showCircle(2)} />
      </Page>
    </>
  );
};
