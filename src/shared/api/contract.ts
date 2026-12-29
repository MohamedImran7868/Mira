/** The same types, limits and codes the server functions use, so the two can't drift apart. */
export type * from "@contract/api.ts";
export { ERROR_CODES, type ErrorCode, isErrorCode } from "@contract/error-codes.ts";
export { BUILT_IN_HELPLINES } from "@contract/helplines.ts";
export { isStrongPassword, LEGAL_VERSION, LIMITS } from "@contract/limits.ts";
