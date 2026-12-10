import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, type Request } from '@playwright/test';
import { fixture, krakenLedger, zipOf } from './record-files';
import { test } from './support';

// The record page's "Read a file" (#770; .claude/rules/record-page.md; ADR-0045 Deviations of 2026-12-09, the split
// build): the exchange readers load as the island's lazy chunk on the first read, the file is read on the device, and
// no request carries a row of it. Desktop and iphone, as record.spec.ts: the island does not depend on more.

const PATH = '/en/record';
const DAY_MS = 86_400_000;
const index = JSON.parse(
  readFileSync(new URL('../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
) as { coins: { coin: string; last: string }[] };
const LAST = index.coins.find((each) => each.coin === 'BTC')?.last ?? '';
const TODAY = new Date(Date.parse(`${LAST}T00:00:00Z`) + 2 * DAY_MS).toISOString().slice(0, 10);
const written = (date: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
    .replaceAll(' ', ' ');

const KRAKEN = {
  name: 'kraken-synthetic-2025-12.csv',
  mimeType: 'text/csv',
  buffer: Buffer.from(fixture('kraken-synthetic-2025-12.csv')),
};
const TRADE_REPUBLIC = {
  name: 'trade-republic-synthetic.csv',
  mimeType: 'text/csv',
  buffer: Buffer.from(fixture('trade-republic-synthetic.csv')),
};
/** What the files hold that no request may carry: their free text, ids, name, amounts and dates. */
const FROM_FILE =
  /SENTINEL|00000000-0000-4000|synthetic|49\.92|50\.92|100\.26|25\.37|2026-05-04|2025-12-01|04\/05\/2026/;
/** The lazy chunk the island's dynamic import loads (scripts/bundle-islands.ts). */
const READERS = /\/assets\/islands\/chunks\/record-file-[A-Z0-9]{8}\.js$/;

let requests: Request[] = [];
let errors: string[] = [];

test.use({ timezoneId: 'Europe/Lisbon' });

/** The tag of the layout tests, which run on every project of the matrix; the flows run on desktop and iphone. */
const EVERY_VIEWPORT = '@every-viewport';

test.beforeEach(async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on the projects this flow leaves out, not a disabled test
  test.skip(
    !testInfo.tags.includes(EVERY_VIEWPORT) && !['desktop', 'iphone'].includes(testInfo.project.name),
    'the island runs the same on every viewport',
  );
  requests = [];
  errors = [];
  page.on('request', (request) => requests.push(request));
  page.on('pageerror', (error) => errors.push(error.message));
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
const input = (page: Page) => page.locator('#record-file-input');
const result = (page: Page) => page.locator('#record-file-result');
const left = (page: Page) => page.locator('#record-file-left');
const other = (page: Page) => page.locator('#record-file-other');
const lines = (page: Page) => page.locator('form ol > li');
const status = (page: Page) => page.locator('[role="status"]');
const readers = () => requests.filter((request) => READERS.test(new URL(request.url()).pathname));

async function open(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(page.locator('#record-file')).toBeVisible();
}

/** Reads a file and waits for the result that replaces "Reading the file." */
async function read(page: Page, file: Parameters<Page['setInputFiles']>[1]) {
  await input(page).setInputFiles(file);
  await expect(result(page)).not.toHaveText(/^$|^Reading the file\.$/);
}

/** No request but the page's own files and a coin's price file, and none carrying a row of the file. */
async function expectNothingLeft() {
  for (const request of requests) {
    const { pathname } = new URL(request.url());
    expect(
      // WebKit fetches the page's linked manifest on load; it carries nothing of the page.
      pathname.startsWith('/assets/') ||
        // A coin's closes, at the record page's counted path only (ADR-0063).
        /^\/data\/p\/[A-Z0-9]+-EUR\.json$/.test(pathname) ||
        pathname === PATH ||
        pathname === '/manifest.webmanifest',
      pathname,
    ).toBe(true);
    expect(pathname).not.toContain('door');
    const carried = [request.url(), JSON.stringify(await request.allHeaders()), request.postData() ?? ''].join('\n');
    expect(carried, request.url()).not.toMatch(FROM_FILE);
  }
}

/**
 * The page raised no error. On the iphone project Windows WebKit can report an unhandled fetch of a price file as a
 * page error (CLAUDE.md's lessons): such an error is named by its request before it is called a defect.
 */
function expectNoPageError(projectName: string) {
  const unexplained = projectName === 'iphone' ? errors.filter((each) => !/Load failed|fetch/i.test(each)) : errors;
  expect(unexplained).toEqual([]);
}

test('Read a file loads the readers once, on the first read, and Kraken’s ledger becomes its lines', async ({
  page,
}, testInfo) => {
  await open(page);
  expect(readers()).toEqual([]);
  await read(page, KRAKEN);
  await expect(lines(page)).toHaveCount(6);
  await expect(result(page)).toContainText(
    'Your Kraken file was read. Purchases written down: 6. Already in this record, not written down again: 0.',
  );
  await expect(result(page)).toContainText("Each date is the day in this device's time zone, Europe/Lisbon.");
  const bought = lines(page).filter({ hasText: written('2025-12-01') });
  await expect(bought).toContainText('(from your Kraken file)');
  await expect(bought).toContainText('€100.26');
  await expect(status(page)).toContainText(/^Written down: 6 purchases, /);
  await expect(left(page)).toBeVisible();
  await expect(left(page).locator('summary')).toHaveText('Rows left out: 34');
  await left(page).locator('summary').click();
  await expect(left(page).locator('li')).toHaveText([
    'Coins received with no purchase, such as rewards or coins sent in: rows 14, 15, 16, and 21.',
    'Coins sent out: row 22.',
    'Sales: rows 8 and 9.',
    'Money with no coin, such as deposits, withdrawals, card payments, or interest: rows 23, 24, 33, 42, and 43.',
    'Moves within the exchange, such as between its wallets: rows 17, 18, 19, 20, and 28.',
    'Coin-for-coin trades, which give no amount in euros: rows 12 and 13.',
    'Rows of a trade whose other row is not in the file: rows 34, 44, and 45.',
    'Rows that could not be read: rows 35, 36, 38, 39, 40, 41, and 48.',
    'Rows of other types: row 25.',
    'Purchases paid in a currency other than euros, which the page does not convert: rows 10, 11, 46, and 47.',
  ]);
  await expect(left(page).locator('[data-sales-note]')).toBeVisible();
  await expect(other(page)).toBeHidden();
  expect(readers()).toHaveLength(1);
  await expectNothingLeft();
  expectNoPageError(testInfo.project.name);
  expect(await violations(page)).toEqual([]);
});

test('Kraken’s ledger as a ZIP gives the same lines as its CSV file', async ({ page }) => {
  await open(page);
  await read(page, {
    name: 'ledgers.zip',
    mimeType: 'application/zip',
    buffer: zipOf(KRAKEN.name, KRAKEN.buffer.toString('utf8')),
  });
  await expect(lines(page)).toHaveCount(6);
  const zipped = await lines(page).allTextContents();
  await read(page, KRAKEN);
  await expect(result(page)).toContainText(
    'Purchases written down: 0. Already in this record, not written down again: 6.',
  );
  expect(await lines(page).allTextContents()).toEqual(zipped);
});

test('Trade Republic’s export gives its lines, the sales note and the door to other assets, and nothing leaves', async ({
  page,
}, testInfo) => {
  await open(page);
  await read(page, TRADE_REPUBLIC);
  await expect(lines(page)).toHaveCount(3);
  await expect(lines(page).filter({ hasText: written('2026-05-04') })).toContainText('(from your Trade Republic file)');
  await expect(lines(page).filter({ hasText: written('2026-05-04') })).toContainText('€50.92');
  await expect(left(page).locator('summary')).toHaveText('Rows left out: 12');
  await expect(left(page).locator('[data-sales-note]')).toBeAttached();
  await expect(left(page).locator('[data-sales-note]')).not.toHaveAttribute('hidden');
  await expect(other(page)).toBeVisible();
  await expect(other(page)).toContainText('This file also holds purchases of assets other than crypto: 1.');
  await expect(other(page).getByRole('link')).toHaveAttribute('href', '/en/door/other-assets');
  await expectNothingLeft();
  expectNoPageError(testInfo.project.name);
  expect(await violations(page)).toEqual([]);

  // Read again: nothing is added, and the summary says why.
  await read(page, TRADE_REPUBLIC);
  await expect(result(page)).toContainText(
    'Purchases written down: 0. Already in this record, not written down again: 3.',
  );
  await expect(result(page)).not.toContainText('time zone');
  await expect(lines(page)).toHaveCount(3);
  expect(readers()).toHaveLength(1);

  // A reload keeps the file's lines; what the read said goes with the page.
  await page.reload();
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(lines(page)).toHaveCount(3);
  await expect(lines(page).first()).toContainText('(from your Trade Republic file)');
  await expect(left(page)).toBeHidden();
  await expect(other(page)).toBeHidden();
});

test('a ZIP with no CSV file and a picture are refused, each with its own words, and add no line', async ({ page }) => {
  await open(page);
  await read(page, { name: 'notes.zip', mimeType: 'application/zip', buffer: zipOf('notes.txt', 'nothing here') });
  await expect(result(page)).toHaveText(/^This ZIP file holds no CSV file, so it was not read\./);
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489', 'hex');
  await read(page, { name: 'picture.png', mimeType: 'image/png', buffer: png });
  await expect(result(page)).toHaveText(/^This file is not a Kraken ledger or a Trade Republic transaction export/);
  await expect(lines(page)).toHaveCount(0);
  await expect(left(page)).toBeHidden();
});

test('a file over the cap is refused before the readers load', async ({ page }) => {
  await open(page);
  await input(page).setInputFiles({ name: 'big.csv', mimeType: 'text/csv', buffer: Buffer.alloc(2_000_001, 0x41) });
  await expect(result(page)).toHaveText(/^This file is larger than 2 MB, so it was not read\./);
  expect(readers()).toEqual([]);
  await expect(lines(page)).toHaveCount(0);
});

test('a file past the purchase cap is refused, its counts grouped as the locale writes them', async ({ page }) => {
  await open(page);
  await read(page, {
    name: 'ledgers.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(krakenLedger({ purchases: 2001 })),
  });
  await expect(result(page)).toHaveText(
    /^With this file the record would hold 2,001 purchases\. The page keeps at most 2,000,/,
  );
  await expect(lines(page)).toHaveCount(0);
});

test('when the readers fail to load the read says so, and Write down still works', async ({ page }) => {
  await page.route(READERS, (route) => route.abort());
  await open(page);
  await read(page, KRAKEN);
  await expect(result(page)).toHaveText('The file could not be read. Reload the page, then read it again.');
  await expect(lines(page)).toHaveCount(0);
  const coin = page.getByRole('combobox', { name: 'Coin' });
  await coin.fill('bit');
  await coin.press('ArrowDown');
  await coin.press('Enter');
  await page.getByLabel('Paid (€)').fill('100');
  await page.getByLabel('Purchase date').fill('2025-03-01');
  await page.getByRole('button', { name: 'Write down' }).click();
  await expect(lines(page)).toHaveCount(1);
});

test('a hostile file adds no markup, raises no error and leaves the row out as unreadable', async ({
  page,
}, testInfo) => {
  const [header = '', buy = ''] = fixture('trade-republic-synthetic.csv').split('\n');
  const hostile = buy
    .replaceAll('"SENTINEL-name"', '"<img src=x onerror=alert(1)><b>name</b>"')
    .replace('"BTC"', '"<img src=x onerror=alert(2)><b>BTC</b>"')
    .replace('"00000000-0000-4000-8000-000000000001"', '"00000000-0000-4000-8000-000000000099')
    .replace(/"SENTINEL-mcc"$/, '"SENTINEL-mcc');
  const text = [header, buy, hostile].join('\n');
  await open(page);
  const before = await page.locator('img, b').count();
  await read(page, { name: 'export.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  await expect(lines(page)).toHaveCount(1);
  await expect(left(page).locator('li')).toContainText(['Rows that could not be read: row 3.']);
  expect(await page.locator('img, b').count()).toBe(before);
  expectNoPageError(testInfo.project.name);
  expect(await violations(page)).toEqual([]);
});

test('a buy whose fee is all that was paid is left out as unreadable, and adds no line', async ({ page }) => {
  await open(page);
  await read(page, {
    name: 'ledgers.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(krakenLedger({ purchases: 1, feeOnly: 1 })),
  });
  await expect(lines(page)).toHaveCount(1);
  await left(page).locator('summary').click();
  await expect(left(page).locator('li')).toHaveText(['Rows that could not be read: rows 4 and 5.']);
});

test('a group of more than ten rows names the first ten and how many more', async ({ page }) => {
  await open(page);
  await read(page, {
    name: 'ledgers.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(krakenLedger({ purchases: 1, rewards: 13 })),
  });
  await expect(lines(page)).toHaveCount(1);
  await left(page).locator('summary').click();
  await expect(left(page).locator('li')).toHaveText([
    'Coins received with no purchase, such as rewards or coins sent in: rows 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, and 3 more.',
  ]);
});

/**
 * How far the summary's words start from its left edge, in ems of its font: the width of the disclosure marker the
 * browser draws before them, whether as ::marker or WebKit's details marker. 0 when no marker is drawn.
 */
const markerEms = (page: Page) =>
  left(page)
    .locator('summary')
    .evaluate((summary) => {
      const range = document.createRange();
      range.selectNodeContents(summary);
      const words = [...range.getClientRects()].filter((rect) => rect.width > 0);
      const start = Math.min(...words.map((rect) => rect.left));
      return (
        (start - summary.getBoundingClientRect().left) / Number(getComputedStyle(summary).fontSize.replace('px', ''))
      );
    });

/** The space between two elements, the second below the first, in CSS pixels. */
const space = (above: Locator, below: Locator) =>
  Promise.all([above.boundingBox(), below.boundingBox()]).then(
    ([a, b]) => (b?.y ?? 0) - ((a?.y ?? 0) + (a?.height ?? 0)),
  );

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });

    test(`after a read at the project’s viewport the rows left out show their marker, nothing scrolls sideways and axe finds nothing (${colorScheme})`, {
      tag: EVERY_VIEWPORT,
    }, async ({ page }) => {
      await open(page);
      await read(page, TRADE_REPUBLIC);
      await expect(lines(page)).toHaveCount(3);
      // Closed, the summary shows that it opens: a marker before its words.
      await expect(left(page).locator('summary')).toBeVisible();
      expect(await markerEms(page)).toBeGreaterThanOrEqual(0.5);
      await left(page).locator('summary').click();
      await expect(left(page)).toHaveAttribute('open', '');
      expect(await markerEms(page)).toBeGreaterThanOrEqual(0.5);
      // The sales note keeps the list's spacing below its last item.
      const items = left(page).locator('li');
      const between = await space(items.nth(0), items.nth(1));
      expect(between).toBeGreaterThan(0);
      expect(await space(items.last(), left(page).locator('[data-sales-note]'))).toBeGreaterThanOrEqual(between - 0.5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(
        0,
      );
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(axe.violations).toEqual([]);
    });
  });
}
