import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Pip } from "@/features/companion";
import { LIMITS, useSiteState } from "@/shared/api";
import { chatPath } from "@/shared/config";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { dayOf, festivalOn } from "@/shared/lib";
import { Button, Chip, ChipGroup, Line, WritingArea, WritingBox } from "@/shared/ui";
import styles from "./today-page.module.css";

const useTexts = defineTexts("first-message", {
  en: {
    ask: "What's on your mind?",
    starters: "Ways to begin",
    festive: "Festive days feel hard",
  },
  ms: {
    ask: "Apa yang anda fikirkan?",
    starters: "Cara untuk mula",
    festive: "Musim perayaan terasa berat",
  },
});

const SHOWN = 3;

/** The chat page sends the message, so the reply shows up there as it is written. */
export const FirstMessage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const language = useLanguage();
  const navigate = useNavigate();
  const site = useSiteState();
  const box = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");

  const isFestive = festivalOn(dayOf(), site) !== null;
  const starters = site.starters.slice(0, isFestive ? SHOWN - 1 : SHOWN).map((starter) => starter.text[language]);
  if (isFestive) starters.push(t("festive"));

  const send = () => {
    if (!message.trim()) {
      box.current?.focus();
      return;
    }
    void navigate(chatPath("new"), { state: { message: message.trim(), clientId: crypto.randomUUID() } });
  };
  return (
    <WritingBox
      className={styles.first}
      onTop={<Pip place="writing" />}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <WritingArea
        ref={box}
        aria-label={t("ask")}
        placeholder={t("ask")}
        maxLength={LIMITS.message}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />
      <Line isSpread>
        <ChipGroup label={t("starters")}>
          {starters.map((text) => (
            <Chip
              key={text}
              onClick={() => {
                setMessage(text);
                box.current?.focus();
              }}
            >
              {text}
            </Chip>
          ))}
        </ChipGroup>
        <Button type="submit">{common("send")}</Button>
      </Line>
    </WritingBox>
  );
};
