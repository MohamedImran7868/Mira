import { useEffect, useRef, useState } from "react";
import type { ErrorCode } from "@contract/error-codes.ts";
import { defineTexts } from "@/shared/i18n";
import { cn } from "@/shared/lib";
import { FieldFrame } from "@/shared/ui";
import styles from "./code-field.module.css";

const useTexts = defineTexts("code-field", { en: { code: "Code" }, ms: { code: "Kod" } });

const LENGTH = 6;
const PLACES = Array.from({ length: LENGTH }, (_, index) => index);

export const checkCode = ({ code }: { code: string }): { code?: ErrorCode } => {
  if (!code.trim()) return { code: "required" };
  return /^\d{6}$/.test(code.trim()) ? {} : { code: "not_valid" };
};

type Props = { error?: ErrorCode; isBusy: boolean; hasFocus?: boolean };

/**
 * Six places to look at, one real box underneath, so pasting and filling in from the phone keep working.
 * The sixth number sends the form.
 */
export const CodeField = ({ error, isBusy, hasFocus }: Props) => {
  const t = useTexts();
  const [code, setCode] = useState("");
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (code.length === LENGTH) box.current?.form?.requestSubmit();
  }, [code]);
  useEffect(() => {
    if (hasFocus) box.current?.focus({ preventScroll: true });
  }, [hasFocus]);

  // A code that was wrong is no use any more, so the next one starts empty.
  const [wasBusy, setWasBusy] = useState(isBusy);
  if (wasBusy !== isBusy) {
    setWasBusy(isBusy);
    if (!isBusy && error) setCode("");
  }

  return (
    <FieldFrame
      label={t("code")}
      error={error}
      box={({ className: _, ...rest }) => (
        <div className={cn(styles.code, isBusy && styles.isBusy, error && !code && styles.isWrong)}>
          <input
            {...rest}
            ref={box}
            type="text"
            name="code"
            className={styles.box}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            required
            readOnly={isBusy}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, LENGTH))}
          />
          {PLACES.map((place) => (
            <i
              key={place}
              aria-hidden="true"
              className={cn(place === Math.min(code.length, LENGTH - 1) && styles.next)}
            >
              {code[place] && <b>{code[place]}</b>}
            </i>
          ))}
        </div>
      )}
    />
  );
};
