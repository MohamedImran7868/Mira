import type { AppError } from "@/shared/errors";
import { useErrorText } from "@/shared/errors";
import { useCommonTexts } from "@/shared/i18n";
import { Button } from "../button";
import styles from "./failure.module.css";

/** Says what went wrong and what to do next. Shows nothing without an error. */
export const Failure = ({ error, onRetry }: { error?: AppError | null; onRetry?: () => void }) => {
  const errorText = useErrorText();
  const t = useCommonTexts();
  if (!error) return null;
  return (
    <div className={styles.failure} role="alert">
      <p>{errorText(error.code)}</p>
      {onRetry && (
        <Button variant="plain" onClick={onRetry}>
          {t("tryAgain")}
        </Button>
      )}
    </div>
  );
};
