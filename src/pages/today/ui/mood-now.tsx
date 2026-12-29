import type { Mood } from "@contract/api.ts";
import { useChange } from "@/shared/api";
import { useErrorText } from "@/shared/errors";
import { defineTexts } from "@/shared/i18n";
import { dayOf } from "@/shared/lib";
import { MoodPicker } from "@/shared/ui";
import styles from "./today-page.module.css";

const useTexts = defineTexts("mood-now", {
  en: {
    ask: "How are you right now?",
    after1: "Good to hear.",
    after2: "Okay is okay.",
    after3: "Noted. Be easy on yourself.",
    after4: "Noted. Want to write about it?",
    after5: "That's a lot. I'm here.",
  },
  ms: {
    ask: "Apa khabar anda sekarang?",
    after1: "Baguslah.",
    after2: "Biasa pun tidak mengapa.",
    after3: "Dicatat. Berlembutlah dengan diri sendiri.",
    after4: "Dicatat. Mahu tulis tentangnya?",
    after5: "Berat rasanya. Saya di sini.",
  },
});

export const MoodNow = () => {
  const t = useTexts();
  const errorText = useErrorText();
  const save = useChange("moods", "save", { refresh: [["moods"]] });
  // What was tapped shows at once. If saving fails, the line says so and the face lets go.
  const picked: Mood | null = save.isError ? null : (save.variables?.mood ?? null);
  return (
    <div className={styles.now}>
      <b role="status">{save.error ? errorText(save.error.code) : t(picked ? `after${picked}` : "ask")}</b>
      <MoodPicker label={t("ask")} value={picked} onPick={(mood) => save.mutate({ day: dayOf(), mood })} />
    </div>
  );
};
