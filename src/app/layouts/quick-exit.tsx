import { forgetGuestChat } from "@/features/chat-messages";
import { defineTexts } from "@/shared/i18n";
import { readPreferences } from "@/shared/preferences";
import { Icon } from "@/shared/ui";
import styles from "./header.module.css";

const useTexts = defineTexts("quick-exit", {
  en: { name: "Quick exit", about: "Hide Mira now" },
  ms: { name: "Keluar segera", about: "Sembunyikan Mira sekarang" },
});

const PLACES = {
  weather: "https://www.met.gov.my/",
  news: "https://www.bernama.com/",
  search: "https://www.google.com/",
};
const LEFT = "mira-left";

const leave = (): void => {
  // Empty first, because the next site can take a moment to load.
  document.documentElement.style.visibility = "hidden";
  document.title = "";
  forgetGuestChat();
  try {
    sessionStorage.setItem(LEFT, "1");
  } catch {
    // Then the back button can reopen Mira. The page itself is still gone.
  }
  location.replace(PLACES[readPreferences().quickExit]);
};

/** After a quick exit, the back button leads out again. Opening Mira's address normally works. */
export const goBackOut = (): boolean => {
  const hasLeft = () => {
    try {
      return sessionStorage.getItem(LEFT) === "1";
    } catch {
      return false;
    }
  };
  addEventListener("pageshow", (event) => {
    if (event.persisted && hasLeft()) leave();
  });
  if (!hasLeft()) return false;
  const [visit] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  if (visit?.type === "back_forward") {
    leave();
    return true;
  }
  sessionStorage.removeItem(LEFT);
  return false;
};

export const QuickExit = () => {
  const t = useTexts();
  return (
    <button type="button" className={styles.exit} onClick={leave} title={t("about")} aria-label={t("name")}>
      <Icon name="exit" />
      <span>{t("name")}</span>
    </button>
  );
};
