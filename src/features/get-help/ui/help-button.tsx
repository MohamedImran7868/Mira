import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { openHelp } from "../model/help-dialog";
import styles from "./help-button.module.css";

const useTexts = defineTexts("help-button", { en: { short: "Get help" }, ms: { short: "Bantuan" } });

/** On a small phone it says less, so it never gets cut off. */
export const HelpButton = () => {
  const t = useTexts();
  const common = useCommonTexts();
  return (
    <button type="button" className={styles.button} aria-label={common("getHelp")} onClick={openHelp}>
      <span className={styles.whole}>{common("getHelp")}</span>
      <span className={styles.short}>{t("short")}</span>
    </button>
  );
};
