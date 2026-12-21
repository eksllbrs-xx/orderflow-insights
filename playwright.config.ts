import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests in a real browser against the real stack: nginx, the dashboard, OrderFlow and MySQL
 * with demo data (docker compose --profile demo up). Nothing is mocked.
 *
 *   E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm run e2e                        (Chromium, Firefox, WebKit)
 *   E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... npm run e2e -- --project=chromium  (one browser)
 */
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false, // one shared database and one sign-in rate limit
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8081',
    trace: 'off',
    screenshot: 'only-on-failure',
    timezoneId: 'America/New_York', // a browser far from Manila: dates must still follow the shop's time zone
    locale: 'en-US',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Only for machines with a pre-installed Chromium (e.g. a sandbox); CI installs Playwright's own.
        launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
      },
    },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } }, // Safari's engine
  ],
})
