import { expect, type Page } from '@playwright/test';
import { COINS } from '@proofofcalm/content';
import { offerOfWeek } from '../lib/counts/fields';
import { test } from './support';

// The lines of ADR-0045's preview checklist (Risks 1 and 2, the deviations) that only a deployment can
// answer: Vercel's 404 and the clean-URL 308, the function seeing the requested path, the CDN bound on
// the prices, what deployment protection does to the worker, and the preview's languages with the device's default. Everything else on the checklist is
// asserted by csp.spec.ts, pwa.spec.ts, site.spec.ts, prices.spec.ts and csp-report.spec.ts, which
// run against the deployment in the same dispatch (the preview-checks job of
// .github/workflows/lighthouse-vercel.yml). The local
// suite skips this file: without BASE_URL there is no deployment to ask.

const deployment = process.env.BASE_URL ?? '';
// biome-ignore lint/suspicious/noSkippedTests: a runtime skip while the run has no deployment to ask, not a disabled test
test.skip(deployment === '', 'runs against a deployment only');

const record = (type: string, description: string) => {
  test.info().annotations.push({ type, description });
  console.log(`${type}: ${description}`);
};

test('an unknown path answers 404 with the prerendered not-found page', async ({ request }) => {
  const response = await request.get('/unknown-path');
  expect(response.status()).toBe(404);
  expect(await response.text()).toContain('Nothing here');
});

// The route under /pt answers before the build's files (ADR-0045, Deviations of 2026-12-30): a wrong address has the
// page in Portuguese, and every address that exists answers as before, the price page through its middleware included.
test('an unknown path under /pt/ answers 404 in Portuguese, and the Portuguese pages answer 200', async ({
  request,
}) => {
  const wrong = await request.get('/pt/nada-aqui');
  expect(wrong.status()).toBe(404);
  expect(wrong.headers()['x-robots-tag']).toBe('noindex, nofollow');
  expect(await wrong.text()).toContain('Aqui não há nada');
  for (const path of ['/pt/record', '/pt/termos', '/pt/risco', '/pt/price']) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text(), path).not.toContain('Aqui não há nada');
  }
  expect((await request.head('/pt/price')).status(), 'HEAD /pt/price').toBe(200);
});

test('each app answers with its own document, and a trailing slash answers 308 to the clean URL', async ({
  request,
}) => {
  const documents = { '/planner': false, '/today': false, '/app': true, '/app/holdings': true };
  for (const [path, isNew] of Object.entries(documents)) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect((await response.text()).includes('is being built here'), path).toBe(isNew);
  }
  // The 308 answers before the header rules (ADR-0045, the deviation of 2026-10-17): the headers it
  // does carry are recorded, only the status and the location are asserted.
  const redirect = await request.get('/terms/', { maxRedirects: 0 });
  expect(redirect.status()).toBe(308);
  expect(redirect.headers().location).toMatch(/\/terms$/);
  record('308 headers', Object.keys(redirect.headers()).sort().join(', '));
});

// S24 (ADR-0045, Deviations recorded on 2026-12-30): the deployment's answer has a browser ask for the page again on
// every visit. The copies the worker keeps for offline are offline.spec.ts's.
test('a site page is asked for again on every visit', async ({ request }) => {
  const response = await request.get('/risk');
  expect(response.status()).toBe(200);
  const cacheControl = response.headers()['cache-control'];
  record('the Cache-Control of /risk', String(cacheControl));
  expect(cacheControl).toContain('max-age=0');
  expect(cacheControl).toContain('must-revalidate');
});

test('a public page under /en/ answers at its nested clean URL, out of search until the switch', async ({
  request,
}) => {
  // dist/en/learn/risk-honestly.html, served by cleanUrls (ADR-0045, Deviations of 2026-11-15).
  const response = await request.get('/en/learn/risk-honestly');
  expect(response.status()).toBe(200);
  expect(response.headers()['x-robots-tag']).toBe('noindex, nofollow');
  expect(await response.text()).toContain('Risk honestly');
});

// Another site's link preview may load the picture. Two header rules of vercel.json name this header for it, and only a
// deployment shows which one Vercel sends and that it sends one (docs/SECURITY.md §4).
test('/og.png answers Cross-Origin-Resource-Policy: cross-origin, once and alone', async ({ request }) => {
  const policies = async (path: string) =>
    (await request.get(path))
      .headersArray()
      .filter(({ name }) => name.toLowerCase() === 'cross-origin-resource-policy')
      .map(({ value }) => value);
  expect(await policies('/og.png')).toEqual(['cross-origin']);
  expect(await policies('/favicon.svg')).toEqual(['same-origin']);
});

