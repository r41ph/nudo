import { defineConfig, devices } from '@playwright/test';

const PORT = 5280;

/**
 * The marketing site, against its production build. Separate from the app's
 * config so that neither suite waits for the other's servers and builds.
 */
export default defineConfig({
  testDir: './site',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  webServer: {
    command: `pnpm --filter @nudo/site build && pnpm --filter @nudo/site preview --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
