import { expect, test, type Page } from '@playwright/test';

const GUIDE = '/docs/outline';
const NAME = 'A chapter being dragged to a new position in the outline';

const isPaused = (page: Page) =>
  page.locator('video').evaluate((video: HTMLVideoElement) => video.paused);

function clipRequests(page: Page) {
  const urls: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.mp4')) urls.push(request.url());
  });
  return urls;
}

test('a clip plays in view, stops out of view, and loads only when needed', async ({
  page,
}) => {
  const requests = clipRequests(page);
  await page.goto(GUIDE, { waitUntil: 'networkidle' });
  expect(requests).toEqual([]);

  await page.locator('video').scrollIntoViewIfNeeded();
  await expect.poll(() => isPaused(page)).toBe(false);
  expect(requests.length).toBeGreaterThan(0);

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => isPaused(page)).toBe(true);
});

test('a paused clip stays paused when it comes back into view', async ({
  page,
}) => {
  await page.goto(GUIDE);
  await page.locator('video').scrollIntoViewIfNeeded();
  const pause = page.getByRole('button', { name: `Pause: ${NAME}` });
  await expect(pause).toBeVisible();
  const box = await pause.boundingBox();
  expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(24);

  await pause.click();
  await expect(
    page.getByRole('button', { name: `Play: ${NAME}` })
  ).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('video')).not.toBeInViewport();
  await page.locator('video').scrollIntoViewIfNeeded();
  await expect(page.locator('video')).toBeInViewport({ ratio: 0.6 });
  expect(await isPaused(page)).toBe(true);

  await page.getByRole('button', { name: `Play: ${NAME}` }).click();
  await expect.poll(() => isPaused(page)).toBe(false);
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('a clip waits for its button', async ({ page }) => {
    const requests = clipRequests(page);
    await page.goto(GUIDE);
    await page.locator('video').scrollIntoViewIfNeeded();
    const play = page.getByRole('button', { name: `Play: ${NAME}` });
    await expect(play).toBeVisible();
    await expect(page.locator('video')).toBeInViewport({ ratio: 0.6 });
    expect(await isPaused(page)).toBe(true);
    expect(requests).toEqual([]);

    await play.click();
    await expect.poll(() => isPaused(page)).toBe(false);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('a clip has the browser controls', async ({ page }) => {
    await page.goto(GUIDE);
    await expect(page.locator('video[controls]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: NAME })).toHaveCount(0);
  });
});
