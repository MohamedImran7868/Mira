import { type KeyboardEvent, type ReactNode, useEffect, useRef } from "react";
import { LIMITS } from "@/shared/api";
import type { AppError } from "@/shared/errors";
import { defineTexts, useCommonTexts } from "@/shared/i18n";
import { Button, Failure } from "@/shared/ui";
import styles from "./message-box.module.css";

const useTexts = defineTexts("message-box", {
  en: { message: "Message", write: "Write a message" },
  ms: { message: "Mesej", write: "Tulis mesej" },
});

type Props = {
  value: string;
  onChange: (text: string) => void;
  onSend: (text: string) => void;
  isBusy: boolean;
  failure: AppError | null;
  /** Always beside an error, so help is never further away than the problem. */
  help: ReactNode;
  /** Pip walks along the top edge. */
  onTop: ReactNode;
};

/** On a keyboard Enter sends. On a phone it starts a new line, like in every phone chat. */
const hasKeyboard = () => matchMedia("(hover: hover) and (pointer: fine)").matches;

export const MessageBox = ({ value, onChange, onSend, isBusy, failure, help, onTop }: Props) => {
  const t = useTexts();
  const common = useCommonTexts();
  const box = useRef<HTMLTextAreaElement>(null);
  const send = () => {
    if (!isBusy && value.trim()) onSend(value.trim());
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || !hasKeyboard()) return;
    event.preventDefault();
    send();
  };
  useEffect(() => {
    // The box grows with the words, up to a limit in the styles.
    const area = box.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${area.scrollHeight}px`;
  }, [value]);

  return (
    <div className={styles.place}>
      <div className={styles.top}>{onTop}</div>
      {failure && (
        <div className={styles.failure}>
          <Failure error={failure} />
          {help}
        </div>
      )}
      <form
        className={styles.box}
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <textarea
          ref={box}
          rows={1}
          name="message"
          aria-label={t("message")}
          placeholder={t("write")}
          maxLength={LIMITS.message}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <Button type="submit" disabled={isBusy}>
          {common("send")}
        </Button>
      </form>
    </div>
  );
};
