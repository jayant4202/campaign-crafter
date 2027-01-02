import { defineConfig, devices } from "@playwright/test";

// Runs against `wrangler dev` with a fresh local D1: the real Worker, headers, database and runtime.
const PORT = Number(process.env.E2E_PORT) || 8816; // another project may be using 8816
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 20_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"] } },
    { name: "mobile-safari", use: { ...devices["iPhone 14"] } },
  ],
  webServer: { command: "npm run dev:e2e", url: `http://localhost:${PORT}/api/health`, reuseExistingServer: !process.env.CI, timeout: 180_000, env: { WRANGLER_SEND_METRICS: "false" } },
});
