import type { ErrorCode } from "@contract/error-codes.ts";
import { useLanguage } from "@/shared/i18n";
import { ERROR_TEXTS } from "./messages";

export const useErrorText = (): ((code: ErrorCode) => string) => {
  const language = useLanguage();
  return (code) => ERROR_TEXTS[language][code];
};