// K3 (#680): with the publish switch's `display` on, the reference closes are static files the host serves with
// `max-age=0, must-revalidate`, so a published refresh reaches the reader at the next read (vercel.json's header
// rule for /data/prices/; docs/SECURITY.md §4).
test('the reference closes index answers 200 as JSON that must be revalidated', async ({ request }) => {
  const response = await request.get('/data/prices/index.json');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');
  const cacheControl = response.headers()['cache-control'] ?? '';
  record('/data/prices/index.json cache-control', cacheControl);
  expect(cacheControl).toContain('must-revalidate');
});

// The record page's closes path (ADR-0063): vercel.json rewrites a coin's file under /data/p/ to the one under
// /data/prices/ and repeats that folder's header rule, so every fetch revalidates and reaches the counting
// middleware; which header rule applies to a rewritten path is what only a deployment answers
// (docs/research/measurement-2026-12.md §3).
test('a coin’s closes answer at /data/p/ as at /data/prices/, revalidated, and nothing else answers there', async ({
  request,
}) => {
  const counted = await request.get('/data/p/BTC-EUR.json');
  expect(counted.status()).toBe(200);
  expect(counted.headers()['content-type']).toContain('application/json');
  const cacheControl = counted.headers()['cache-control'] ?? '';
  record('/data/p/BTC-EUR.json cache-control', cacheControl);
  expect(cacheControl).toBe('public, max-age=0, must-revalidate');
  expect(counted.headers()['set-cookie']).toBeUndefined();
  expect(await counted.text()).toBe(await (await request.get('/data/prices/BTC-EUR.json')).text());
  for (const path of ['/data/p/NOPE-EUR.json', '/data/p/index.json', '/data/p/EUR-USD.json']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

// The counting middleware (apps/web/middleware.ts, ADR-0063) runs in front of the counted paths only: the page
// answers as it did, with no cookie, and a failed invocation would answer Vercel's MIDDLEWARE_INVOCATION_FAILED.
// On a preview it counts into memory (lib/server/store.ts, countStoreFromEnv).
test('a counted path answers 200 through the middleware, with no cookie, to GET and to HEAD', async ({ request }) => {
  for (const method of ['GET', 'HEAD'] as const) {
    const response = await request.fetch('/en/keep', { method });
    expect(response.status(), method).toBe(200);
    expect(response.headers()['set-cookie'], method).toBeUndefined();
    expect(response.headers()['x-vercel-error'] ?? '', method).not.toContain('MIDDLEWARE_INVOCATION_FAILED');
    if (method === 'GET') expect(await response.text()).not.toContain('MIDDLEWARE_INVOCATION_FAILED');
  }
});

// The price page is the middleware's one rewrite (ADR-0063 decision 2): /en/price and /pt/price answer with the week's
// offer page, chosen by the date alone (offerOfWeek), and set no cookie. Locally nothing rewrites it (doors.spec.ts).
test('/en/price and /pt/price serve the week’s offer page, with no cookie', async ({ request }) => {
  for (const path of ['/en/price', '/pt/price']) {
    const before = offerOfWeek(Date.now());
    const response = await request.get(path);
    const after = offerOfWeek(Date.now());
    expect(response.status(), path).toBe(200);
    expect(response.headers()['set-cookie'], path).toBeUndefined();
    const offer = /data-offer="([a-z0-9-]+)"/.exec(await response.text())?.[1];
    expect([before, after], path).toContain(offer);
  }
});

// No file answers at /<lang>/price: the middleware rewrites HEAD there to the week's offer as it does GET, so a
// link checker's HEAD finds the page, and it counts nothing.
test('the price page answers 200 to HEAD in both languages, with no cookie', async ({ request }) => {
  for (const path of ['/en/price', '/pt/price']) {
    const response = await request.head(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()['set-cookie'], path).toBeUndefined();
  }
});

// The checklist runs on previews only, where VERCEL_ENV lists the preview languages (ADR-0023, Deviations of
// 2026-11-18): Settings offers English, Português and Deutsch, each named in itself with its lang. Nothing is
// chosen, so the run stays in English.
test('Settings lists English, Português and Deutsch on the preview', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
  await page.getByRole('combobox', { name: 'Language', exact: true }).click();
  await expect(page.getByRole('option', { name: 'English' })).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('option', { name: 'Português (Portugal)' })).toHaveAttribute('lang', 'pt-PT');
  await expect(page.getByRole('option', { name: 'Deutsch' })).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('option')).toHaveCount(3);
});

