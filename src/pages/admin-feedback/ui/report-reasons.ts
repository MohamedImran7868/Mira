import type { ReportReason } from "@contract/api.ts";
import { defineTexts } from "@/shared/i18n";

export const REASONS: ReportReason[] = ["misunderstood", "cold", "wrong", "harmful"];

/** The reasons as an admin reads them. */
export const useReasonTexts = defineTexts("report-reasons", {
  en: {
    misunderstood: "Misunderstood me",
    cold: "Sounded cold",
    wrong: "Wrong facts",
    harmful: "Harmful",
  },
  ms: {
    misunderstood: "Salah faham",
    cold: "Kedengaran dingin",
    wrong: "Fakta salah",
    harmful: "Berbahaya",
  },
});
