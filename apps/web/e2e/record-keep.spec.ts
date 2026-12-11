import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, type Request } from '@playwright/test';
import { fixture } from './record-files';
import { routeFixturePrices, test } from './support';

// The keep page (docs/ROADMAP.md M3 Done when 8; .claude/rules/record-page.md): the record file first, then
// installing, then restoring, its island handing the tab's record to the browser as the record file, which the app
// restores with the same purchases (ADR-0045 Deviations of 2026-12-09). Its foot is the record page's: the Risk link and the legal pages' links, no site line
// (docs/LEGAL.md §5). Nothing leaves the device but the page's own static files and its script. The record page's Keep
// bar reads what the keep page handed (docs/DOMAIN.md §3.11). Desktop and iphone.

const PATH = '/en/keep';
const DOOR =
  'Crypto can lose all its value. Proof of Calm writes down your purchases on this device; it gives no financial or tax advice and places no orders.';
const SITE_LINE = 'Data and tools, not advice.';
const LEGAL_PAGES = ['/terms', '/privacy', '/risk', '/cookies', '/contact'];
const DAY_MS = 86_400_000;
const index = JSON.parse(
  readFileSync(new URL('../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
) as { coins: { coin: string; last: string }[] };
const LAST = index.coins.find((each) => each.coin === 'BTC')?.last ?? '';
const TODAY = new Date(Date.parse(`${LAST}T00:00:00Z`) + 2 * DAY_MS).toISOString().slice(0, 10);
const FILE_NAME = `proof-of-calm-backup-${TODAY}.json`;
const KRAKEN = {
  name: 'kraken-synthetic-2025-12.csv',
  mimeType: 'text/csv',
  buffer: Buffer.from(fixture('kraken-synthetic-2025-12.csv')),
};
/** The typed purchase and the Kraken file's, in any form a request could carry them. */
const FROM_RECORD = /(?<![\w.])100(?![\w.])|2025-03-01|01\/03\/2025|2025-12-0\d|0\.0011|SYNTH|00000000-0000-4000/;
const RECORD_KEY = 'poc.page-record';
const KEPT_KEY = 'poc.page-kept';
/** The Keep bar's paragraphs in order: never kept is the link, then its sentence; changed is its sentence, then the link. */
const NEVER = ['Keep this record', 'Closing this tab can erase it.'];
const CHANGED = ['The record changed after the file was handed to your browser.', 'Keep the changed record'];

let requests: Request[] = [];
let errors: string[] = [];
let failed: string[] = [];

test.use({ timezoneId: 'Europe/Lisbon' });

test.beforeEach(async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on the projects this page leaves out, not a disabled test
  test.skip(!['desktop', 'iphone'].includes(testInfo.project.name), 'the page is the same on every viewport');
  requests = [];
  errors = [];
  failed = [];
  page.on('request', (request) => requests.push(request));
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => failed.push(`${request.method()} ${request.url()}`));
  await page.clock.setFixedTime(new Date(`${TODAY}T12:00:00Z`));
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { violations: string[] }).violations = seen;
    document.addEventListener('securitypolicyviolation', (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
});

const violations = (page: Page) => page.evaluate(() => (window as unknown as { violations: string[] }).violations);
const save = (page: Page) => page.getByRole('button', { name: 'Download the record file' });
const keepStatus = (page: Page) => page.locator('#keep-status');
/** The keep page with its island started: the download control shows. */
async function openKeep(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('script[type="module"][src^="/assets/islands/keep-"]')).toHaveCount(1);
  await expect(save(page)).toBeVisible();
}

/** The record page with its island started. */
async function openRecord(page: Page) {
  await page.goto('/en/record');
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
}

/** A Bitcoin purchase typed in on the record page: `lines` lines after it. */
async function typePurchase(page: Page, paid: string, date: string, lines: number) {
  const coin = page.getByRole('combobox', { name: 'Coin' });
  await coin.fill('bit');
  await expect(coin).toHaveAttribute('aria-expanded', 'true');
  await coin.press('ArrowDown');
  await expect(coin).toHaveAttribute('aria-activedescendant', 'record-coin-BTC');
  await coin.press('Enter');
  await page.getByLabel('Paid (€)').fill(paid);
  await page.getByLabel('Purchase date').fill(date);
  await page.getByRole('button', { name: 'Write down' }).click();
  await expect(page.locator('form ol > li')).toHaveCount(lines);
}

