import { afterEach, vi } from "vitest";

vi.stubEnv("VITE_SUPABASE_URL", "http://mira.test");
vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "test-key");

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
