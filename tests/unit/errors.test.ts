import { describe, expect, it } from "vitest";
import { ERROR_CODES, isErrorCode } from "@contract/error-codes.ts";
import { ERROR_TEXTS } from "@/shared/errors/messages";

describe.each(["en", "ms"] as const)("error texts in %s", (language) => {
  it.each(ERROR_CODES)("has its own sentence for %s", (code) => {
    const text = ERROR_TEXTS[language][code];
    expect(text).toMatch(/^[A-Z].+\.$/);
    expect(Object.values(ERROR_TEXTS[language]).filter((other) => other === text)).toHaveLength(1);
  });
});

it("is translated, not copied", () => {
  for (const code of ERROR_CODES) expect(ERROR_TEXTS.ms[code]).not.toBe(ERROR_TEXTS.en[code]);
});

it("knows its own codes only", () => {
  expect(isErrorCode("daily_limit")).toBe(true);
  expect(isErrorCode("toString")).toBe(false);
});
