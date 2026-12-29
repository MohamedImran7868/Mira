import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  plugins: [react()],
  // Set VITE_BASE_PATH only when the site isn't at the root of its address.
  base: process.env.VITE_BASE_PATH || "/",
  resolve: {
    alias: { "@contract": path("./supabase/functions/_shared/contract"), "@": path("./src") },
  },
  build: {
    rolldownOptions: {
      output: {
        // The libraries change less often than Mira, so browsers keep them between releases.
        codeSplitting: {
          groups: [
            { name: "libraries", test: /node_modules\/(react|react-dom|react-router|scheduler|@tanstack|i18next)\// },
          ],
        },
      },
    },
  },
  server: { port: 5173, strictPort: true },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "tests/unit/**/*.test.ts"],
    setupFiles: "./tests/unit/setup.ts",
  },
});
