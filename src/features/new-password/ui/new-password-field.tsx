import type { ErrorCode } from "@contract/error-codes.ts";
import { isStrongPassword, LIMITS } from "@/shared/api";
import { defineTexts } from "@/shared/i18n";
import { TextField } from "@/shared/ui";

const useTexts = defineTexts("new-password-field", {
  en: { password: "Password", newPassword: "New password", hint: "8 or more characters" },
  ms: { password: "Kata laluan", newPassword: "Kata laluan baharu", hint: "8 aksara atau lebih" },
});

/** The same rule wherever someone picks a password. */
export const checkNewPassword = (password: string): ErrorCode | undefined => {
  if (!password) return "required";
  return isStrongPassword(password) ? undefined : "weak_password";
};

type Props = { error?: ErrorCode; isReplacing?: boolean };

export const NewPasswordField = ({ error, isReplacing }: Props) => {
  const t = useTexts();
  return (
    <TextField
      label={t(isReplacing ? "newPassword" : "password")}
      hint={t("hint")}
      name="password"
      type="password"
      autoComplete="new-password"
      minLength={LIMITS.password.min}
      maxLength={LIMITS.password.max}
      error={error}
    />
  );
};
