import { defineConfig } from "vitest/config";

// Needs Docker and the local Supabase: npx supabase start
export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ["*.test.ts"],
    globalSetup: "./start-server.ts",
    // The tests share one database, and some change the settings for everyone.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
