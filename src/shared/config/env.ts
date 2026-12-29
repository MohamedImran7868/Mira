/** Settings that come from the hosting, listed in .env.example. */
export const ENV = {
  supabaseUrl: String(import.meta.env.VITE_SUPABASE_URL ?? "").replace(/\/+$/, ""),
  supabaseKey: String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ""),
  /** Empty until the robot check is set up. */
  robotCheckKey: String(import.meta.env.VITE_TURNSTILE_SITE_KEY ?? ""),
  basePath: import.meta.env.BASE_URL,
};
