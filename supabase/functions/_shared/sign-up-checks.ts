import { isStrongPassword } from "./contract/limits.ts";
import { MiraError } from "./check.ts";
import { logAttack } from "./attacks.ts";
import type { Context } from "./serve.ts";

/** Asks a public list of leaked passwords. Only the first 5 characters of a scrambled copy leave Mira. */
const isLeaked = async (password: string): Promise<boolean> => {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
  try {
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return false;
    const line = (await response.text()).split("\n").find((entry) => entry.startsWith(hash.slice(5)));
    return Number(line?.split(":")[1] ?? 0) > 0;
  } catch {
    return false; // The list being down must not stop anyone from signing up.
  }
};

export const checkPassword = async (password: string): Promise<void> => {
  if (!isStrongPassword(password)) throw new MiraError("weak_password", "password");
  if (await isLeaked(password)) throw new MiraError("leaked_password", "password");
};

/** Cloudflare's free robot check. It only runs once TURNSTILE_SECRET_KEY is set. */
export const checkHuman = async (
  context: Context<"anyone">,
  token: string | undefined,
  place: string,
): Promise<void> => {
  const secret = Deno.env.get("TURNSTILE_SECRET_KEY");
  if (!secret) return;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token ?? "");
  form.append("remoteip", context.address);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  if ((await response.json()).success) return;
  await logAttack(context.db, {
    kind: "robot",
    outcome: "stopped",
    address: context.address,
    place,
    caller: context.caller,
  });
  throw new MiraError("robot_check_failed");
};
