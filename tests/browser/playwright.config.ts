import { defineConfig, devices } from "@playwright/test";
import { PUBLIC_KEY, SERVER } from "../server/people";

const SITE = "http://localhost:5173";
const root = `${import.meta.dirname}/../..`;

// Needs Docker and the local Supabase: npx supabase start
export default defineConfig({
  testDir: ".",
  outputDir: `${root}/test-results`,
  // The settings are the same for everyone, so tests that change them would disturb the others.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never", outputFolder: `${root}/playwright-report` }]]
    : "list",
  expect: { timeout: 10_000 },
  use: {
    baseURL: SITE,
    locale: "en-GB",
    timezoneId: "Asia/Kuala_Lumpur",
    trace: process.env.CI ? "on-first-retry" : "off",
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "bash tests/server/start.sh",
      cwd: root,
      url: `${SERVER}/auth/v1/health`,
      ignoreHTTPSErrors: true,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "npm run build && npm run preview -- --port 5173 --strictPort",
      cwd: root,
      url: SITE,
      timeout: 180_000,
      env: { VITE_SUPABASE_URL: SERVER, VITE_SUPABASE_PUBLISHABLE_KEY: PUBLIC_KEY, VITE_TURNSTILE_SITE_KEY: "" },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
