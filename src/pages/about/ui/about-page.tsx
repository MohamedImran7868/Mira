import { defineTexts } from "@/shared/i18n";
import { HillBand, Page, Section, Text, Title } from "@/shared/ui";
import styles from "./about-page.module.css";
import { TreeTour } from "./tree-tour";

const useTexts = defineTexts("about", {
  en: {
    title: "Why Mira exists",
    text: "Some things are hard to say to someone you know. Mira is a place to say them first.",
    quote: "“Anything human is mentionable, and anything mentionable is manageable.”",
    by: "Margaret McFarland, child psychologist",
    is: "What Mira is",
    isText: "A chatbot that listens and answers in English or Bahasa Melayu, day or night.",
    isNot: "What Mira isn't",
    isNotText: "A counsellor. It can get things wrong. For real help, use Get help now on any page.",
  },
  ms: {
    title: "Mengapa Mira wujud",
    text: "Ada perkara yang sukar diluahkan kepada orang yang anda kenal. Mira ialah tempat untuk meluahkannya dahulu.",
    quote:
      "“Apa sahaja yang manusiawi boleh diluahkan, dan apa sahaja yang boleh diluahkan boleh diuruskan.” (terjemahan)",
    by: "Margaret McFarland, ahli psikologi kanak-kanak",
    is: "Apa itu Mira",
    isText: "Chatbot yang mendengar dan menjawab dalam bahasa Inggeris atau Bahasa Melayu, siang atau malam.",
    isNot: "Apa yang bukan Mira",
    isNotText: "Kaunselor. Mira boleh tersilap. Untuk bantuan sebenar, tekan Dapatkan bantuan di mana-mana halaman.",
  },
});

export const AboutPage = () => {
  const t = useTexts();
  return (
    <>
      <HillBand>
        <Title>{t("title")}</Title>
        <p className={styles.lead}>{t("text")}</p>
      </HillBand>
      <Page>
        <TreeTour />
        <figure className={styles.quote}>
          <blockquote>{t("quote")}</blockquote>
          <figcaption>{t("by")}</figcaption>
        </figure>
        <div className={styles.both}>
          <Section title={t("is")}>
            <Text>{t("isText")}</Text>
          </Section>
          <Section title={t("isNot")}>
            <Text>{t("isNotText")}</Text>
          </Section>
        </div>
      </Page>
    </>
  );
};
