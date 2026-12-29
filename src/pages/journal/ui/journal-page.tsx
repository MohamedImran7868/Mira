import { defineTexts } from "@/shared/i18n";
import { HillBand, Page, Section, Text, Title } from "@/shared/ui";
import { EarlierPages } from "./earlier-pages";
import styles from "./journal-page.module.css";
import { TodaysPage } from "./todays-page";

const useTexts = defineTexts("journal", {
  en: {
    title: "Your journal",
    text: "Write it down and leave it here. Mira never reads it and never answers.",
    earlier: "Earlier pages",
    private: "Only you can open these. Admins can't.",
  },
  ms: {
    title: "Jurnal anda",
    text: "Tulis dan tinggalkan di sini. Mira tidak pernah membacanya dan tidak pernah menjawab.",
    earlier: "Halaman terdahulu",
    private: "Hanya anda boleh membukanya. Pentadbir tidak boleh.",
  },
});

export const JournalPage = () => {
  const t = useTexts();
  return (
    <>
      <HillBand>
        <div className={styles.top}>
          <Title>{t("title")}</Title>
          <Text look="lead">{t("text")}</Text>
        </div>
        <TodaysPage />
      </HillBand>
      <Page>
        <Section title={t("earlier")}>
          <EarlierPages />
          <Text look="muted">{t("private")}</Text>
        </Section>
      </Page>
    </>
  );
};
