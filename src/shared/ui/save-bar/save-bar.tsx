import { useCommonTexts } from "@/shared/i18n";
import { Button } from "../button";
import styles from "./save-bar.module.css";

/** Shows up only when something has changed. Put it inside the form it saves. */
export const SaveBar = ({ isShown, isSaving, onUndo }: { isShown: boolean; isSaving: boolean; onUndo: () => void }) => {
  const t = useCommonTexts();
  if (!isShown) return null;
  return (
    <div className={styles.bar} role="status">
      <span>{t("unsaved")}</span>
      <Button variant="plain" onClick={onUndo}>
        {t("undo")}
      </Button>
      <Button type="submit" disabled={isSaving}>
        {t("save")}
      </Button>
    </div>
  );
};
