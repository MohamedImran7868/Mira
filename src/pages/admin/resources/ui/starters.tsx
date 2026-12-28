import { useQueryClient } from "@tanstack/react-query";
import { callServer, findEmpty, LIMITS, useChange, useForm, useServer } from "@/shared/api";
import { defineTexts, useCommonTexts, useLanguage } from "@/shared/i18n";
import {
  Button,
  Columns,
  Failure,
  FieldPair,
  Fields,
  IconButton,
  Loaded,
  PlainRow,
  Rows,
  Section,
  Text,
  TextField,
  toast,
} from "@/shared/ui";
import styles from "./admin-resources-page.module.css";

const useTexts = defineTexts("starters", {
  en: {
    title: "Ways to begin",
    about: "Each one is a tap away for people who don't know how to begin.",
    removeThis: "Remove “{{text}}”",
    exampleEn: "I miss someone",
    exampleMs: "Saya rindu seseorang",
    added: "Added to Today",
    preview: "How Today shows them",
    mind: "What's on your mind?",
    none: "No chat starters yet.",
  },
  ms: {
    title: "Cara untuk bermula",
    about: "Setiap satu hanya seketik jauhnya untuk orang yang tidak tahu bagaimana mahu bermula.",
    removeThis: "Buang “{{text}}”",
    exampleEn: "I miss someone",
    exampleMs: "Saya rindu seseorang",
    added: "Ditambah ke Hari Ini",
    preview: "Cara Hari Ini menunjukkannya",
    mind: "Apa yang anda fikirkan?",
    none: "Belum ada pembuka bicara.",
  },
});

const AddStarter = () => {
  const t = useTexts();
  const common = useCommonTexts();
  const client = useQueryClient();
  const form = useForm(["en", "ms"], {
    check: (values) => findEmpty(values, ["en", "ms"]),
    send: async ({ en, ms }, element) => {
      await callServer("admin-resources", "addStarter", { text: { en: en.trim(), ms: ms.trim() } });
      element.reset();
      await client.invalidateQueries({ queryKey: ["site", "state"] });
      toast(t("added"));
    },
  });
  return (
    <form onSubmit={form.onSubmit} noValidate>
      <Fields>
        <FieldPair>
          <TextField
            name="en"
            lang="en"
            label={common("english")}
            maxLength={LIMITS.starter}
            placeholder={t("exampleEn")}
            error={form.errors.en}
          />
          <TextField
            name="ms"
            lang="ms"
            label={common("malay")}
            maxLength={LIMITS.starter}
            placeholder={t("exampleMs")}
            error={form.errors.ms}
          />
        </FieldPair>
        <Failure error={form.failure} />
        <div>
          <Button type="submit" disabled={form.isSending}>
            {common("add")}
          </Button>
        </div>
      </Fields>
    </form>
  );
};

/** The short lines on Today that open a chat with one tap. */
export const Starters = () => {
  const t = useTexts();
  const language = useLanguage();
  const query = useServer("site", "state", {});
  const remove = useChange("admin-resources", "removeStarter", { refresh: [["site", "state"]] });
  return (
    <Loaded query={query}>
      {({ starters }) => (
        <Columns>
          <Section title={t("title")}>
            <Text look="muted">{t("about")}</Text>
            <div className={styles.starters}>
              {starters.length ? (
                <Rows>
                  {starters.map(({ id, text }) => (
                    <PlainRow key={id} title={text.en} note={text.ms}>
                      <IconButton
                        icon="cross"
                        name={t("removeThis", { text: text[language] })}
                        disabled={remove.isPending}
                        onClick={() => remove.mutate({ id })}
                      />
                    </PlainRow>
                  ))}
                </Rows>
              ) : (
                <p>{t("none")}</p>
              )}
            </div>
            <Failure error={remove.error} />
            <AddStarter />
          </Section>
          <Section title={t("preview")}>
            <div className={styles.preview} aria-hidden="true">
              <p>{t("mind")}</p>
              {starters.map(({ id, text }) => (
                <span key={id}>{text[language]}</span>
              ))}
            </div>
          </Section>
        </Columns>
      )}
    </Loaded>
  );
};
