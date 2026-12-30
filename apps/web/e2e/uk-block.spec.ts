import { expect } from '@playwright/test';
import { APP_ROUTES } from '@proofofcalm/app/lib/navigation/routes';
import { DOOR_SLUGS, OFFERS } from '../lib/counts/fields';
import { bypassHeaders, cspViolations, recordCspViolations, SECURITY_HEADERS, test } from './support';

// ADR-0029's GB scenario, with Vercel's geolocation header injected: vercel.json's route answers 451
// with the explanatory page for everything but the legal pages, security.txt, the static files and
// robots.txt (ADR-0045 §4), the headers still set, nothing cached.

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
  '/pt/risco',
  // The counted paths (apps/web/middleware.ts, ADR-0063), which the block answers whatever the middleware does.
  ...DOOR_SLUGS.flatMap((slug) => [`/en/door/${slug}`, `/pt/door/${slug}`]),
  '/en/price',
  '/pt/price',
  ...OFFERS.map((offer) => `/en/price/${offer}`),
  ...OFFERS.map((offer) => `/pt/price/${offer}`),
  '/data/prices/BTC-EUR.json',
  '/data/p/BTC-EUR.json',
];
const LEGAL = [
  '/terms',
  '/privacy',
  '/risk',
  '/cookies',
  '/contact',
  // The legal pages in pt-PT (ADR-0045 Deviations of 2026-12-11 and 2026-12-30); Risk's is not built, so /pt/risco is
  // not exempt.
  '/pt/termos',
  '/pt/privacidade',
  '/pt/cookies',
  '/pt/contacto',
  '/.well-known/security.txt',
];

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
      /Not available in the United Kingdom\s+Proof of Calm is not available in the United Kingdom yet\./,
    );
    await expect(page.locator('script')).toHaveCount(0);
    await expect(page.locator('form, input, button')).toHaveCount(0);

    const headers = response?.headers() ?? {};
    expect(headers).toMatchObject(SECURITY_HEADERS);
    expect(headers['content-security-policy']).toContain("default-src 'self'");
    expect(headers['cache-control']).toBe('no-store');
  });

  for (const path of BLOCKED) {
    test(`${path} answers 451`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(451);
      expect(response.headers()).toMatchObject(SECURITY_HEADERS);
      expect(response.headers()['cache-control']).toBe('no-store');
    });
  }

  test('the legal pages and security.txt stay reachable', async ({ request }) => {
    for (const path of LEGAL) expect((await request.get(path)).status(), path).toBe(200);
  });

  // A refused robots.txt would be read as no rules at all (ADR-0029 Readings of 2026-12-30). There is none until a page
  // is open, and then a real file.
  test('/robots.txt is not refused', async ({ request }) => {
    expect((await request.get('/robots.txt')).status()).toBe(404);
  });

  test('the home link of a legal page leads to the explanatory page', async ({ page }) => {
    await page.goto('/risk');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Risk disclosure');
    const home = page.waitForResponse((response) => new URL(response.url()).pathname === '/');
    await page.getByRole('link', { name: 'Home' }).click();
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