// With nothing stored, the device's languages give the UI language among the offered ones, and the derived one is
// never written (ADR-0023, Deviations of 2026-11-18): a preview offers pt-PT, so any Portuguese device opens it in
// Portuguese.
const storedLanguage = (page: Page) => page.evaluate(() => window.localStorage.getItem('poc.language'));

test.describe('on a pt-PT device with nothing stored', () => {
  test.use({ locale: 'pt-PT' });

  test('the preview boots in pt-PT, stores nothing and Settings shows Português as the language', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT');
    await expect(page.getByRole('combobox', { name: 'Idioma', exact: true })).toContainText('Português (Portugal)');
    expect(await storedLanguage(page)).toBeNull();
  });
});

// A preview offers German too, so a German device opens it in German; the select is named in German's words.
test.describe('on a de-DE device with nothing stored', () => {
  test.use({ locale: 'de-DE' });

  test('the preview boots in German', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.getByRole('combobox', { name: 'Sprache', exact: true })).toContainText('Deutsch');
    expect(await storedLanguage(page)).toBeNull();
  });
});

test.describe('on a pt-BR device with nothing stored', () => {
  test.use({ locale: 'pt-BR' });

  test('the preview boots in pt-PT', async ({ page }) => {
    await page.goto('/settings');
    await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT');
    expect(await storedLanguage(page)).toBeNull();
  });
});

// docs/BUILD-PROMPT.md: a fallback is tested through every value the boot derives, the derived language too.
test.describe("when the device's language cannot load its static namespaces", () => {
  test.use({ locale: 'pt-PT', serviceWorkers: 'block' });

  test('a pt-PT device boots the preview in English whole', async ({ page }) => {
    await page.route('**/assets/messages/pt-PT/**', (route) => route.abort());
    await page.goto('/settings');
    await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1, name: 'Settings', exact: true })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Language', exact: true })).toContainText('English');
    expect(await storedLanguage(page)).toBeNull();
  });
});

test('the function sees the requested path on every /api route', async ({ request }) => {
  const prices = await request.get('/api/prices?currency=EUR');
  expect(prices.status()).toBe(200);
  expect(prices.headers()['content-type']).toContain('application/json');
  // The handler sends `public, s-maxage=600, stale-while-revalidate=1800` (pinned by
  // apps/web/lib/prices/handler.test.ts; tools/serve/vercel-local.ts passes it through unchanged). Vercel's
  // CDN-cache documentation (vercel.com/docs/caching/cdn-cache, CDN-Cache-Control): "If you set
  // `Cache-Control` without a `CDN-Cache-Control`, the Vercel CDN strips `s-maxage` and
  // `stale-while-revalidate` from the response before sending it to the browser." Observed in run
  // 39336802125 on bb670a1: `public`, and the second request ten seconds later was a HIT. The stripped
  // form is the proof that the CDN consumed the directives.
  const cacheControl = prices.headers()['cache-control'] ?? '';
  record('prices cache-control', cacheControl);
  expect(cacheControl).toMatch(/^public\b/);
  expect(cacheControl).not.toMatch(/s-maxage|stale-while-revalidate/);
  // Vercel's response-headers documentation: x-vercel-id "contains a list of Vercel regions your
  // request hit, as well as the region the function was executed in". Observed: the edge PoP first
  // (cdg1 from Europe, iad1 from a GitHub-hosted runner), the function's region last, then the request
  // id (`cdg1::fra1::d5wsc-…`). On a CDN hit the function did not run and the header can carry the
  // edge region alone, so the region is asserted only when x-vercel-cache is not HIT.
  const vercelId = prices.headers()['x-vercel-id'] ?? '';
  const cache = prices.headers()['x-vercel-cache'] ?? '';
  record('x-vercel-id', vercelId);
  record('x-vercel-cache', cache);
  if (cache !== 'HIT') {
    const regions = vercelId.split('::').slice(0, -1);
    expect(regions.at(-1), 'the function runs in fra1').toBe('fra1');
  }

  const refused = await request.delete('/api/prices');
  expect(refused.status()).toBe(405);
  expect(refused.headers().allow).toBe('GET, OPTIONS');

  // vercel.json's rewrite names only /api/(prices|csp-report), so Vercel answers an unknown /api/* path
  // itself with its platform 404 (observed in run 39338645132 on 613ff70: "The page could not be
  // found"), before the site's prerendered 404 and never the function, whose own 404 branch
  // apps/web/server/api.test.ts covers. The body is recorded; asserted is only that it is not the shell.
  const unknown = await request.get('/api/other');
  expect(unknown.status()).toBe(404);
  record('/api/other cache-control', unknown.headers()['cache-control'] ?? '');
  const unknownBody = await unknown.text();
  record('/api/other body', unknownBody.slice(0, 80));
  expect(unknownBody).not.toMatch(/data-entry=/);
});

