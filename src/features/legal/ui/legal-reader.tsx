import { useState } from "react";
import { ENV } from "@/shared/config";
import { defineTexts, useLanguage } from "@/shared/i18n";
import { ButtonAnchor, ChipChoice, Dialog } from "@/shared/ui";
import { type LegalDocument, PDF_NAMES } from "../model/documents";
import { LegalText } from "./legal-text";
import styles from "./legal-text.module.css";

const useTexts = defineTexts("legal-reader", {
  en: { privacy: "Privacy notice", terms: "Terms of use", download: "Download as PDF", language: "Language" },
  ms: { privacy: "Notis privasi", terms: "Terma penggunaan", download: "Muat turun PDF", language: "Bahasa" },
});

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ms", label: "Bahasa Melayu" },
] as const;

/** The language of the document, which can differ from the site's. */
export const useLegalLanguage = () => {
  const site = useLanguage();
  const [chosen, choose] = useState<typeof site | null>(null);
  const t = useTexts();
  const language = chosen ?? site;
  const picker = <ChipChoice label={t("language")} value={language} options={LANGUAGES} onChoose={choose} />;
  return { language, picker };
};

export const DownloadLegal = ({ language, variant }: { language: "en" | "ms"; variant?: "main" | "plain" }) => {
  const t = useTexts();
  const file = PDF_NAMES[language];
  return (
    <ButtonAnchor variant={variant} href={`${ENV.basePath}legal/${file}`} download={file}>
      {t("download")}
    </ButtonAnchor>
  );
};

/** Opens one document over the form, so nothing typed is lost. */
export const LegalReader = ({ document, onClose }: { document: LegalDocument; onClose: () => void }) => {
  const t = useTexts();
  const { language, picker } = useLegalLanguage();
  return (
    <Dialog
      title={t(document)}
      onClose={onClose}
      isWide
      actions={<DownloadLegal language={language} variant="plain" />}
    >
      {picker}
      <div className={styles.scroll} tabIndex={0}>
        <LegalText document={document} language={language} />
      </div>
    </Dialog>
  );
};
