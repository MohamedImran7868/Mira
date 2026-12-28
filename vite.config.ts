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
  server: { port: 5173, strictPort: true },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "tests/unit/**/*.test.ts"],
    setupFiles: "./tests/unit/setup.ts",
  },
});
