import { expect } from '@playwright/test';
import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import { DOOR_SLUGS, OFFERS } from '../lib/counts/fields';
import { LEGAL_PATHS, SECURITY_TXT_PATH } from '../lib/site/pages';
import { bypassHeaders, cspViolations, recordCspViolations, SECURITY_HEADERS, test } from './support';

// ADR-0029's GB scenario, with Vercel's geolocation header injected: vercel.json's route answers 451
// with the explanatory page, in Portuguese under /pt, for everything but the legal pages, security.txt, the static
// files, robots.txt and the sitemaps (ADR-0045 §4), the headers still set, nothing cached.

const BLOCKED = [
  ...APP_ROUTES.map((route) => `/${route}`),
  '/planner',
  '/app',
  '/app/holdings',
  '/manifest.webmanifest',
  // The manifest's screenshots stay inside the route (ADR-0009 Reading 2026-11-23, ADR-0029 Readings 2026-11-26).
  '/screenshots/holding-date-narrow.png',
  '/TERMS',
  '/en/learn',
  '/en/learn/risk-honestly',
  '/en/countries',
  '/en/countries/pt',
  '/en/holding-date',
  '/en/record',
  '/en/keep',
  '/pt/record',
  '/pt/keep',
  '/pt/risk',
  '/en',
  '/pt',
  '/en/pricing',
  '/pt/preco',
  '/en/what-to-keep',
  '/pt/o-que-guardar-para-o-irs',
  '/en/help',
  '/pt/ajuda',
  '/en/about',
  '/pt/sobre',
  // Whether the guide to tax is built or not (lib/site/pages.ts): the block does not ask.
  '/en/crypto-tax-portugal',
  '/pt/irs-cripto',
  '/pt/acoes-e-etfs/sim',
  '/pt/acoes-e-etfs/nao',
  // The calendar files at the root of the site (apps/web/lib/site/opening.ts).
  '/1-april-2027.ics',
  '/1-de-abril-de-2027.ics',
  // The counted paths (apps/web/middleware.ts, ADR-0063), which the block answers whatever the middleware does.
  ...DOOR_SLUGS.flatMap((slug) => [`/en/door/${slug}`, `/pt/door/${slug}`]),
  '/en/price',
  '/pt/price',
  ...OFFERS.map((offer) => `/en/price/${offer}`),
  ...OFFERS.map((offer) => `/pt/price/${offer}`),
  '/data/prices/BTC-EUR.json',
  '/data/p/BTC-EUR.json',
];
// The table's legal pages, in both languages (ADR-0045 Deviations of 2026-12-11 and 2026-12-30).
const LEGAL = [...LEGAL_PATHS, SECURITY_TXT_PATH];

test.describe('a visitor from the United Kingdom', () => {
  test.use({ extraHTTPHeaders: { ...bypassHeaders(), 'x-vercel-ip-country': 'GB' } });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(recordCspViolations);
  });

  test('/ answers 451 with the explanatory page, the headers and no app shell', async ({ page }) => {
    const response = await page.goto('/');
    expect(response?.status()).toBe(451);
    expect(await page.evaluate(cspViolations), 'the hashed style applies').toEqual([]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not available in the United Kingdom');
    await expect(page.getByRole('main')).toHaveText(
      /^\s*Not available in the United Kingdom\s+The United Kingdom has its own rules on how crypto may be promoted, and Proof of Calm is not set up to meet them, so it is not offered there\.\s+Terms/,
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('navigation', { name: 'Legal pages' }).getByRole('link')).toHaveCount(5);
    await expect(page.locator('script')).toHaveCount(0);
    await expect(page.locator('form, input, button')).toHaveCount(0);

    const headers = response?.headers() ?? {};
    expect(headers).toMatchObject(SECURITY_HEADERS);
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['cache-control']).toBe('no-store');
  });

  test('/pt/record answers 451 with the page in Portuguese, and the language link leads there and back', async ({
    page,
  }) => {
    const response = await page.goto('/pt/record');
    expect(response?.status()).toBe(451);
    expect(response?.headers()).toMatchObject(SECURITY_HEADERS);
    expect(await page.evaluate(cspViolations), 'the hashed style applies').toEqual([]);
    const heading = page.getByRole('heading', { level: 1 });
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT');
    await expect(heading).toHaveText('Indisponível no Reino Unido');
    await page.getByRole('link', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByRole('link', { name: 'Português' }).click();
    await expect(heading).toHaveText('Indisponível no Reino Unido');
  });

  for (const path of ['/', '/pt']) {
    test(`${path} holds at 320 px with the text at twice its size: nothing scrolls sideways`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(path);
      await page.evaluate(() => {
        document.documentElement.style.fontSize = '200%';
      });
      const [content, width] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(content).toBeLessThanOrEqual(width ?? 0);
    });
  }

  for (const path of BLOCKED) {
    test(`${path} answers 451`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(451);
      expect(response.headers()).toMatchObject(SECURITY_HEADERS);
      expect(response.headers()['cache-control']).toBe('no-store');
    });
  }

  test('the legal pages and security.txt stay reachable', async ({ request }) => {
    expect(LEGAL).toEqual(expect.arrayContaining(['/risk', '/pt/risco']));
    for (const path of LEGAL) expect((await request.get(path)).status(), path).toBe(200);
  });

  // A refused robots.txt would be read as no rules at all (ADR-0029 Readings of 2026-12-30). It is a real file
  // since the two answers about shares and ETFs are built, and refuses crawlers those two.
  test('/robots.txt is not refused', async ({ request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Disallow: /pt/acoes-e-etfs/sim\nDisallow: /pt/acoes-e-etfs/nao\n');
  });

  test('the home link of a legal page leads to the explanatory page', async ({ page }) => {
    await page.goto('/terms');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Terms');
    const home = page.waitForResponse((response) => new URL(response.url()).pathname === '/');
    await page.getByRole('link', { name: 'Proof of Calm', exact: true }).click();
    expect((await home).status()).toBe(451);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not available in the United Kingdom');
  });
});

test('a visitor from elsewhere gets the page', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-vercel-ip-country': 'PT' });
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'A record of what you put into crypto and how long you have held it',
  );
});
