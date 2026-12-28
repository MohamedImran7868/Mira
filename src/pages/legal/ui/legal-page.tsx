import { DownloadLegal, LegalText, useLegalLanguage } from "@/features/legal";
import { defineTexts } from "@/shared/i18n";
import { Line, Page, Title } from "@/shared/ui";
import styles from "./legal-page.module.css";

const useTexts = defineTexts("legal-page", {
  en: { title: "Privacy and terms" },
  ms: { title: "Privasi dan terma" },
});

export const LegalPage = () => {
  const t = useTexts();
  const { language, picker } = useLegalLanguage();
  return (
    <Page width="medium">
      <Title>{t("title")}</Title>
      <div className={styles.tools}>
        <Line isSpread>
          {picker}
          <DownloadLegal language={language} />
        </Line>
      </div>
      <LegalText document="privacy" language={language} />
      <hr className={styles.between} />
      <LegalText document="terms" language={language} />
    </Page>
  );
};
