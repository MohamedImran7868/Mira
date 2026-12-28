import { useRef, useState } from "react";
import type { Mood } from "@contract/api.ts";
import { Pip, type PipControls } from "@/features/companion";
import { LIMITS, useChange } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { dayOf, formatDay } from "@/shared/lib";
import { Button, Chip, ChipGroup, Failure, MoodPicker, toast } from "@/shared/ui";
import styles from "./journal-page.module.css";

const useTexts = defineTexts("todays-page", {
  en: {
    page: "Today's page",
    start: "Start anywhere.",
    prompts: "Ways to begin",
    felt: "How today felt",
    keep: "Keep this page",
    kept: "Kept. Only you can open it.",
    good: "One good thing today",
    goodLine: "One good thing today was ",
    heavy: "Something heavy",
    heavyLine: "Something heavy I'm carrying is ",
    need: "What I need tomorrow",
    needLine: "Tomorrow I need ",
    letter: "A letter I won't send",
    letterLine: "Dear ",
  },
  ms: {
    page: "Halaman hari ini",
    start: "Mula di mana-mana.",
    prompts: "Cara untuk mula",
    felt: "Bagaimana hari ini",
    keep: "Simpan halaman ini",
    kept: "Disimpan. Hanya anda boleh membukanya.",
    good: "Satu perkara baik hari ini",
    goodLine: "Satu perkara baik hari ini ialah ",
    heavy: "Sesuatu yang berat",
    heavyLine: "Sesuatu yang berat saya tanggung ialah ",
    need: "Apa yang saya perlukan esok",
    needLine: "Esok saya perlukan ",
    letter: "Surat yang tidak akan dihantar",
    letterLine: "Kepada ",
  },
});

const PROMPTS = ["good", "heavy", "need", "letter"] as const;

export const TodaysPage = () => {
  const t = useTexts();
  const language = useLanguage();
  const pip = useRef<PipControls>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const [body, setBody] = useState("");
  const [mood, setMood] = useState<Mood | null>(null);
  const today = dayOf();
  const noteMood = useChange("moods", "save", { refresh: [["moods"]] });
  const save = useChange("journal", "save", {
    refresh: [["journal"]],
    onDone: (_, saved) => {
      if (saved.mood) noteMood.mutate({ day: today, mood: saved.mood });
      setBody("");
      setMood(null);
      toast(t("kept"));
      pip.current?.start("hop", "");
    },
  });
  return (
    <form
      className={styles.paper}
      onSubmit={(event) => {
        event.preventDefault();
        if (body.trim()) save.mutate({ body: body.trim(), mood });
        else box.current?.focus();
      }}
    >
      <div className={styles.pip}>
        <Pip ref={pip} place="writing" />
      </div>
      <b>{formatDay(today, language, { weekday: "long", day: "numeric", month: "long" })}</b>
      <textarea
        ref={box}
        rows={5}
        aria-label={t("page")}
        placeholder={t("start")}
        maxLength={LIMITS.journalPage}
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      <ChipGroup label={t("prompts")}>
        {PROMPTS.map((prompt) => (
          <Chip
            key={prompt}
            onClick={() => {
              setBody((before) => (before.trim() ? `${before.trimEnd()}\n\n` : "") + t(`${prompt}Line`));
              box.current?.focus();
            }}
          >
            {t(prompt)}
          </Chip>
        ))}
      </ChipGroup>
      <Failure error={save.error} />
      <div className={styles.finish}>
        <MoodPicker label={t("felt")} value={mood} onPick={(next) => setMood(next === mood ? null : next)} />
        <Button type="submit" disabled={save.isPending}>
          {t("keep")}
        </Button>
      </div>
    </form>
  );
};