/** On the record page, a Bitcoin purchase typed in, then the synthetic Kraken file read: seven lines. */
async function writeRecord(page: Page) {
  await openRecord(page);
  await typePurchase(page, '100', '2025-03-01', 1);
  await page.locator('#record-file-input').setInputFiles(KRAKEN);
  await expect(page.locator('form ol > li')).toHaveCount(7);
}

/** Puts `purchases` into the tab's record as the record page would, then reloads the keep page. */
async function seedRecord(page: Page, purchases: Record<string, unknown>[]) {
  await openKeep(page);
  await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), [
    RECORD_KEY,
    JSON.stringify({ v: 1, country: null, purchases }),
  ] as const);
  await page.reload();
  await expect(save(page)).toBeVisible();
}

const seeded = (id: string, units: string | null) => ({
  id: `00000000-0000-4000-8000-00000000000${id}`,
  coin: 'BTC',
  paid: '100',
  date: '2025-03-01',
  units,
  estimated: units === null,
  krakenOnly: false,
  fromUsd: false,
});

/**
 * The page raised no error, softly: any error is named with the requests that failed beside it, since on the iphone
 * project Windows WebKit can report a fetch it cut off as a page error (docs/BRIEF-LESSONS.md) and CI's Linux WebKit
 * decides.
 */
function expectNoPageError() {
  expect.soft(errors, `requests that failed: ${failed.join(', ') || 'none'}`).toEqual([]);
}

test('the page shows its title, the door line once under it, and the record page’s foot', async ({ page }) => {
  const response = await page.goto(PATH);
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  await expect(page).toHaveTitle(/^Keep this record/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Keep this record');
  await expect(page.getByText(DOOR)).toHaveCount(1);
  await expect(page.locator('main p').filter({ hasText: DOOR }).getByRole('link')).toHaveAttribute('href', '/risk');
  const headings = page.getByRole('heading', { level: 2 });
  await expect(headings).toHaveText(['1. The record file', '2. Installing the app', '3. Restoring it in the app']);
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'Read the risk disclosure' })).toHaveAttribute('href', '/risk');
  const legal = page.getByRole('navigation', { name: 'Legal information' });
  for (const link of LEGAL_PAGES) await expect(legal.locator(`a[href="${link}"]`)).toHaveCount(1);
  await expect(footer).not.toContainText(SITE_LINE);
  expect(await violations(page)).toEqual([]);
});

