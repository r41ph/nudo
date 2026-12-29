import { expect, test } from '@playwright/test';

test('the sidebar lists every guide and marks the open one', async ({
  page,
}) => {
  await page.goto('/docs/plot-board');
  const sidebar = page.getByRole('navigation', { name: 'Docs' });
  await expect(sidebar.getByRole('link')).toHaveText([
    'Docs home',
    'Getting started',
    'Projects',
    'The outline',
    'Writing and focus mode',
    'Customise your toolbar',
    'Details and notes',
    'Comments and suggestions',
    'The plot board',
    'Characters',
    'Invite your editor',
  ]);
  await expect(sidebar.locator('[aria-current="page"]')).toHaveText(
    'The plot board'
  );
});

test('on a phone the list of guides opens from All topics', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/docs/plot-board');
  const link = page.getByRole('link', { name: 'Getting started' });
  await expect(link).toBeHidden();
  await page.getByText('All topics').click();
  await link.click();
  await expect(page).toHaveURL('/docs/getting-started');
});

test('Next walks through every guide in the sidebar order', async ({
  page,
}) => {
  await page.goto('/docs');
  const sidebar = page.getByRole('navigation', { name: 'Docs' });
  const order = await sidebar
    .getByRole('link')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));

  await page.goto(order[1]!);
  const pager = page.getByRole('navigation', { name: 'Previous and next' });
  await expect(pager.getByRole('link', { name: /^Previous/ })).toHaveAttribute(
    'href',
    '/docs'
  );
  for (const next of order.slice(2)) {
    await pager.getByRole('link', { name: /^Next/ }).click();
    await expect(page).toHaveURL(next!);
  }
  await expect(pager.getByRole('link', { name: /^Next/ })).toHaveCount(0);
});

test('only unfinished guides carry the badge', async ({ page }) => {
  const badge = page.getByRole('main').getByText('In development', {
    exact: true,
  });
  await page.goto('/docs/characters');
  await expect(badge).toBeVisible();
  await page.goto('/docs/outline');
  await expect(badge).toHaveCount(0);
});

test('a section can be linked', async ({ page }) => {
  await page.goto('/docs/plot-board#move-a-scene');
  await expect(
    page.getByRole('heading', { name: 'Move a scene' })
  ).toBeInViewport();
});

test('the docs home leads to each guide', async ({ page }) => {
  await page.goto('/docs');
  const main = page.getByRole('main');
  for (const slug of [
    'getting-started',
    'projects',
    'outline',
    'writing',
    'toolbar',
    'details',
    'comments',
    'plot-board',
    'characters',
    'editors',
  ]) {
    await expect(main.locator(`a[href="/docs/${slug}"]`), slug).toHaveCount(1);
  }
});

test('on a phone the plot board scrolls sideways from the keyboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/docs/plot-board');
  const board = page.getByRole('region', { name: /plot board/i });
  await board.focus();
  await page.keyboard.press('ArrowRight');
  await expect
    .poll(() => board.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
});
