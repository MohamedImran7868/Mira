import { AuthClient } from "@supabase/auth-js";
import { ENV } from "@/shared/config";

/** Keeps the name the site used before, so people who were signed in stay signed in. */
const storageKey = `sb-${ENV.supabaseUrl.replace(/^https?:\/\//, "").split(".")[0]}-auth-token`;

/** Only sign-in talks to Supabase directly. Everything else goes through Mira's server functions. */
export const authClient = new AuthClient({
  url: `${ENV.supabaseUrl}/auth/v1`,
  headers: { apikey: ENV.supabaseKey, Authorization: `Bearer ${ENV.supabaseKey}` },
  storageKey,
  persistSession: true,
  autoRefreshToken: true,
  detectSessionInUrl: true,
  flowType: "implicit",
});
