import { useCommonTexts } from "@/shared/i18n";
import { openHelp } from "../model/help-dialog";
import styles from "./help-button.module.css";

export const HelpButton = () => {
  const t = useCommonTexts();
  return (
    <button type="button" className={styles.button} onClick={openHelp}>
      {t("getHelp")}
    </button>
  );
};
