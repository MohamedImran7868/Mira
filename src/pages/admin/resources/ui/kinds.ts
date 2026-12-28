import type { ReadKind, ReadTopic } from "@contract/api.ts";
import { defineTexts } from "@/shared/i18n";

export const KINDS: ReadKind[] = ["article", "exercise", "guide", "audio", "helpline"];
export const TOPICS: ReadTopic[] = ["calm", "sleep", "family", "friend"];

export const useKindTexts = defineTexts("resource-kinds", {
  en: {
    article: "Article",
    audio: "Audio",
    exercise: "Exercise",
    guide: "Guide",
    helpline: "Helpline",
    calm: "A racing mind",
    sleep: "Sleep",
    family: "Family",
    friend: "A friend",
  },
  ms: {
    article: "Artikel",
    audio: "Audio",
    exercise: "Latihan",
    guide: "Panduan",
    helpline: "Talian bantuan",
    calm: "Fikiran yang laju",
    sleep: "Tidur",
    family: "Keluarga",
    friend: "Kawan",
  },
});
