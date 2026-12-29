import { expect, test } from '@playwright/test';

const DRAWING =
  'A tangle of three coloured threads opens into three clear lines: setup, confrontation and resolution';
const STAGES = ['Setup', 'Confrontation', 'Resolution'];

test('Start writing leads to the register form, and there is a way in for returning writers', async ({
  page,
}) => {
  await page.goto('/');
  const start = page.getByRole('link', { name: 'Start writing' });
  await expect(start).toHaveCount(2);
  for (const link of await start.all()) {
    await expect(link).toHaveAttribute('href', '/register');
  }
  await expect(
    page.getByRole('link', { name: 'I have an account' })
  ).toHaveAttribute('href', '/login');
});

test('the Spanish words are marked as Spanish', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main em[lang="es"]')).toHaveText([
    'planteamiento',
    'nudo',
    'desenlace',
    'nudo',
  ]);
});

for (const width of [320, 390, 768, 1440]) {
  test(`the hero drawing is described once and its stages are readable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('img', { name: DRAWING })).toHaveCount(1);

    const boxes = await Promise.all(
      STAGES.map((stage) =>
        page.getByRole('main').getByText(stage, { exact: true }).boundingBox()
      )
    );
    const [first, second, third] = boxes.map((box) => box!);
    expect(first!.x).toBeGreaterThanOrEqual(0);
    expect(third!.x + third!.width).toBeLessThanOrEqual(width);
    if (width <= 700) {
      expect(first!.x + first!.width).toBeLessThan(second!.x);
      expect(second!.x + second!.width).toBeLessThan(third!.x);
    } else {
      // Where the three threads end, as shares of the drawing's height.
      const drawing = (await page
        .getByRole('img', { name: DRAWING })
        .boundingBox())!;
      for (const [index, share] of [0.27, 0.5, 0.73].entries()) {
        const box = boxes[index]!;
        const middle = (box.y + box.height / 2 - drawing.y) / drawing.height;
        expect(middle).toBeCloseTo(share, 1);
      }
    }
  });
}

test('the longer Spanish stage names fit under the drawing at 320px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/es');
  const boxes = await Promise.all(
    ['Planteamiento', 'Nudo', 'Desenlace'].map((stage) =>
      page
        .getByRole('main')
        .getByRole('listitem')
        .filter({ hasText: new RegExp(`^${stage}$`) })
        .boundingBox()
    )
  );
  const [first, second, third] = boxes.map((box) => box!);
  expect(first!.x).toBeGreaterThanOrEqual(0);
  expect(first!.x + first!.width).toBeLessThan(second!.x);
  expect(second!.x + second!.width).toBeLessThan(third!.x);
  expect(third!.x + third!.width).toBeLessThanOrEqual(320);
});

test('the home page stays within its budgets', async ({ page }) => {
  const clips: string[] = [];
  const scripts: Promise<number>[] = [];
  page.on('response', (response) => {
    if (response.url().endsWith('.mp4')) clips.push(response.url());
    if (response.request().resourceType() === 'script') {
      scripts.push(response.body().then((body) => body.length));
    }
  });
  await page.addInitScript(() => {
    const shifts = { total: 0 };
    Object.assign(window, { shifts });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        shifts.total += (entry as unknown as { value: number }).value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });

  await page.goto('/', { waitUntil: 'networkidle' });
  expect(clips).toEqual([]);

  const inline = await page
    .locator('script:not([src])')
    .evaluateAll((all) => all.map((script) => script.textContent!.length));
  const bytes = [...(await Promise.all(scripts)), ...inline];
  expect(bytes.reduce((sum, size) => sum + size, 0)).toBeLessThan(10_000);

  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(50);
  }
  const shift = await page.evaluate(
    () => (window as unknown as { shifts: { total: number } }).shifts.total
  );
  expect(shift).toBeLessThan(0.1);
});
