import { expect } from '@playwright/test';
import pt from '../messages/pt-PT.json' with { type: 'json' };
import { test } from './support';

// The site pages before launch (docs/LEGAL.md §4 and §5): every one carries the one-line disclaimer
// with a link to the Risk page, and security.txt is served as RFC 9116 asks.

const legalPages = ['/terms', '/privacy', '/risk', '/cookies', '/contact'];

// `/` is the record page, whose foot has the Risk link without the site line (landing.spec.ts); Terms, Risk, Cookies and
// Contact have the public site's own foot (site-frame.spec.ts).
const newFoot = ['/terms', '/risk', '/cookies', '/contact'];
for (const path of legalPages.filter((page) => !newFoot.includes(page))) {
  test(`${path} carries the disclaimer line and the legal links`, async ({ page }) => {
    await page.goto(path);
    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText('Data and tools, not advice. Crypto-assets can lose all their value.');
    await expect(footer.getByRole('link', { name: 'Read the risk disclosure' })).toHaveAttribute('href', '/risk');
    const legal = page.getByRole('navigation', { name: 'Legal information' });
    for (const link of legalPages) await expect(legal.locator(`a[href="${link}"]`)).toHaveCount(1);
  });
}

// The legal pages in pt-PT, at their addresses of 2026-12-30, and every page under /pt/ (ADR-0045 Deviations of
// 2026-12-11): the foot in pt-PT links the five under /pt/. Terms, Risk, Cookies and Contact, in the public
// site's look, have another foot (site-frame.spec.ts).
const ptLegalPages = ['/pt/termos', '/pt/privacidade', '/pt/risco', '/pt/cookies', '/pt/contacto'];
const ptNewFoot = ['/pt/termos', '/pt/risco', '/pt/cookies', '/pt/contacto'];
const ptOldFoot = ptLegalPages.filter((page) => !ptNewFoot.includes(page));
for (const path of [...ptOldFoot, '/pt/record']) {
  test(`${path} links the pt-PT legal pages in its foot`, async ({ page }) => {
    await page.goto(path);
    const legal = page.getByRole('navigation', { name: pt.site.legal });
    for (const link of ptLegalPages) await expect(legal.locator(`a[href="${link}"]`)).toHaveCount(1);
    for (const link of legalPages) await expect(legal.locator(`a[href="${link}"]`)).toHaveCount(0);
  });
}

// The addresses they had until 2026-12-30, which nobody had been given: no page and no redirect.
for (const path of ['/pt/terms', '/pt/privacy', '/pt/contact']) {
  test(`${path} answers 404 with the Portuguese page`, async ({ request }) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(404);
    expect(await response.text()).toContain('<title>Aqui não há nada · Proof of Calm</title>');
  });
}

// The public pages (ADR-0045, Deviations of 2026-11-15): the Learn index and modules, the country list, one
// page per listed country and the holding-date page; static, no script but the tool's, kept out of search by the header and
// the meta because no row of the table of pages names them, inside the site layout with the same line.
const COUNTRIES = ['de', 'es', 'fr', 'gb', 'ie', 'it', 'nl', 'pt', 'us'];
const countryPages = COUNTRIES.map((code) => `/en/countries/${code}`);
const publicPages = [
  '/en/learn',
  ...[
    'start-here',
    'noise',
    'cycles',
    'when-the-market-drops',
    'risk-honestly',
    'taxes-where-you-live',
    'simulator',
  ].map((slug) => `/en/learn/${slug}`),
  '/en/countries',
  ...countryPages,
  '/en/holding-date',
  '/en/record',
];

// The holding-date page and the record page alone carry a script: the boot script, its entry the page's island
// (ADR-0045 Deviations of 2026-11-15 and of 2026-12-09), read from the served document before it runs. The record
// page's foot keeps the Risk link without the site line.
const ISLAND_PAGES = ['/en/holding-date', '/en/record'];
const ISLAND = /<script data-entry="\/assets\/islands\/(?:holding-date|record)-[A-Z0-9]{8}\.js">[^<]+<\/script>/g;

