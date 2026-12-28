import type { ErrorCode } from "@contract/error-codes.ts";

/** A failure with a code the site has words for. */
export class AppError extends Error {
  readonly code: ErrorCode;
  /** The box on the form it belongs to, if any. */
  readonly field?: string;

  constructor(code: ErrorCode, field?: string) {
    super(code);
    this.code = code;
    this.field = field;
  }
}

export const toAppError = (error: unknown): AppError => {
  if (error instanceof AppError) return error;
  console.error(error);
  return new AppError("unknown");
};
