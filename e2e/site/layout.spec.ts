import { expect, test } from '@playwright/test';

test('the first Tab stop skips to the content', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('the header spans the content on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/docs');
  const header = page.getByRole('banner');
  const logo = await header.getByRole('link').first().boundingBox();
  const login = await header
    .getByRole('link', { name: 'Log in' })
    .boundingBox();
  expect(logo!.x).toBe(112);
  expect(login!.x + login!.width).toBeCloseTo(1440 - 112, 0);
});

test('the header leads home, to the docs and to the login page', async ({
  page,
}) => {
  await page.goto('/');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'Nudo home' })).toHaveAttribute(
    'href',
    '/'
  );
  await expect(header.getByRole('link', { name: 'Docs' })).toHaveAttribute(
    'href',
    '/docs'
  );
  await expect(header.getByRole('link', { name: 'Log in' })).toHaveAttribute(
    'href',
    '/login'
  );
});

test('the language menu switches the page language and back', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.getByRole('banner').getByText('EN', { exact: true }).click();
  await page.getByRole('link', { name: 'Español' }).click();
  await expect(page).toHaveURL('/es');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Iniciar sesión' })
  ).toBeVisible();

  await page.getByRole('banner').getByText('ES', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Español' })).toHaveAttribute(
    'aria-current',
    'true'
  );
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL('/');
});

test('an unknown address answers 404 and offers a way back', async ({
  page,
}) => {
  const response = await page.goto('/nope');
  expect(response?.status()).toBe(404);
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Home' })).toHaveAttribute(
    'href',
    '/'
  );
  await expect(main.getByRole('link', { name: 'Docs' })).toHaveAttribute(
    'href',
    '/docs'
  );
});

// 640px wide is what a 1280px window shows at 200% zoom.
for (const width of [320, 640]) {
  test(`nothing is cut off sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/', '/es', '/nope']) {
      await page.goto(path);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path
      ).toBeLessThanOrEqual(width);
    }
  });
}

test('no request goes to another origin', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(baseURL!)) foreign.push(request.url());
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(foreign).toEqual([]);
});
