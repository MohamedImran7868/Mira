import { type ReactNode, useState } from "react";
import { defineTexts } from "@/shared/i18n";
import { Button } from "@/shared/ui";

const useTexts = defineTexts("strong-words", {
  en: { read: "Strong words. Tap to read" },
  ms: { read: "Kata-kata kasar. Ketik untuk baca" },
});

/** Covers what someone wrote until the admin chooses to read it. */
export const StrongWords = ({ isHidden, children }: { isHidden: boolean; children: ReactNode }) => {
  const t = useTexts();
  const [isOpen, setIsOpen] = useState(false);
  if (!isHidden || isOpen) return <span>{children}</span>;
  return (
    <Button variant="plain" onClick={() => setIsOpen(true)}>
      {t("read")}
    </Button>
  );
};
