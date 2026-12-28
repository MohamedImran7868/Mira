import { useEffect, useRef, useState } from "react";
import type { FeedbackTopic } from "@contract/api.ts";
import { Pip, type PipControls } from "@/features/companion";
import { LIMITS, useChange, useServer } from "@/shared/api";
import { useMe, useRefreshMe } from "@/shared/auth";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import { cn, formatWhen } from "@/shared/lib";
import {
  Button,
  Chip,
  ChipGroup,
  Failure,
  HillBand,
  Line,
  Text,
  Title,
  toast,
  WritingArea,
  WritingBox,
} from "@/shared/ui";
import styles from "./feedback-page.module.css";

const useTexts = defineTexts("feedback", {
  en: {
    tab: "Feedback",
    title: "How is Mira doing?",
    rating: "Rating",
    star: "{{count}} of 5, {{name}}",
    rate1: "Bad",
    rate2: "Poor",
    rate3: "Fine",
    rate4: "Good",
    rate5: "Great",
    ask: "What should we know?",
    about: "What it's about",
    replies: "The replies",
    speed: "The speed",
    broken: "Something broke",
    idea: "An idea",
    pick: "Tap a star first",
    note: "Admins read this. Your chats are never attached.",
    thanks: "Thank you. An admin will read it.",
    answer: "An answer for you",
    you: "You, {{when}}",
    from: "{{name}}, from the Mira team",
  },
  ms: {
    tab: "Maklum balas",
    title: "Bagaimana prestasi Mira?",
    rating: "Penilaian",
    star: "{{count}} daripada 5, {{name}}",
    rate1: "Teruk",
    rate2: "Lemah",
    rate3: "Sederhana",
    rate4: "Baik",
    rate5: "Hebat",
    ask: "Apa yang perlu kami tahu?",
    about: "Tentang apa",
    replies: "Jawapan",
    speed: "Kelajuan",
    broken: "Ada yang rosak",
    idea: "Satu idea",
    pick: "Tekan satu bintang dahulu",
    note: "Pentadbir membaca ini. Sembang anda tidak pernah disertakan.",
    thanks: "Terima kasih. Pentadbir akan membacanya.",
    answer: "Jawapan untuk anda",
    you: "Anda, {{when}}",
    from: "{{name}}, daripada pasukan Mira",
  },
});

const STARS = [1, 2, 3, 4, 5] as const;
const TOPICS: FeedbackTopic[] = ["replies", "speed", "broken", "idea"];

const Answers = () => {
  const t = useTexts();
  const language = useLanguage();
  const { newAnswers } = useMe();
  const refreshMe = useRefreshMe();
  const { data: answers = [] } = useServer("feedback", "answers", {});
  // Reading them here counts as seen, so the dot on the menu goes away.
  const hasNew = newAnswers > 0 && answers.length > 0;
  useEffect(() => {
    if (hasNew) void refreshMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the answers have arrived
  }, [hasNew]);
  if (!answers.length) return null;
  return (
    <section className={styles.answers}>
      <h2>{t("answer")}</h2>
      {answers.map((answer) => (
        <article key={answer.id}>
          <blockquote>
            {answer.mine}
            <small>{t("you", { when: formatWhen(answer.sentAt, language) })}</small>
          </blockquote>
          <p>{answer.text}</p>
          <Text look="muted">{t("from", { name: answer.from })}</Text>
        </article>
      ))}
    </section>
  );
};

export const FeedbackPage = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const pip = useRef<PipControls>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [topics, setTopics] = useState<FeedbackTopic[]>([]);
  const send = useChange("feedback", "send", {
    onDone: () => {
      setRating(0);
      setText("");
      setTopics([]);
      toast(t("thanks"));
      pip.current?.start("wave", "");
    },
  });
  const onSubmit = () => {
    if (!rating) toast(t("pick"));
    else if (!text.trim()) box.current?.focus();
    else send.mutate({ rating, text: text.trim(), topics });
  };
  return (
    <HillBand isWhole>
      <Title tab={t("tab")}>{t("title")}</Title>
      <WritingBox
        className={styles.write}
        onTop={<Pip ref={pip} place="writing" />}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div className={styles.stars} role="group" aria-label={t("rating")}>
          {STARS.map((star) => (
            <button
              key={star}
              type="button"
              className={cn(star <= rating && styles.lit)}
              aria-pressed={star === rating}
              aria-label={t("star", { count: star, name: t(`rate${star}`) })}
              onClick={() => {
                setRating(star);
                if (star >= 4) pip.current?.start("hop", "");
              }}
            >
              <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
                <path d="m12 2.500 2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8z" />
              </svg>
              <small>{t(`rate${star}`)}</small>
            </button>
          ))}
        </div>
        <WritingArea
          ref={box}
          aria-label={t("ask")}
          placeholder={t("ask")}
          maxLength={LIMITS.feedback}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Failure error={send.error} />
        <Line isSpread>
          <ChipGroup label={t("about")}>
            {TOPICS.map((topic) => (
              <Chip
                key={topic}
                isOn={topics.includes(topic)}
                onClick={() =>
                  setTopics((chosen) =>
                    chosen.includes(topic) ? chosen.filter((each) => each !== topic) : [...chosen, topic],
                  )
                }
              >
                {t(topic)}
              </Chip>
            ))}
          </ChipGroup>
          <Button type="submit" disabled={send.isPending}>
            {common("send")}
          </Button>
        </Line>
      </WritingBox>
      <p className={styles.note}>{t("note")}</p>
      <Answers />
    </HillBand>
  );
};
