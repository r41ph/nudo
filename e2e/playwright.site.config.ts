import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';
import { API_PORT, API_URL } from './fixtures/auth';

const PORT = 5280;
const ORIGIN = `http://localhost:${PORT}`;
const root = (path: string) =>
  fileURLToPath(new URL(`../${path}`, import.meta.url));
const HTML = '/usr/share/nginx/html';

/**
 * The marketing site's suite, apart from the app's because it needs both
 * production builds behind the production nginx config. That is what decides
 * which paths belong to the site and which to the app.
 */
export default defineConfig({
  testDir: './site',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: ORIGIN,
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'pnpm --filter @nudo/api dev',
      url: `${API_URL}/graphiql`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        API_PORT: String(API_PORT),
        DB_NAME: 'nudo_test',
        FRONTEND_URL: ORIGIN,
      },
    },
    {
      command: [
        'pnpm --filter @nudo/web --filter @nudo/site build',
        [
          'exec docker run --rm --name nudo-site-e2e',
          `-p 127.0.0.1:${PORT}:80`,
          // Without it, SELinux hosts such as Fedora hide the mounted files.
          '--security-opt label=disable',
          `-v ${root('apps/web/nginx.conf')}:/etc/nginx/conf.d/default.conf:ro`,
          `-v ${root('apps/web/dist')}:${HTML}/app:ro`,
          `-v ${root('apps/site/dist')}:${HTML}/site:ro`,
          'nginx:1.29-alpine',
        ].join(' '),
      ].join(' && '),
      url: ORIGIN,
      timeout: 180_000,
      // Playwright's default SIGKILL would leave the container running.
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
      env: { VITE_API_URL: API_URL, ASTRO_TELEMETRY_DISABLED: '1' },
    },
  ],
});
