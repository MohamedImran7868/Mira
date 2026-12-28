import type { ErrorCode } from "@contract/error-codes.ts";
import { defineTexts } from "@/shared/i18n";
import { TextField } from "@/shared/ui";
import styles from "./phone-setup.module.css";

const useTexts = defineTexts("code-field", { en: { code: "Code" }, ms: { code: "Kod" } });

export const checkCode = ({ code }: { code: string }): { code?: ErrorCode } => {
  if (!code.trim()) return { code: "required" };
  return /^\d{6}$/.test(code.trim()) ? {} : { code: "not_valid" };
};

export const CodeField = ({ error }: { error?: ErrorCode }) => {
  const t = useTexts();
  return (
    <TextField
      label={t("code")}
      name="code"
      className={styles.six}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6}"
      maxLength={6}
      required
      error={error}
    />
  );
};
