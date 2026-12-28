import { expect, test } from '@playwright/test';
import { getSitePages } from '../fixtures/site-pages';

const SITE = 'https://nudo.ink';

test('every page describes itself to search engines and shared links', async ({
  page,
  request,
}) => {
  const paths = await getSitePages(request);
  expect(paths).toHaveLength(24);

  const titles = new Set<string>();
  const descriptions = new Set<string>();

  for (const path of paths) {
    await page.goto(path, { waitUntil: 'commit' });
    const head = await page.evaluate(() => {
      const meta = (name: string) =>
        document
          .querySelector(`meta[name="${name}"], meta[property="${name}"]`)
          ?.getAttribute('content');
      return {
        lang: document.documentElement.lang,
        title: document.title,
        description: meta('description'),
        canonical: document
          .querySelector('link[rel=canonical]')
          ?.getAttribute('href'),
        alternates: Object.fromEntries(
          [...document.querySelectorAll('link[rel=alternate]')].map((link) => [
            link.getAttribute('hreflang'),
            link.getAttribute('href'),
          ])
        ),
        ogTitle: meta('og:title'),
        ogDescription: meta('og:description'),
        ogUrl: meta('og:url'),
        ogImage: meta('og:image'),
        card: meta('twitter:card'),
      };
    });

    const english = path.replace(/^\/es(?=\/|$)/, '') || '/';
    const spanish = english === '/' ? '/es' : `/es${english}`;
    const url = (address: string) => SITE + address;

    expect.soft(head, path).toEqual({
      lang: path === spanish ? 'es' : 'en',
      title: expect.stringContaining('Nudo'),
      description: expect.stringMatching(/.{20,}/),
      canonical: url(path),
      alternates: {
        en: url(english),
        es: url(spanish),
        'x-default': url(english),
      },
      ogTitle: head.title,
      ogDescription: head.description,
      ogUrl: url(path),
      ogImage: `${SITE}/og-image.png`,
      card: 'summary_large_image',
    });
    titles.add(head.title);
    descriptions.add(head.description!);
  }

  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
});

test('the share image, sitemap and robots file are served', async ({
  request,
}) => {
  const image = await request.get('/og-image.png');
  expect(image.headers()['content-type']).toBe('image/png');

  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /app');
  expect(robots).toContain('Disallow: /project/');
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap-index.xml`);
  expect((await request.get('/sitemap-index.xml')).ok()).toBe(true);
});

test('the 404 page stays out of search results', async ({ page }) => {
  await page.goto('/nope');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    'noindex'
  );
  await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
});

test('every internal link leads somewhere', async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of await getSitePages(request)) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const found = await page
      .locator('a[href^="/"]')
      .evaluateAll((all) => all.map((link) => link.getAttribute('href')!));
    for (const href of found) links.add(href);
  }

  // The app serves these, and this suite runs the site alone.
  const appRoutes = ['/app', '/login', '/register'];
  for (const href of links) {
    if (appRoutes.includes(href)) continue;
    expect.soft((await request.get(href)).status(), href).toBe(200);
  }
  expect(links.size).toBeGreaterThan(24);
});
