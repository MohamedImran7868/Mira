import type { Language } from "@contract/api.ts";
import privacyEn from "../content/privacy.en.md?raw";
import privacyMs from "../content/privacy.ms.md?raw";
import termsEn from "../content/terms.en.md?raw";
import termsMs from "../content/terms.ms.md?raw";

export type LegalDocument = "privacy" | "terms";
export const DOCUMENTS: Record<Language, Record<LegalDocument, string>> = {
  en: { privacy: privacyEn, terms: termsEn },
  ms: { privacy: privacyMs, terms: termsMs },
};

/** Made from the same texts by `npm run legal`. */
export const PDF_NAMES: Record<Language, string> = {
  en: "Mira-privacy-and-terms.pdf",
  ms: "Mira-privasi-dan-terma.pdf",
};
