import i18next from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";
import type { Language } from "@contract/api.ts";
import { readStored, store } from "@/shared/lib";

const STORED = "mira-language";
const firstLanguage = (): Language => {
  const stored = readStored<Language>(STORED);
  if (stored === "en" || stored === "ms") return stored;
  return typeof navigator !== "undefined" && /^(ms|id)\b/i.test(navigator.language) ? "ms" : "en";
};

void i18next.use(initReactI18next).init({
  lng: firstLanguage(),
  fallbackLng: "en",
  resources: {},
  initAsync: false,
  // Keys are plain names, so dots and colons in them mean nothing special.
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false }, // React already does this.
  react: { useSuspense: false },
});
document.documentElement.lang = i18next.language;

type Texts = Record<string, string>;
type Key<T> = T extends `${infer Base}_one` | `${infer Base}_other` ? Base : T;
type Values = Record<string, string | number>;
export type Say<K extends string> = (key: K, values?: Values) => string;

/** Malay has one form for every number, so it only needs the "_other" text. */
type Malay<English extends Texts> = Record<Exclude<keyof English, `${string}_one`>, string>;

/**
 * The words of one page or part, in both languages. A text missing in one language stops the build.
 * Gives back a hook, so the words change at once when the language does.
 */
export const defineTexts = <const English extends Texts>(
  name: string,
  { en, ms }: { en: English; ms: Malay<English> },
) => {
  i18next.addResourceBundle("en", name, en);
  i18next.addResourceBundle("ms", name, ms);
  return (): Say<Key<keyof English & string>> => {
    const { t } = useTranslation(name);
    return t as unknown as Say<Key<keyof English & string>>;
  };
};

export const currentLanguage = (): Language => (i18next.language === "ms" ? "ms" : "en");

export const useLanguage = (): Language => {
  const { i18n } = useTranslation();
  return i18n.language === "ms" ? "ms" : "en";
};

export const changeLanguage = (language: Language): void => {
  store(STORED, language);
  document.documentElement.lang = language;
  void i18next.changeLanguage(language);
};
