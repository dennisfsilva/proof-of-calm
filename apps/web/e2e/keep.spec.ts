import { expect, type Page } from '@playwright/test';
import { cspViolations, recordCspViolations, test } from './support';

// What to keep for crypto tax (docs/UX.md §12), the first page of the public site with something to tick: it works
// without a script, it remembers no tick, and it asks for nothing but its own files. How it is laid out:
// site-frame.spec.ts.

const EN = {
  path: '/en/what-to-keep',
  lang: 'en',
  title: 'What to keep for crypto tax',
  first: 'The whole history, from the first day',
  reason: 'A sale takes the oldest purchases first, so the early years count too.',
  checked: 'The Portuguese tax rules behind this list were checked on 5 November 2026.',
  opens: 'The app opens on 1 April 2027.',
  contact: 'Contact',
};
const PT = {
  path: '/pt/o-que-guardar-para-o-irs',
  lang: 'pt-PT',
  title: 'O que guardar da cripto para o IRS',
  first: 'O histórico completo, desde o primeiro dia',
  reason: 'Numa venda saem primeiro as compras mais antigas: os primeiros anos também contam.',
  checked: 'As regras do IRS em que esta lista se baseia foram verificadas a 5 de novembro de 2026.',
  opens: 'A aplicação abre a 1 de abril de 2027.',
  contact: 'Contacto',
};
const ROWS = 16;

const ticked = (page: Page) => page.getByRole('checkbox', { checked: true });

for (const { path, lang, title, first, reason, checked, opens, contact } of [EN, PT]) {
  test(`${path} answers with the list, noindex, its address in both languages and no line in a sitemap`, async ({
    page,
    request,
  }) => {
    await page.addInitScript(recordCspViolations);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page).toHaveTitle(`${title} · Proof of Calm`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://proofofcalm.com${path}`);
    for (const [language, address] of [
      ['en', EN.path],
      ['pt', PT.path],
    ])
      await expect(page.locator(`link[rel="alternate"][hreflang="${language}"]`)).toHaveAttribute(
        'href',
        `https://proofofcalm.com${address}`,
      );
    await expect(page.getByRole('checkbox')).toHaveCount(ROWS);
    for (const sentence of [checked, opens]) await expect(page.getByRole('main')).toContainText(sentence);
    await expect(page.locator('script')).toHaveCount(0);
    expect(await page.evaluate(cspViolations)).toEqual([]);
    // No sitemap is written while no page is open (lib/site/indexing.ts), and then the answer is the 404 page.
    for (const map of ['/sitemap-en.xml', '/sitemap-pt.xml'])
      expect(await (await request.get(map)).text(), map).not.toContain(`<loc>https://proofofcalm.com${path}</loc>`);
  });

  test(`${path}: a reload, or a visit to another page and the way back, finds every box empty`, async ({ page }) => {
    await page.goto(path);
    const boxes = page.getByRole('checkbox');
    const tickAll = async () => {
      for (const box of await boxes.all()) await box.check();
      await expect(ticked(page)).toHaveCount(ROWS);
    };
    await expect(ticked(page)).toHaveCount(0);
    await tickAll();
    await page.reload();
    await expect(boxes).toHaveCount(ROWS);
    await expect(ticked(page)).toHaveCount(0);
    await tickAll();
    // The page is loaded again here: Playwright starts its browsers without the cache that keeps a left page in memory
    // (with it: keep-back.spec.ts).
    await page.getByRole('contentinfo').getByRole('link', { name: contact }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(contact);
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(boxes).toHaveCount(ROWS);
    await expect(ticked(page)).toHaveCount(0);
  });

  test(`${path}: a tick asks the network for nothing, and the browser is given nothing to keep`, async ({
    page,
    context,
    baseURL,
  }) => {
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.goto(path, { waitUntil: 'networkidle' });
    const { origin } = new URL(baseURL ?? page.url());
    for (const url of requests) expect(url === `${origin}${path}` || url.startsWith(`${origin}/`), url).toBe(true);
    // The page, its style sheet, its fonts and its icons.
    const own = /^\/(?:assets\/[^/]+\.(?:css|woff2)|icons\/[^/]+|favicon\.ico|[^/]+\.(?:svg|png|ico|webmanifest))$/;
    expect(requests.map((url) => new URL(url).pathname).filter((name) => name !== path && !own.test(name))).toEqual([]);
    const before = requests.length;
    for (const box of await page.getByRole('checkbox').all()) await box.check();
    await page.waitForLoadState('networkidle');
    expect(requests.slice(before)).toEqual([]);
    expect(await context.cookies()).toEqual([]);
    const kept = await page.evaluate(async () => ({
      local: localStorage.length,
      session: sessionStorage.length,
      databases: (await indexedDB.databases()).length,
      caches: (await caches.keys()).length,
      workers: (await navigator.serviceWorker.getRegistrations()).length,
      address: location.hash + location.search,
    }));
    expect(kept).toEqual({ local: 0, session: 0, databases: 0, caches: 0, workers: 0, address: '' });
  });

  test.describe('without scripts', () => {
    test.use({ javaScriptEnabled: false });

    test(`${path}: a press anywhere on the row ticks it and clears it, and the steps to the file tick nothing`, async ({
      page,
    }) => {
      await page.goto(path);
      const box = page.getByRole('checkbox', { name: first, exact: true });
      await expect(box).toHaveAccessibleDescription(reason);
      await expect(box).not.toBeChecked();
      await page.getByText(reason).click();
      await expect(box).toBeChecked();
      await page.getByText(first, { exact: true }).click();
      await expect(box).not.toBeChecked();
      await box.press('Space');
      await expect(box).toBeChecked();
      await expect(ticked(page)).toHaveCount(1);
      for (const company of ['Kraken', 'Trade Republic'])
        await page.getByText(company, { exact: true }).first().click();
      await expect(ticked(page)).toHaveCount(1);
    });
  });
}
