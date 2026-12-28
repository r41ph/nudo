import type { APIRequestContext } from '@playwright/test';

const SITE = 'https://nudo.ink';

/** Every page of the marketing site, read from its own sitemap. */
export async function getSitePages(
  request: APIRequestContext
): Promise<string[]> {
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => url!.replace(SITE, '') || '/'
  );
}
