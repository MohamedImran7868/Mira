/** The one checker for every request. A wrong type, a long text or a field nobody asked for is refused here. */
import type { ErrorCode } from "./contract/error-codes.ts";

/** A failure the person can be told about. The field says which box on the form it belongs to. */
export class MiraError extends Error {
  constructor(readonly code: ErrorCode, readonly field?: string) {
    super(code);
  }
}

export type Check<T> = (value: unknown, field: string) => T;
export type Shape = Record<string, Check<unknown>>;
export type Checked<S extends Shape> = { [K in keyof S]: ReturnType<S[K]> };

const refuse = (code: ErrorCode, field: string): never => {
  throw new MiraError(code, field);
};

export const text = (max: number, { min = 1, keepSpaces = false } = {}): Check<string> => (value, field) => {
  if (typeof value !== "string") return refuse(value === undefined || value === null ? "required" : "not_valid", field);
  const clean = keepSpaces ? value : value.trim();
  if (clean.length < min) return refuse("required", field);
  if (clean.length > max) return refuse("too_long", field);
  // Postgres can't store this character, and nobody types it by hand.
  if (clean.includes("\u0000")) return refuse("not_valid", field);
  return clean;
};

export const optionalText = (max: number): Check<string> => text(max, { min: 0 });

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const id: Check<string> = (value, field) =>
  typeof value === "string" && UUID.test(value) ? value : refuse("not_valid", field);

export const email: Check<string> = (value, field) => {
  const address = text(254)(value, field).toLowerCase();
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(address) ? address : refuse("not_valid", field);
};

export const bool: Check<boolean> = (value, field) =>
  typeof value === "boolean" ? value : refuse("not_valid", field);

export const whole = (min: number, max: number): Check<number> => (value, field) =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max
    ? value
    : refuse("not_valid", field);

export const oneOf = <const T extends string | number>(options: readonly T[]): Check<T> => (value, field) =>
  options.find((option) => option === value) ?? refuse("not_valid", field);

export const list = <T>(check: Check<T>, max: number): Check<T[]> => (value, field) => {
  if (!Array.isArray(value)) return refuse("not_valid", field);
  if (value.length > max) return refuse("too_long", field);
  return value.map((item) => check(item, field));
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const day: Check<string> = (value, field) =>
  typeof value === "string" && DAY.test(value) && !Number.isNaN(Date.parse(value)) ? value : refuse("not_valid", field);

export const optional = <T>(check: Check<T>): Check<T | undefined> => (value, field) =>
  value === undefined ? undefined : check(value, field);

export const nullable = <T>(check: Check<T>): Check<T | null> => (value, field) =>
  value === null ? null : check(value, field);

export const object = <S extends Shape>(shape: S): Check<Checked<S>> => (value, field) => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return refuse("not_valid", field);
  const extra = Object.keys(value).find((key) => !(key in shape));
  if (extra) return refuse("not_valid", extra);
  const fields = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(shape).map(([key, check]) => [key, check(fields[key], key)]),
  ) as Checked<S>;
};

export const inBoth = (max: number, min = 0) => object({ en: text(max, { min }), ms: text(max, { min }) });
export const language = oneOf(["en", "ms"]);
export const pageNumber = whole(1, 100_000);
