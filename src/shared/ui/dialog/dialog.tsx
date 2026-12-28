import { type ReactNode, useEffect, useId, useRef } from "react";
import { useCommonTexts } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { Button } from "../button";
import styles from "./dialog.module.css";

type Props = {
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** The buttons at the bottom. A Close button is always added. */
  actions?: ReactNode;
  closeLabel?: string;
  isWide?: boolean;
};

/** Render it to open it. The browser keeps the focus inside and gives it back afterwards. */
export const Dialog = ({ title, onClose, children, actions, closeLabel, isWide }: Props) => {
  const t = useCommonTexts();
  const box = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = box.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={box}
      className={cn(styles.dialog, isWide && styles.wide)}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === box.current && onClose()}
    >
      <div className={styles.inside}>
        <h2 id={titleId}>{title}</h2>
        {children}
        <div className={styles.actions}>
          {actions}
          <Button variant="plain" onClick={onClose}>
            {closeLabel ?? t("close")}
          </Button>
        </div>
      </div>
    </dialog>
  );
};
