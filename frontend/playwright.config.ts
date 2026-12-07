import { defineConfig, devices } from "@playwright/test";

/**
 * Browser tests for PCEA Connect (e2e/).
 *
 * They need the backend and the frontend running, with demo churches loaded:
 *  1. Backend on http://localhost:8090 (see the README or docs/ROADMAP_TO_PRODUCTION.md).
 *  2. `npm run seed` once per fresh backend.
 *  3. The frontend on http://localhost:3000, ideally the production build:
 *     NEXT_PUBLIC_DEMO_MODE=false npm run build && npm start
 *  4. `npx playwright install chromium` once, then `npm run test:e2e`.
 *
 * E2E_BASE_URL changes the frontend address. PW_CHROMIUM_PATH points at an
 * already installed Chromium instead of Playwright's own download.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1, // each test registers a fresh user; keep runs serial
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1280, height: 800 },
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
