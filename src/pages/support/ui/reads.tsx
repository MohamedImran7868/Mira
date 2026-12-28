import { type Ref, useState } from "react";
import type { Read, ReadTopic } from "@contract/api.ts";
import { callServer, useServer } from "@/shared/api";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { Button, ButtonAnchor, ChipChoice, Dialog, Loaded, Text } from "@/shared/ui";
import { contactLink } from "../lib/contact-link";
import { Cover } from "./covers";
import styles from "./support-page.module.css";

const useTexts = defineTexts("reads", {
  en: {
    title: "Read and listen",
    show: "Show",
    all: "Everything",
    calm: "A racing mind",
    sleep: "Sleep",
    family: "Family",
    friend: "A friend",
    article: "Article",
    audio: "Audio",
    exercise: "Exercise",
    guide: "Guide",
    helpline: "Helpline",
    none: "Nothing here yet. The helplines above are always open to you.",
    open: "Open {{contact}}",
    breathe: "Breathe with Pip",
  },
  ms: {
    title: "Baca dan dengar",
    show: "Tunjukkan",
    all: "Semua",
    calm: "Fikiran yang laju",
    sleep: "Tidur",
    family: "Keluarga",
    friend: "Kawan",
    article: "Artikel",
    audio: "Audio",
    exercise: "Latihan",
    guide: "Panduan",
    helpline: "Talian bantuan",
    none: "Belum ada apa-apa. Talian bantuan di atas sentiasa ada untuk anda.",
    open: "Buka {{contact}}",
    breathe: "Bernafas bersama Pip",
  },
});

const TOPICS = ["all", "calm", "sleep", "family", "friend"] as const;

type Props = {
  ref: Ref<HTMLElement>;
  topic: ReadTopic | "all";
  onTopic: (topic: ReadTopic | "all") => void;
  onBreathe: () => void;
};

const OpenRead = ({ read, onClose, onBreathe }: { read: Read; onClose: () => void; onBreathe: () => void }) => {
  const t = useTexts();
  const link = contactLink(read.contact);
  return (
    <Dialog
      title={read.title}
      onClose={onClose}
      isWide
      actions={
        <>
          {link && (
            <ButtonAnchor href={link} target="_blank" rel="noopener noreferrer">
              {t("open", { contact: read.contact })}
            </ButtonAnchor>
          )}
          {read.kind === "exercise" && read.topics.includes("calm") && (
            <Button
              variant="quiet"
              onClick={() => {
                onClose();
                onBreathe();
              }}
            >
              {t("breathe")}
            </Button>
          )}
        </>
      }
    >
      <Text look="muted">{t(read.kind)}</Text>
      <p className={styles.body}>{read.body}</p>
      {read.contact && !link && <p>{read.contact}</p>}
    </Dialog>
  );
};

export const Reads = ({ ref, topic, onTopic, onBreathe }: Props) => {
  const t = useTexts();
  const language = useLanguage();
  const query = useServer("site", "reads", { language });
  const [opened, setOpened] = useState<Read | null>(null);
  const open = (read: Read) => {
    setOpened(read);
    // Only a count. When it doesn't arrive, nothing is lost for the reader.
    callServer("site", "opened", { id: read.id }).catch(() => undefined);
  };
  return (
    <section ref={ref} className={styles.reads}>
      <h2 tabIndex={-1}>{t("title")}</h2>
      <ChipChoice
        label={t("show")}
        value={topic}
        options={TOPICS.map((value) => ({ value, label: t(value) }))}
        onChoose={onTopic}
      />
      <Loaded query={query}>
        {(reads) => {
          const shown = reads.filter((read) => topic === "all" || read.topics.includes(topic));
          return shown.length ? (
            <div className={styles.covers}>
              {shown.map((read) => (
                <button key={`${topic}-${read.id}`} type="button" className={styles.cover} onClick={() => open(read)}>
                  <Cover read={read} />
                  <b>{read.title}</b>
                  <small>{t(read.kind)}</small>
                </button>
              ))}
            </div>
          ) : (
            <p className={styles.about}>{t("none")}</p>
          );
        }}
      </Loaded>
      {opened && <OpenRead read={opened} onClose={() => setOpened(null)} onBreathe={onBreathe} />}
    </section>
  );
};
