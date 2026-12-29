import type { ActionName, FunctionName, InputOf, OutputOf } from "@contract/api.ts";
import { isErrorCode } from "@contract/error-codes.ts";
import { ENV } from "@/shared/config";
import { AppError } from "@/shared/errors";
import { authClient } from "./auth-client";

const LONGEST_WAIT = 20_000;

/** Sends one request to a server function. Every failure comes out as an AppError with a known code. */
export const requestServer = async (
  name: FunctionName | "talk",
  body: Record<string, unknown>,
  signal: AbortSignal = AbortSignal.timeout(LONGEST_WAIT),
): Promise<Response> => {
  const { data } = await authClient.getSession();
  let response: Response;
  try {
    response = await fetch(`${ENV.supabaseUrl}/functions/v1/${name}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: ENV.supabaseKey,
        Authorization: `Bearer ${data.session?.access_token ?? ENV.supabaseKey}`,
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if ((error as Error).name === "TimeoutError") throw new AppError("timed_out");
    throw new AppError(navigator.onLine ? "unknown" : "offline");
  }
  if (response.ok) return response;
  const refusal = await response.json().catch(() => null);
  throw new AppError(isErrorCode(refusal?.code) ? refusal.code : "unknown", refusal?.field);
};

export const callServer = async <F extends FunctionName, A extends ActionName<F>>(
  name: F,
  action: A,
  input: InputOf<F, A>,
): Promise<OutputOf<F, A>> => {
  const response = await requestServer(name, { ...(input as Record<string, unknown>), action });
  return (await response.json()) as OutputOf<F, A>;
};
