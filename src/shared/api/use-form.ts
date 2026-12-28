import { type FormEvent, useState } from "react";
import type { ErrorCode } from "@contract/error-codes.ts";
import { type AppError, toAppError } from "@/shared/errors";

type FieldErrors<Field extends string> = Partial<Record<Field, ErrorCode>>;
type Options<Field extends string> = {
  /** Looks at the form before anything is sent. Only name the fields that are wrong. */
  check?: (values: Record<Field, string>) => FieldErrors<Field>;
  send: (values: Record<Field, string>, form: HTMLFormElement) => Promise<unknown>;
};

/** What every form does the same way: check, send once, and show what went wrong where it went wrong. */
export const useForm = <const Field extends string>(fields: readonly Field[], { check, send }: Options<Field>) => {
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [failure, setFailure] = useState<AppError | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const focusFirst = (form: HTMLFormElement, wrong: FieldErrors<Field>) => {
    const name = fields.find((field) => wrong[field]);
    const box = name && form.elements.namedItem(name);
    if (box instanceof HTMLElement) box.focus();
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = Object.fromEntries(fields.map((field) => [field, String(data.get(field) ?? "")])) as Record<
      Field,
      string
    >;
    const wrong = check?.(values) ?? {};
    setErrors(wrong);
    setFailure(null);
    if (Object.values(wrong).some(Boolean)) {
      focusFirst(form, wrong);
      return;
    }
    setIsSending(true);
    try {
      await send(values, form);
    } catch (error) {
      const found = toAppError(error);
      const field = fields.find((name) => name === found.field);
      if (field) {
        const fromServer = { [field]: found.code } as FieldErrors<Field>;
        setErrors(fromServer);
        focusFirst(form, fromServer);
      } else setFailure(found);
    } finally {
      setIsSending(false);
      setAttempts((count) => count + 1);
    }
  };

  return { onSubmit, errors, failure, isSending, attempts };
};

/** Names the empty ones among these fields. */
export const findEmpty = <Field extends string>(
  values: Record<Field, string>,
  fields: readonly Field[],
): FieldErrors<Field> =>
  Object.fromEntries(
    fields.filter((field) => !values[field].trim()).map((field) => [field, "required"]),
  ) as FieldErrors<Field>;

export const looksLikeEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