test("/api/prices?currency=EUR&v=2 names each priced coin's CoinGecko id", async ({ request }) => {
  // docs/DOMAIN.md §3.11: the client reads a plan coin stored with another id as unpriced. The catalogue is the
  // deployment's own, so every priced ticker carries its catalogue id; without v=2 the answer has none.
  const catalogue = new Map(COINS.map((coin) => [coin.id as string, coin.geckoId]));
  const named = await request.get('/api/prices?currency=EUR&v=2');
  expect(named.status()).toBe(200);
  const body = (await named.json()) as { prices: Record<string, unknown>; geckoIds?: Record<string, string> };
  expect(Object.keys(body.geckoIds ?? {}).sort()).toEqual(Object.keys(body.prices).sort());
  for (const [coin, id] of Object.entries(body.geckoIds ?? {})) expect(id, coin).toBe(catalogue.get(coin));
  const plain = (await (await request.get('/api/prices?currency=EUR')).json()) as Record<string, unknown>;
  expect(plain).not.toHaveProperty('geckoIds');
});

test('the calendar files of the opening day come as text/calendar', async ({ request }) => {
  // By this type a phone offers to add the day (docs/SECURITY.md §4). Vercel gives it from the file's ending.
  for (const file of ['/1-april-2027.ics', '/1-de-abril-de-2027.ics']) {
    const response = await request.get(file);
    expect(response.status(), file).toBe(200);
    record(`${file} content-type`, response.headers()['content-type'] ?? '');
    expect(response.headers()['content-type'], file).toMatch(/^text\/calendar\b/);
  }
});

test('the CDN serves the prices from its cache within s-maxage', async ({ request }) => {
  test.setTimeout(60_000);
  expect((await request.get('/api/prices?currency=EUR')).status()).toBe(200);
  await new Promise((resolve) => setTimeout(resolve, 10_000));
  const second = await request.get('/api/prices?currency=EUR');
  expect(second.status()).toBe(200);
  expect(second.headers()['x-vercel-cache']).toBe('HIT');
});

// Recorded, not asserted (docs/BUILD-PROMPT.md, known gaps): the bypass header never reaches the
// worker's own script fetch, so the run log shows what the preview does and pwa.spec.ts keeps the
// assertion local.
// The worker gets 15 s, not 5: a cold preview fetches the precache list before `ready` settles, and the
// elapsed time is recorded so a slow install reads as slow, not as blocked.
test('what deployment protection does to the worker is recorded', async ({ page, playwright }) => {
  test.setTimeout(60_000);
  await page.goto('/today');
  const scope = await page.evaluate(() => {
    const started = performance.now();
    const elapsed = () => `${Math.round(performance.now() - started)} ms`;
    return Promise.race([
      navigator.serviceWorker.ready.then((registration) => `${registration.scope} after ${elapsed()}`),
      new Promise<string>((resolve) => setTimeout(() => resolve(`not ready within ${elapsed()}`), 15_000)),
    ]);
  });
  record('worker on /today', scope);

  const anonymous = await playwright.request.newContext({ baseURL: deployment, extraHTTPHeaders: {} });
  try {
    const script = await anonymous.get('/sw.js', { maxRedirects: 0 });
    const location = script.headers().location;
    const host = location === undefined ? 'none' : new URL(location, deployment).host;
    record('/sw.js without the bypass', `${script.status()}, location host ${host}`);
  } finally {
    await anonymous.dispose();
  }
});