test('the island shows the download control and hides the line that says its script did not run', async ({ page }) => {
  await openKeep(page);
  await expect(page.getByText(/^Making the file needs this page's script, which did not run\./)).toBeHidden();
  expect(await violations(page)).toEqual([]);
});

test('at 360 px nothing scrolls sideways, and axe finds nothing in light and dark', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(PATH);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${colorScheme}: no horizontal page scroll`).toBeLessThanOrEqual(0);
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(axe.violations.map((violation) => `${colorScheme} ${violation.id}: ${violation.help}`)).toEqual([]);
  }
  expect(await violations(page)).toEqual([]);
});

test('every outside link opens a new tab, and the back link reaches the record page', async ({ page }) => {
  await page.goto(PATH);
  const origin = new URL(page.url()).origin;
  const hrefs = await page.locator('a[href]').evaluateAll((links) =>
    links.map((link) => ({
      href: (link as HTMLAnchorElement).href,
      target: link.getAttribute('target'),
      rel: link.getAttribute('rel'),
    })),
  );
  expect(hrefs.length).toBeGreaterThan(0);
  for (const link of hrefs.filter((each) => new URL(each.href).origin !== origin)) {
    expect(link.target, link.href).toBe('_blank');
    expect(link.rel, link.href).toContain('noopener');
  }
  await page.getByRole('link', { name: 'Back to the record' }).click();
  await expect(page).toHaveURL(/\/en\/record$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'A record of what you put into crypto and how long you have held it',
  );
});

test('the record written in this tab downloads as the record file and the status names it', async ({
  page,
  browser,
}, testInfo) => {
  await writeRecord(page);
  await openKeep(page);
  const event = page.waitForEvent('download');
  await save(page).click();
  const download = await event;
  expect(download.suggestedFilename()).toBe(FILE_NAME);
  await expect(keepStatus(page)).toContainText(`${FILE_NAME} was handed to your browser at`);
  const path = testInfo.outputPath(FILE_NAME);
  await download.saveAs(path);
  const file = JSON.parse(readFileSync(path, 'utf8')) as {
    entries: { coin: string; date: string; units: string; venue: string | null }[];
  };
  expect(file.entries).toHaveLength(7);
  expect(file.entries.filter((entry) => entry.venue === 'Kraken')).toHaveLength(6);
  expect(file.entries.find((entry) => entry.venue === null)).toMatchObject({ coin: 'BTC', date: '2025-03-01' });
  expectNoPageError();
  expect(await violations(page)).toEqual([]);

  // A fresh device: the app restores the same purchases from the file.
  const device = await browser.newContext({ serviceWorkers: 'block' });
  try {
    const there = await device.newPage();
    const ready = () => expect(there.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
    const nowMs = Date.parse(`${TODAY}T12:00:00Z`);
    await there.clock.setFixedTime(new Date(nowMs));
    await routeFixturePrices(there, nowMs);
    const thereErrors: string[] = [];
    const thereFailed: string[] = [];
    there.on('pageerror', (error) => thereErrors.push(error.message));
    there.on('requestfailed', (request) => thereFailed.push(`${request.method()} ${request.url()}`));
    await there.goto('/settings');
    await ready();
    const tab = there.getByRole('tab', { name: 'Currency & data' });
    if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click();
    const chooser = there.waitForEvent('filechooser');
    await there.getByRole('button', { name: 'Choose a file' }).click();
    await (await chooser).setFiles(path);
    await there.getByRole('button', { name: 'Import this backup' }).click();
    await expect(there.getByText('Plan imported. Entries now: 7.')).toBeVisible();
    await ready();

    await there.goto('/log');
    await ready();
    const showAll = there.getByRole('button', { name: /^Show all/ });
    if (await showAll.isVisible()) await showAll.click();
    const rows = there.getByRole('button', { name: /Extra buy|Starting amount/ });
    await expect(rows).toHaveCount(7);
    await rows
      .filter({ hasText: /Extra buy/ })
      .first()
      .click();
    await there.getByRole('button', { name: 'Edit entry' }).click();
    const sheet = there.getByRole('dialog');
    await sheet.getByRole('button', { name: 'Venue and note' }).click();
    await expect(sheet.getByRole('textbox', { name: /^Venue/u })).toHaveValue('Kraken');
    await there.keyboard.press('Escape');

    await there.goto('/portfolio');
    await ready();
    const holdings = there.getByRole('table', { name: 'Holdings' });
    for (const coin of new Set(file.entries.map((entry) => entry.coin)))
      await expect(holdings.getByRole('button', { name: coin })).toBeVisible();
    expect.soft(thereErrors, `requests that failed: ${thereFailed.join(', ') || 'none'}`).toEqual([]);
  } finally {
    await device.close();
  }
});

test('an empty tab says nothing is written down and links to the record page', async ({ page }) => {
  await openKeep(page);
  await save(page).click();
  await expect(keepStatus(page)).toContainText('No purchases are written down in this tab.');
  await expect(keepStatus(page).getByRole('link', { name: 'Write down a purchase' })).toHaveAttribute(
    'href',
    '/en/record',
  );
  expectNoPageError();
});

test('a purchase without units stays out of the file, the status counts it and the bar stays never kept', async ({
  page,
}) => {
  // The record page first, so Back returns to it.
  await openRecord(page);
  await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), [
    RECORD_KEY,
    JSON.stringify({ v: 1, country: null, purchases: [seeded('1', '0.0011'), seeded('2', null)] }),
  ] as const);
  await openKeep(page);
  const event = page.waitForEvent('download');
  await save(page).click();
  expect((await event).suggestedFilename()).toBe(FILE_NAME);
  await expect(keepStatus(page)).toContainText(`${FILE_NAME} was handed to your browser`);
  await expect(keepStatus(page)).toContainText(
    'Purchases not in the file: 1. A purchase without units is left out: type its units on the record page to include it.',
  );

  // The left-out purchase is in no file, so the keep island writes no stamp and the bar still says closing can erase it.
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/record$/);
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  const bar = page.locator('section[data-keep-bar]');
  await expect(bar.locator('p')).toHaveText(NEVER);
  await expect(bar.getByRole('link', { name: 'Keep this record' })).toHaveAttribute('href', '/en/keep');
  expect(await page.evaluate((key) => sessionStorage.getItem(key), KEPT_KEY)).toBeNull();
  expectNoPageError();
});

test('a tab whose every purchase lacks units downloads nothing and says no file was written', async ({ page }) => {
  await seedRecord(page, [seeded('1', null), seeded('2', null)]);
  const downloads: string[] = [];
  page.on('download', (download) => downloads.push(download.suggestedFilename()));
  await save(page).click();
  await expect(keepStatus(page)).toHaveText(
    'No file was written: no purchase in this tab can go in it. A purchase without units is left out: type its units on the record page to include it.',
  );
  await expect(keepStatus(page)).not.toContainText('was handed to your browser');
  await expect(keepStatus(page)).not.toContainText('Purchases not in the file');
  expect(downloads).toEqual([]);
  expectNoPageError();
});

// ADR-0036, the Reading of 2026-12-10: the record page lists none of the eight coins Kraken lists in US dollars only,
// but a tab's record can still hold one, and the record file restores in the app with the same purchases.
test('a record holding NEXO, which the record page no longer lists, downloads with it and is stamped kept', async ({
  page,
}, testInfo) => {
  // A kept NEXO line as the record page wrote it: its units estimated from Kraken's US dollar close, so all three
  // day flags hold; a purchase the schema refuses would be dropped before the download.
  const nexo = { ...seeded('1', '5'), coin: 'NEXO', estimated: true, krakenOnly: true, fromUsd: true };
  await seedRecord(page, [nexo, seeded('2', '0.0011')]);
  const event = page.waitForEvent('download');
  await save(page).click();
  const download = await event;
  await expect(keepStatus(page)).toContainText(`${FILE_NAME} was handed to your browser`);
  await expect(keepStatus(page)).not.toContainText('Purchases not in the file');
  const path = testInfo.outputPath(FILE_NAME);
  await download.saveAs(path);
  const file = JSON.parse(readFileSync(path, 'utf8')) as { entries: { coin: string }[] };
  expect(file.entries.map((entry) => entry.coin).sort()).toEqual(['BTC', 'NEXO']);
  expect(await page.evaluate((key) => sessionStorage.getItem(key), KEPT_KEY)).not.toBeNull();
  expectNoPageError();
});

test('the request log of the keep page carries no amount, date or units', async ({ page }) => {
  await writeRecord(page);
  requests = [];
  await openKeep(page);
  const event = page.waitForEvent('download');
  await save(page).click();
  await event;
  await page.waitForLoadState('networkidle');
  const origin = new URL(page.url()).origin;
  expect(requests.length).toBeGreaterThan(0);
  for (const request of requests) {
    const url = new URL(request.url());
    if (url.protocol === 'blob:') continue;
    expect(url.origin, request.url()).toBe(origin);
    expect(request.method(), request.url()).toBe('GET');
    expect(url.search, request.url()).toBe('');
    expect(request.postData(), request.url()).toBeNull();
    expect(decodeURIComponent(request.url()), request.url()).not.toMatch(FROM_RECORD);
    expect(url.pathname, request.url()).not.toMatch(/^\/(?:api|data)\//);
    expect(request.resourceType(), request.url()).not.toMatch(/^(?:fetch|xhr)$/);
    if (request.resourceType() === 'script') expect(url.pathname, request.url()).toMatch(/^\/assets\/islands\//);
  }
});

/** The second typed purchase, in any form a request could carry it. */
const SECOND = /(?<![\w.])250(?![\w.])|2025-06-02|02\/06\/2025/;

test('the record page’s Keep bar says never kept, then handed at a time, then changed, and a reload keeps it', async ({
  page,
  context,
}) => {
  await openRecord(page);
  const bar = page.locator('section[data-keep-bar]');
  await expect(bar).toBeHidden();
  await typePurchase(page, '100', '2025-03-01', 1);
  await expect(bar).toBeVisible();
  // Never kept: two paragraphs, the link's and then the sentence's, the sentence on its own line under the link.
  await expect(bar.locator('p')).toHaveText(NEVER);
  const link = await bar.locator('p').first().boundingBox();
  const sentence = await bar.locator('p').nth(1).boundingBox();
  expect(sentence?.y).toBeGreaterThanOrEqual((link?.y ?? Number.POSITIVE_INFINITY) + (link?.height ?? 0));
  await bar.getByRole('link', { name: 'Keep this record' }).click();
  await expect(page).toHaveURL(/\/en\/keep$/);
  await expect(save(page)).toBeVisible();
  const event = page.waitForEvent('download');
  await save(page).click();
  await event;
  await expect(keepStatus(page)).toContainText('was handed to your browser at');

  // Back: Playwright's Chromium runs with the page cache off and WebKit loads the page afresh here too, so this is a
  // fresh load, and the bar reads the stamp the keep page wrote under its own key.
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/record$/);
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(bar).toContainText('The record file was handed to your browser at 12:00 on ');
  await expect(bar.locator('p')).toHaveCount(1);
  const [time, date] = await bar.locator('time').allTextContents();
  expect(time).toBe('12:00');
  expect(date).toMatch(/\d{4}/);
  await expect(bar.getByRole('link')).toHaveCount(0);
  const stamp = await page.evaluate((key) => sessionStorage.getItem(key), KEPT_KEY);
  expect(JSON.parse(stamp ?? 'null')).toMatchObject({ v: 1, at: expect.any(String), digest: expect.any(String) });
  const stored = JSON.parse((await page.evaluate((key) => sessionStorage.getItem(key), RECORD_KEY)) ?? 'null');
  expect(Object.keys(stored).sort()).toEqual(['country', 'purchases', 'v']);

  // A restore from the page cache, as a browser with it on does after Back: the bar shows what storage holds now.
  const restore = () =>
    page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  await page.evaluate((key) => sessionStorage.removeItem(key), KEPT_KEY);
  await restore();
  await expect(bar.locator('p')).toHaveText(NEVER);
  await page.evaluate(([key, value]) => sessionStorage.setItem(key, value), [KEPT_KEY, stamp ?? ''] as const);
  await restore();
  await expect(bar).toContainText('The record file was handed to your browser at 12:00 on ');

  // A purchase typed after the file was handed: the stamp stays, the bar says the record changed and links the keep
  // page again.
  await typePurchase(page, '250', '2025-06-02', 2);
  await expect(bar.locator('p')).toHaveText(CHANGED);
  expect(await page.evaluate((key) => sessionStorage.getItem(key), KEPT_KEY)).toBe(stamp);
  await expect(bar.getByRole('link', { name: 'Keep the changed record' })).toHaveAttribute('href', '/en/keep');
  await page.reload();
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(bar.locator('p')).toHaveText(CHANGED);
  expectNoPageError();
  expect(await violations(page)).toEqual([]);

  // A new tab holds no record, so no bar.
  const other = await context.newPage();
  await openRecord(other);
  await expect(other.locator('section[data-keep-bar]')).toBeHidden();
  await other.close();

  // Nothing typed left the device: no amount, units or date in any request.
  const origin = new URL(page.url()).origin;
  expect(requests.length).toBeGreaterThan(0);
  for (const request of requests) {
    const url = new URL(request.url());
    if (url.protocol === 'blob:') continue;
    expect(url.origin, request.url()).toBe(origin);
    expect(request.method(), request.url()).toBe('GET');
    expect(url.search, request.url()).toBe('');
    expect(request.postData(), request.url()).toBeNull();
    expect(decodeURIComponent(request.url()), request.url()).not.toMatch(FROM_RECORD);
    expect(decodeURIComponent(request.url()), request.url()).not.toMatch(SECOND);
  }
});
