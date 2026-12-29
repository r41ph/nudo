import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { getSitePages } from '../fixtures/site-pages';

for (const width of [1440, 390]) {
  test(`no page has accessibility violations at ${width}px`, async ({
    page,
    request,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height: 900 });
    for (const path of [...(await getSitePages(request)), '/nope']) {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect
        .soft(
          violations.map(({ id, nodes }) => ({
            id,
            targets: nodes.map(({ target }) => target.join(' ')),
          })),
          path
        )
        .toEqual([]);
    }
  });
}

test('the open menus have no accessibility violations', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/docs/plot-board');
  await page.getByText('All topics').click();
  await page.getByRole('banner').getByText('EN', { exact: true }).click();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
});
