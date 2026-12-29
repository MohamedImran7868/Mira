import { type AuthError } from "@supabase/auth-js";
import { authClient } from "@/shared/api";
import { AppError } from "@/shared/errors";

const toCodeError = (error: AuthError): AppError => {
  if (error.code === "mfa_verification_failed" || error.code === "mfa_verification_rejected") {
    return new AppError("wrong_code", "code");
  }
  return new AppError(error.status === 429 ? "too_many_tries" : "unknown");
};

export type PhoneSetup = { factorId: string; link: string; secret: string };

/** Begins connecting a code app. Nothing changes until the first code is entered. */
export const startPhoneSetup = async (): Promise<PhoneSetup> => {
  const { data: factors } = await authClient.mfa.listFactors();
  // An attempt that was never finished would block a new one.
  for (const factor of factors?.all ?? []) {
    if (factor.status === "unverified") await authClient.mfa.unenroll({ factorId: factor.id });
  }
  const { data, error } = await authClient.mfa.enroll({ factorType: "totp", issuer: "Mira" });
  if (error) throw toCodeError(error);
  return { factorId: data.id, link: data.totp.uri, secret: data.totp.secret };
};

/** Checks a code from the phone, for the first time or at sign-in. */
export const enterPhoneCode = async (code: string, factorId?: string): Promise<void> => {
  const { data } = factorId ? { data: null } : await authClient.mfa.listFactors();
  const id = factorId ?? data?.totp[0]?.id;
  if (!id) throw new AppError("code_needed");
  const { error } = await authClient.mfa.challengeAndVerify({ factorId: id, code });
  if (error) throw toCodeError(error);
};
