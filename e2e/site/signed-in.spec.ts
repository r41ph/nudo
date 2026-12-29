import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

// Read from the app's source, so that renaming the key there fails here.
const appAuth = readFileSync(
  new URL('../../apps/web/src/shared/lib/auth.ts', import.meta.url),
  'utf8'
);
const TOKEN_KEY = /TOKEN_KEY = '([^']+)'/.exec(appAuth)![1]!;

for (const [path, logIn, open] of [
  ['/', 'Log in', 'Open Nudo'],
  ['/docs', 'Log in', 'Open Nudo'],
  ['/docs/plot-board', 'Log in', 'Open Nudo'],
  ['/es', 'Iniciar sesión', 'Abrir Nudo'],
  ['/nope', 'Log in', 'Open Nudo'],
] as const) {
  test(`a signed-in visitor on ${path} stays there and can open Nudo`, async ({
    page,
  }) => {
    await page.addInitScript(
      (key) => localStorage.setItem(key, 'a-token'),
      TOKEN_KEY
    );
    await page.goto(path);
    await expect(page).toHaveURL(path);
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: open })).toHaveAttribute(
      'href',
      '/app'
    );
    await expect(header.getByRole('link', { name: logIn })).toHaveCount(0);
  });
}

test('the button is right before the header is first painted', async ({
  page,
}) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, 'a-token');
    const seen: boolean[] = [];
    Object.assign(window, { seen });
    // Frames only run once the stylesheet has loaded, as painting does.
    const look = () => {
      const link = document.querySelector('header a[href="/login"]');
      if (link) seen.push(link.checkVisibility());
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, TOKEN_KEY);
  await page.goto('/', { waitUntil: 'networkidle' });
  const seen = await page.evaluate(
    () => (window as unknown as { seen: boolean[] }).seen
  );
  expect(seen.length).toBeGreaterThan(0);
  expect(seen).not.toContain(true);
});

test('blocked storage counts as signed out', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Log in' })
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the header shows Log in', async ({ page }) => {
    await page.goto('/');
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Open Nudo' })).toHaveCount(
      0
    );
  });
});
