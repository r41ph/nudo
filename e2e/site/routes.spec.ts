import { expect, test, type APIRequestContext } from '@playwright/test';

const APP = '<div id="root">';

const get = async (request: APIRequestContext, path: string) => {
  const response = await request.get(path, { maxRedirects: 0 });
  return {
    status: response.status(),
    cache: response.headers()['cache-control'],
    location: response.headers()['location'],
    body: await response.text(),
  };
};

for (const path of [
  '/',
  '/docs',
  '/docs/plot-board',
  '/es',
  '/es/docs',
  '/es/docs/plot-board',
]) {
  test(`${path} is a site page that revalidates`, async ({ request }) => {
    const { status, cache, body } = await get(request, path);
    expect(status).toBe(200);
    expect(cache).toBe('no-cache');
    expect(body).not.toContain(APP);
  });
}

for (const path of ['/login', '/register', '/app', '/project/x/plot']) {
  test(`${path} is the app, and revalidates`, async ({ request }) => {
    const { status, cache, body } = await get(request, path);
    expect(status).toBe(200);
    expect(cache).toBe('no-cache');
    expect(body).toContain(APP);
  });
}

for (const [path, text] of [
  ['/nope', 'Page not found'],
  ['/docs/nope', 'Page not found'],
  ['/es/nope', 'Página no encontrada'],
  ['/assets/nope.js', ''],
  ['/_astro/nope.js', ''],
] as const) {
  test(`${path} is a real 404`, async ({ request }) => {
    const { status, body } = await get(request, path);
    expect(status).toBe(404);
    expect(body).toContain(text);
    expect(body).not.toContain(APP);
  });
}

for (const [page, folder] of [
  ['/', '/_astro/'],
  ['/login', '/assets/'],
] as const) {
  test(`files in ${folder} are cached for a year`, async ({ request }) => {
    const { body } = await get(request, page);
    const file = body.match(new RegExp(`${folder}[^"')]+`))![0];
    const { status, cache } = await get(request, file);
    expect(status).toBe(200);
    expect(cache).toBe('public, max-age=31536000, immutable');
  });
}

test('an address with a trailing slash redirects to the one without', async ({
  request,
}) => {
  expect(await get(request, '/docs/plot-board/?a=1')).toMatchObject({
    status: 301,
    location: '/docs/plot-board?a=1',
  });
  expect(await get(request, '/es/')).toMatchObject({
    status: 301,
    location: '/es',
  });
});

test('the trailing-slash redirect cannot be used to leave the site', async ({
  request,
  baseURL,
}) => {
  for (const path of [
    '//example.com/',
    '/%2Fexample.com/',
    '/\\example.com/',
    '/docs%0d%0aX-Injected:1/',
  ]) {
    const response = await request.get(baseURL + path, { maxRedirects: 0 });
    const location = response.headers()['location'] ?? '/';
    expect(new URL(location, baseURL).origin, path).toBe(baseURL);
    expect(response.headers()['x-injected'], path).toBeUndefined();
  }
});
