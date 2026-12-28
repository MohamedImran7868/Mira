import type { ReactNode } from "react";
import { defineTexts } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import styles from "./bubbles.module.css";
import { ReplyText } from "./reply-text";

const useTexts = defineTexts("bubbles", {
  en: { you: "You said:", mira: "Mira said:", thinking: "Mira is writing" },
  ms: { you: "Anda berkata:", mira: "Mira berkata:", thinking: "Mira sedang menulis" },
});

export const MyBubble = ({ text }: { text: string }) => {
  const t = useTexts();
  return (
    <div className={styles.mine}>
      <span className={styles.who}>{t("you")}</span> {text}
    </div>
  );
};

/** An empty text means Mira is still thinking. */
export const MiraBubble = ({ text, isWriting }: { text: string; isWriting?: boolean }) => {
  const t = useTexts();
  return (
    <div className={cn(styles.mira, isWriting && styles.writing)}>
      {text ? (
        <>
          <span className={styles.who}>{t("mira")}</span>
          <ReplyText text={text} />
        </>
      ) : (
        <span className={styles.dots} role="img" aria-label={t("thinking")}>
          <i />
          <i />
          <i />
        </span>
      )}
    </div>
  );
};

/** Screen readers hear a finished reply once, not every piece of it. */
export const Messages = ({ isBusy, children }: { isBusy: boolean; children: ReactNode }) => (
  <div className={styles.messages} role="log" aria-busy={isBusy}>
    {children}
  </div>
);