for (const path of publicPages) {
  const island = ISLAND_PAGES.includes(path);
  test(`${path} is a ${island ? 'page with the boot script alone' : 'script-free page'} out of search with the disclaimer line`, async ({
    page,
  }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    const html = (await response?.text()) ?? '';
    expect(html.match(/<script\b/g) ?? []).toHaveLength(island ? 1 : 0);
    expect(html.match(ISLAND) ?? []).toHaveLength(island ? 1 : 0);
    await expect(page.locator('main#main h1')).toHaveCount(1);
    const footer = page.getByRole('contentinfo');
    const line = 'Data and tools, not advice. Crypto-assets can lose all their value.';
    if (path === '/en/record') await expect(footer).not.toContainText(line);
    else await expect(footer).toContainText(line);
    await expect(footer.getByRole('link', { name: 'Read the risk disclosure' })).toHaveAttribute('href', '/risk');
  });
}

// Every Sources link (docs/JURISDICTIONS.md §1) leaves the site for an https source in a new tab, without the
// opener; a page with none is a country under review, and Portugal's page has some.
for (const path of [...countryPages, '/en/holding-date']) {
  test(`${path} links its sources out over https`, async ({ page }) => {
    await page.goto(path);
    const sources = page.getByRole('link', { name: /^Sources/ });
    if (path.endsWith('/pt') || path === '/en/holding-date') expect(await sources.count()).toBeGreaterThan(0);
    for (const link of await sources.all()) {
      await expect(link).toHaveAttribute('href', /^https:\/\/[^/]+\.[^/]+/);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /\bnoopener\b/);
    }
  });
}

test('the country list links every listed country', async ({ page }) => {
  await page.goto('/en/countries');
  const hrefs = await page
    .locator('main a[href^="/en/countries/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(hrefs.sort()).toEqual(countryPages);
});

test('the country list leads to the holding rules, and that page opens with the way back', async ({ page }) => {
  await page.goto('/en/countries');
  await expect(page).toHaveTitle('Crypto tax rules by country · Proof of Calm');
  await expect(page.locator('main#main p').first()).toHaveText(
    'Tax and holding rules by country, with their sources and the date each was last reviewed.',
  );
  await page.getByRole('link', { name: 'Holding rules by country' }).click();
  await expect(page).toHaveURL(/\/en\/holding-date$/);
  await expect(page.locator('main#main a').first()).toHaveText('Back to countries');
  await expect(page.locator('main#main p').first()).toHaveText(
    "Each country's holding rule with every condition, its sources, and the date it was last reviewed.",
  );
  await page.getByRole('link', { name: 'Back to countries' }).click();
  await expect(page).toHaveURL(/\/en\/countries$/);
});

test('Taxes ends with every country row, each a working link', async ({ page }) => {
  await page.goto('/en/learn/taxes-where-you-live');
  await expect(page.locator('main#main article')).toContainText(
    'The sections before “How fast rules change” describe what the app shows once a plan is set up.',
  );
  const rows = page.locator('main section').last();
  await expect(rows.getByRole('heading', { level: 2 })).toHaveText('Countries');
  for (const path of countryPages) await expect(rows.locator(`a[href="${path}"]`)).toHaveCount(1);
  await rows.locator('a[href="/en/countries/pt"]').click();
  await expect(page).toHaveURL(/\/en\/countries\/pt$/);
  await expect(page).toHaveTitle('Crypto tax in Portugal · Proof of Calm');
  await expect(page.locator('main#main h1')).toContainText('Portugal');
  await expect(page.getByRole('heading', { level: 2, name: 'Sources for Portugal', exact: true })).toBeVisible();
});

test('the Risk page states the warning in full', async ({ page }) => {
  await page.goto('/risk');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Risk');
  await expect(page.getByRole('main')).toContainText('you could lose all the money you put in');
});

test('the Contact page holds the disclosure policy that security.txt names', async ({ page }) => {
  await page.goto('/contact');
  const policy = page.getByRole('region', { name: 'Security' });
  await expect(policy.getByRole('heading')).toHaveAttribute('id', 'security');
  await expect(policy).toContainText('within 72 hours');
  await expect(policy.getByRole('link', { name: 'security.txt' })).toHaveAttribute('href', '/.well-known/security.txt');
});

test('security.txt is plain text with a contact and an expiry', async ({ request }) => {
  const response = await request.get('/.well-known/security.txt');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  const body = await response.text();
  expect(body).toMatch(/^Contact: mailto:security@proofofcalm\.com$/m);
  expect(body).toMatch(/^Expires: \d{4}-\d{2}-\d{2}T/m);
  expect(body).toMatch(/^Policy: https:\/\/proofofcalm\.com\/contact#security$/m);
});
