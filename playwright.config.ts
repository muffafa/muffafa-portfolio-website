import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;
const MOCK_RESEND_PORT = 3211; // keep in sync with e2e/fixtures.ts
const baseURL = `http://127.0.0.1:${PORT}`;

/**
 * End-to-end tests run against a production build.
 *
 * The site is started with Cloudflare's "always passes" Turnstile test keys and
 * with Resend pointed at a local mock server (e2e/mock-resend-server.mjs), so
 * the contact form can be tested end to end without sending real email.
 * Servers are never reused, so a dev server with real keys is never hit.
 */
export default defineConfig({
  testDir: "./e2e",
  // Redirect pages wait 5s and the contact form waits for Turnstile.
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // One retry locally: headless WebKit occasionally drops a smooth scroll under
  // load. Retried tests are still reported as "flaky".
  retries: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 7"] } },
    { name: "mobile-safari", use: { ...devices["iPhone 15"] } },
  ],
  webServer: [
    {
      command: "node e2e/mock-resend-server.mjs",
      url: `http://127.0.0.1:${MOCK_RESEND_PORT}/health`,
      env: { MOCK_RESEND_PORT: String(MOCK_RESEND_PORT) },
      reuseExistingServer: false,
    },
    {
      command: `pnpm build && pnpm start -H 127.0.0.1 -p ${PORT}`,
      url: baseURL,
      timeout: 300_000,
      reuseExistingServer: false,
      env: {
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
        TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
        RESEND_API_KEY: "re_e2e_dummy_key",
        RESEND_BASE_URL: `http://127.0.0.1:${MOCK_RESEND_PORT}`,
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});
