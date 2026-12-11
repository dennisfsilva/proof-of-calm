import { readFileSync } from 'node:fs';
import { expect, type Page, type Request } from '@playwright/test';
import { test } from './support';

// The record page (docs/ROADMAP.md M3; .claude/rules/record-page.md; ADR-0045 Deviations of 2026-12-09): a script
// island on the prerendered page. Nothing leaves the device but the request for a coin's price file; the record lives
// in the tab's sessionStorage; the clock is read once, in the device's time zone. Every test listens for CSP
// violations from the first script on, because WebKit refuses some controls under the hashed policy that Chromium
// allows, and csp.spec.ts runs on desktop only. Desktop and iphone: the island does not depend on more.

const PATH = '/en/record';
const DAY_MS = 86_400_000;
// Bitcoin's last published close, read at test time, so the dates follow the dataset's daily refresh.
const index = JSON.parse(
  readFileSync(new URL('../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
) as {
  coins: { coin: string; last: string }[];
};
const LAST = index.coins.find((each) => each.coin === 'BTC')?.last ?? '';
const plus = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const TODAY = plus(LAST, 2);
const BOUGHT = '2025-03-01';
const HELD = (Date.parse(`${TODAY}T00:00:00Z`) - Date.parse(`${BOUGHT}T00:00:00Z`)) / DAY_MS;
// The typed values, in any form a request could carry them.
const TYPED = /(?<![\w.])100(?![\w.])|2025-03-01|01\/03\/2025/;
/** A date as the page writes it in English: the day, the short month and the year, joined by no-break spaces. */
const written = (date: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
    .replaceAll(' ', '\u00a0');

let requests: Request[] = [];

test.use({ timezoneId: 'Europe/Lisbon' });

test.beforeEach(async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on the projects this flow leaves out, not a disabled test
  test.skip(!['desktop', 'iphone'].includes(testInfo.project.name), 'the island runs the same on every viewport');
  requests = [];
  page.on('request', (request) => requests.push(request));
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
const coinField = (page: Page) => page.getByRole('combobox', { name: 'Coin' });
const paidField = (page: Page) => page.getByLabel('Paid (€)');
const dateField = (page: Page) => page.getByLabel('Purchase date');
const submit = (page: Page) => page.getByRole('button', { name: 'Write down' });
const lines = (page: Page) => page.locator('form ol > li');
// The record's status line: the file part's result is an output, whose implicit role is status too.
const status = (page: Page) => page.locator('[role="status"]');
const computedFrom = (page: Page) => page.getByText(/^Computed from your dates under /);

/**
 * Chooses a country as a person does, by clicking its chip: the radio itself is visually hidden under the chip's label,
 * so a click aimed at the radio lands on nothing a person can see.
 */
async function choose(page: Page, name: string) {
  await page
    .locator('fieldset label')
    .filter({ has: page.getByRole('radio', { name }) })
    .click();
  await expect(page.getByRole('radio', { name })).toBeChecked();
}

/** The page with its island started: the form is shown and the boot script has loaded the island's module. */
async function open(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('script[type="module"][src^="/assets/islands/record-"]')).toHaveCount(1);
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
}

/** Searches for Bitcoin, chooses it with the keyboard, fills a purchase in and presses Write down. */
async function enter(page: Page, date = BOUGHT) {
  await coinField(page).fill('bit');
  await expect(coinField(page)).toHaveAttribute('aria-expanded', 'true');
  await coinField(page).press('ArrowDown');
  await expect(coinField(page)).toHaveAttribute('aria-activedescendant', 'record-coin-BTC');
  await coinField(page).press('Enter');
  await expect(page.locator('#record-coin-BTC')).toHaveAttribute('aria-selected', 'true');
  await paidField(page).fill('100');
  await dateField(page).fill(date);
  await submit(page).click();
}

/**
 * Writes a purchase down and waits until its line is in the list: the island resets the fields in the same task that
 * adds the line, so the next call starts on an empty form and never meets the island busy with this one.
 */
async function writeDown(page: Page, date = BOUGHT) {
  const before = await lines(page).count();
  await enter(page, date);
  await expect(lines(page)).toHaveCount(before + 1);
}

test('a purchase is written down with its estimate, days held and Portugal’s date, and only the price file leaves', async ({
  page,
}) => {
  await open(page);
  const before = requests.length;
  await choose(page, 'Portugal');
  // LEGAL §4: Portugal's block stands beside the record's lines where the dates show, so not before a dated line.
  await expect(computedFrom(page)).toBeHidden();
  await writeDown(page);
  await expect(computedFrom(page)).toBeVisible();
  const line = lines(page).first();
  await expect(line).toContainText("(estimated from the day's reference close)");
  await expect(line).toContainText(`${HELD} days held`);
  await expect(line).toContainText(`Out of Portugal's holding period from ${written('2026-03-01')}`);
  await expect(line.locator('time[data-from]')).toHaveAttribute('datetime', '2026-03-01');
  await expect(status(page)).toContainText(/^Written down: 1 purchase, /);
  await expect(coinField(page)).toBeFocused();
  const after = requests.slice(before);
  expect(
    after.map((request) => new URL(request.url()).pathname).filter((path) => !path.startsWith('/assets/')),
  ).toEqual(['/data/p/BTC-EUR.json']);
  for (const request of after) {
    const carried = [request.url(), JSON.stringify(await request.allHeaders()), request.postData() ?? ''].join('\n');
    expect(carried, request.url()).not.toMatch(TYPED);
  }
  expect(await violations(page)).toEqual([]);
});

test('a reload keeps the line, the chip and the status, and a new tab starts empty', async ({ page, context }) => {
  await open(page);
  await choose(page, 'Portugal');
  await writeDown(page);
  const said = await status(page).textContent();
  await page.reload();
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(lines(page)).toHaveCount(1);
  await expect(page.getByRole('radio', { name: 'Portugal' })).toBeChecked();
  await expect(status(page)).toHaveText(said ?? '');
  const other = await context.newPage();
  await other.goto(PATH);
  await expect(other.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(other.locator('form ol > li')).toHaveCount(0);
  expect(await violations(page)).toEqual([]);
});

test('no chip is checked at load, and another country shows no date', async ({ page }) => {
  await open(page);
  for (const name of ['Portugal', 'Another country']) await expect(page.getByRole('radio', { name })).not.toBeChecked();
  await choose(page, 'Another country');
  await writeDown(page);
  await expect(lines(page).first()).toContainText(`${HELD} days held`);
  await expect(lines(page).first().locator('[data-holding]')).toBeHidden();
  await expect(page.locator('[data-portugal]')).toBeHidden();
  expect(await violations(page)).toEqual([]);
});

test('a purchase after the last close names the missing close and asks for nothing', async ({ page }) => {
  await open(page);
  const before = requests.length;
  const day = plus(LAST, 1);
  await writeDown(page, day);
  await expect(lines(page).first()).toContainText(`Bitcoin has no reference close on ${written(day)}.`);
  expect(requests.slice(before).filter((request) => request.url().includes('/data/'))).toEqual([]);
  expect(await violations(page)).toEqual([]);
});

const chart = (page: Page) => page.locator('figure[data-chart]');
const worthPath = (page: Page) => chart(page).locator('path[data-worth]');
const gapLine = (page: Page) => chart(page).locator('[data-gap-line]');
const dataLine = (page: Page) => chart(page).locator('[data-chart-data]');
const money = '€[\\d,]+\\.\\d\\d';
/** The gap sentence on the worth series' last day, which is the last day with a close. */
const gapOn = (date: string) =>
  new RegExp(
    `^Worth ${money} on ${written(date)}, (${money} (above|below)|the same as) the ${money} put in by that day\\.$`,
  );
/** Types units over the line of the purchase dated `date` and saves them. */
async function typeUnits(page: Page, date: string, units: string) {
  const line = lines(page).filter({ hasText: written(date) });
  await line.getByRole('button', { name: /^Type the units / }).click();
  await line.getByLabel('Units bought').fill(units);
  await line.getByRole('button', { name: /^Save units / }).click();
  await expect(line).toContainText('(typed by you)');
}

test('the long view draws the money put in and the worth, says the gap and dates its closes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page);
  await expect(chart(page)).toBeHidden();
  await writeDown(page);
  await expect(chart(page)).toBeVisible();
  // The lines' viewBox svg and the labels' svg over it, both hidden from assistive technology.
  await expect(chart(page).locator('svg')).toHaveCount(2);
  for (const svg of await chart(page).locator('svg').all()) await expect(svg).toHaveAttribute('aria-hidden', 'true');
  await expect(chart(page).locator('path[data-put-in]')).toHaveAttribute('d', /^M/);
  await expect(worthPath(page)).toHaveAttribute('d', /^M/);
  await expect(chart(page).locator('[data-legend="worth"]')).toBeVisible();
  await expect(gapLine(page)).toHaveText(gapOn(LAST));
  // LEGAL §4 and §9 (a): the data line's credit is chosen by the days the chart draws (DATA-LICENSE, Credit), and
  // 2025-03-01 is Kraken's close alone while the last days are the two exchanges' mean.
  await expect(dataLine(page)).toHaveText(
    `Reference closes derived from Kraken and Bitstamp public data, or Kraken's own close where it is the only one, ${written(BOUGHT)} to ${written(LAST)}. Past performance is not a reliable indicator of future results.`,
  );
  // Bitcoin's days hold no close converted from US dollars, so no FX part and no line naming such coins.
  await expect(chart(page).locator('[data-chart-usd]')).toBeHidden();
  const { scroll, width } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    width: document.documentElement.clientWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(width);
  // ADR-0022 and DESIGN §5: the tick labels keep their rendered size from 360 px to the page's widest chart, since
  // their svg has no viewBox to scale them. A computed font-size would not tell: it is the CSS value under a viewBox too.
  await expect(labelsSvg(page)).not.toHaveAttribute('viewBox', /.*/);
  const narrow = await renderedHeights(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(chart(page).locator('path[data-put-in]')).toHaveAttribute('d', /^M/);
  const wide = await renderedHeights(page);
  expect(Math.abs(wide.y - narrow.y)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(wide.x - narrow.x)).toBeLessThanOrEqual(0.5);
  expect(await violations(page)).toEqual([]);
});

const labelsSvg = (page: Page) => chart(page).locator('svg[data-labels]');
/** The rendered heights of the first y-tick and x-tick labels, in CSS pixels. */
async function renderedHeights(page: Page) {
  const height = async (selector: string) => (await chart(page).locator(selector).first().boundingBox())?.height ?? 0;
  const heights = { y: await height('text[data-y-tick]'), x: await height('text[data-x-tick]') };
  expect(heights.y).toBeGreaterThan(0);
  expect(heights.x).toBeGreaterThan(0);
  return heights;
}

test('a worth of one close on a chart of several days is a dot at least 8 px across at every width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page);
  await writeDown(page, LAST);
  const after = plus(LAST, 1);
  await writeDown(page, after);
  await typeUnits(page, after, '0.001');
  const dot = chart(page).locator('circle[data-worth-dot]');
  await expect(dot).toBeVisible();
  await expect(worthPath(page)).toHaveAttribute('d', '');
  const across = async () => {
    const box = await dot.boundingBox();
    return Math.min(box?.width ?? 0, box?.height ?? 0);
  };
  const narrow = await across();
  expect(narrow).toBeGreaterThanOrEqual(8);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(dot).toBeVisible();
  expect(Math.abs((await across()) - narrow)).toBeLessThanOrEqual(0.5);
  expect(await violations(page)).toEqual([]);
});

test('a purchase without units draws the put-in only and says so, and typing its units draws the worth', async ({
  page,
}) => {
  await open(page);
  await writeDown(page);
  const after = plus(LAST, 1);
  await writeDown(page, after);
  await expect(chart(page)).toBeVisible();
  await expect(chart(page).locator('path[data-put-in]')).toHaveAttribute('d', /^M/);
  await expect(gapLine(page)).toHaveText(
    'The chart draws no worth line while a purchase has no units: type them on its line below.',
  );
  await expect(worthPath(page)).toHaveAttribute('d', '');
  await expect(chart(page).locator('[data-legend="worth"]')).toBeHidden();
  await expect(dataLine(page)).toBeHidden();
  await typeUnits(page, after, '0.001');
  // The series ends at the last close, so the gap is said on that day.
  await expect(worthPath(page)).toHaveAttribute('d', /^M/);
  await expect(gapLine(page)).toHaveText(gapOn(LAST));
  await expect(dataLine(page)).toBeVisible();
  expect(await violations(page)).toEqual([]);
});

test('a record dated after the last close, with its units typed, says no day has a close', async ({ page }) => {
  await open(page);
  const after = plus(LAST, 1);
  await writeDown(page, after);
  await typeUnits(page, after, '0.001');
  await expect(gapLine(page)).toHaveText(
    `No worth line yet: the reference closes end on ${written(LAST)}, and the line starts with the next close for every coin held.`,
  );
  await expect(worthPath(page)).toHaveAttribute('d', '');
  await expect(dataLine(page)).toBeHidden();
  expect(await violations(page)).toEqual([]);
});

// The rewrite and the header rule of vercel.json, as tools/serve/vercel-local.ts serves them: a coin's file under
// /data/p/ is the file under /data/prices/, revalidated on every request, and no other name answers there.
test('a coin’s closes answer at /data/p/ as at /data/prices/, revalidated, and nothing else answers there', async ({
  request,
}) => {
  const counted = await request.get('/data/p/BTC-EUR.json');
  expect(counted.status()).toBe(200);
  expect(counted.headers()['cache-control']).toBe('public, max-age=0, must-revalidate');
  expect(counted.headers()['content-type']).toContain('application/json');
  expect(await counted.text()).toBe(await (await request.get('/data/prices/BTC-EUR.json')).text());
  for (const path of ['/data/p/NOPE-EUR.json', '/data/p/index.json', '/data/p/EUR-USD.json', '/data/p/btc-EUR.json']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

// ADR-0063 and session 6's fetch-order answer: every coin's closes go through /data/p/, the path the measurement record
// counts, which vercel.json rewrites to the file under /data/prices/; the page asks for nothing under /data/prices/.
test('every coin’s closes are asked for under /data/p/ alone, and no request carries what was typed', async ({
  page,
}) => {
  await open(page);
  const before = requests.length;
  await writeDown(page);
  await coinField(page).fill('ethereum');
  await page.locator('#record-coin-ETH').click();
  await expect(page.locator('#record-coin-ETH')).toHaveAttribute('aria-selected', 'true');
  await paidField(page).fill('100');
  await dateField(page).fill(BOUGHT);
  await submit(page).click();
  await expect(lines(page)).toHaveCount(2);
  const after = requests.slice(before);
  const asked = after.map((request) => new URL(request.url()).pathname);
  expect(asked.filter((path) => path.startsWith('/data/'))).toEqual(['/data/p/BTC-EUR.json', '/data/p/ETH-EUR.json']);
  for (const request of after) {
    const carried = [request.url(), JSON.stringify(await request.allHeaders()), request.postData() ?? ''].join('\n');
    expect(carried, request.url()).not.toMatch(TYPED);
  }
  expect(await violations(page)).toEqual([]);
});

test('a reload draws the long view again and asks only for the record’s coins, once', async ({ page }) => {
  await open(page);
  await writeDown(page);
  const before = requests.length;
  await page.reload();
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(worthPath(page)).toHaveAttribute('d', /^M/);
  await expect(gapLine(page)).toHaveText(gapOn(LAST));
  const asked = requests.slice(before).map((request) => new URL(request.url()).pathname);
  expect(asked.filter((path) => path.startsWith('/data/'))).toEqual(['/data/p/BTC-EUR.json']);
  for (const request of requests.slice(before)) expect(request.url()).not.toMatch(TYPED);
  expect(await violations(page)).toEqual([]);
});

// ADR-0036, the Reading of 2026-12-10: the eight coins Kraken lists in US dollars only left the page, NEXO among them.
// A tab's record that still holds such a purchase keeps it; its closes' file stays published, so the chart may ask
// for it, and nothing typed leaves.
test('a record holding a NEXO purchase keeps its line, the credit names no end, and the search finds no NEXO', async ({
  page,
}) => {
  await open(page);
  const purchase = {
    id: 'nexo-kept',
    coin: 'NEXO',
    paid: '100',
    date: '2026-11-02',
    units: '87.5',
    estimated: true,
    krakenOnly: true,
    fromUsd: true,
  };
  await page.evaluate((record) => sessionStorage.setItem('poc.page-record', JSON.stringify(record)), {
    v: 1,
    country: null,
    purchases: [purchase],
  });
  const before = requests.length;
  for (let reload = 0; reload < 2; reload += 1) {
    await page.reload();
    await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
    await expect(lines(page)).toHaveCount(1);
    await expect(lines(page).first().locator('[data-coin]')).toHaveText('NEXO');
  }
  const credit = page.locator('[data-credit-line]');
  await expect(credit).toBeVisible();
  await expect(credit).toHaveText(/^Reference closes[^.]+\.$/);
  await expect(page.getByText(/the reference closes end on/i).filter({ visible: true })).toHaveCount(0);
  await coinField(page).fill('nexo');
  await expect(coinField(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#record-coin-NEXO')).toHaveCount(0);
  await expect(page.getByRole('option').filter({ visible: true })).toHaveCount(0);
  await coinField(page).fill('bit');
  await expect(coinField(page)).toHaveAttribute('aria-expanded', 'true');
  const asked = requests.slice(before).map((request) => new URL(request.url()).pathname);
  expect(asked.filter((path) => path.startsWith('/data/') && path !== '/data/p/NEXO-EUR.json')).toEqual([]);
  for (const request of requests.slice(before)) {
    const carried = [request.url(), request.postData() ?? ''].join('\n');
    expect(carried, request.url()).not.toMatch(/(?<![\w.])100(?![\w.])|2026-11-02|02\/11\/2026|87\.5|nexo-kept|=nexo/i);
  }
  expect(await violations(page)).toEqual([]);
});

// The search lists none of the eight, but a line of one still takes the coin's name and decimals from the catalogue, so
// typed units are cut as the app cuts them (Decred: 4 decimals).
test('a record holding a Decred purchase names its line and refuses typed units finer than 4 decimals', async ({
  page,
}) => {
  await open(page);
  const bought = '2026-11-02';
  await page.evaluate((record) => sessionStorage.setItem('poc.page-record', JSON.stringify(record)), {
    v: 1,
    country: null,
    purchases: [
      {
        id: 'dcr-kept',
        coin: 'DCR',
        paid: '100',
        date: bought,
        units: '6.25',
        estimated: true,
        krakenOnly: true,
        fromUsd: true,
      },
    ],
  });
  await page.reload();
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  const line = lines(page).first();
  await expect(line.locator('[data-coin]')).toHaveText('Decred');
  const purchase = `of the purchase of Decred on ${written(bought)}`;
  await line.getByRole('button', { name: `Type the units ${purchase}`, exact: true }).click();
  const units = line.getByLabel('Units bought');
  await units.fill('6.12345');
  const save = line.getByRole('button', { name: `Save units ${purchase}`, exact: true });
  await save.click();
  await expect(units).toHaveAccessibleDescription(
    'Type the units bought, more than 0, with no more decimal places than 4.',
  );
  await expect(units).toHaveAttribute('aria-invalid', 'true');
  await units.fill('6.1234');
  await save.click();
  await expect(line).toContainText(/6\.1234\sDCR \(typed by you\)/);
  expect(await violations(page)).toEqual([]);
});

test('a field names its hint only while the hint shows', async ({ page }) => {
  await open(page);
  for (const field of [coinField(page), paidField(page), dateField(page), submit(page)]) {
    await expect(field).toHaveAccessibleDescription('');
  }
  await submit(page).click();
  await expect(coinField(page)).toHaveAccessibleDescription('Choose a coin from the list.');
  await expect(coinField(page)).toBeFocused();
  await expect(paidField(page)).toHaveAccessibleDescription('Type the amount paid in euros, more than 0.');
  await expect(dateField(page)).toHaveAccessibleDescription(/^Choose a date from /);
  await page.route('**/data/p/BTC-EUR.json', (route) => route.abort());
  await enter(page);
  await expect(submit(page)).toHaveAccessibleDescription(/^The coin's reference closes did not load\./);
  await expect(lines(page)).toHaveCount(0);
  for (const field of [coinField(page), paidField(page), dateField(page)]) {
    await expect(field).toHaveAccessibleDescription('');
  }
  await expect(submit(page)).toHaveAccessibleDescription(/^The coin's reference closes did not load\./);
  expect(await violations(page)).toEqual([]);
});

test('the foot keeps the Risk link without the site line, and the Sources link opens a new tab', async ({ page }) => {
  await open(page);
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'Read the risk disclosure' })).toHaveAttribute('href', '/risk');
  await expect(footer).not.toContainText('Data and tools, not advice.');
  await expect(page.locator('[data-portugal] a[href^="https://"]')).toHaveAttribute('target', '_blank');
});

// The trust block (docs/LEGAL.md §4, The public record page): after the record, the owner's own two lines,
// its source link opening the public repository in a new tab, nothing typed in any request, and no sideways scroll.
test('the trust block follows the record, its source link opens a new tab, and nothing typed leaves', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page);
  const before = requests.length;
  await writeDown(page);
  const trust = page.getByRole('region', { name: 'About Proof of Calm' });
  await trust.scrollIntoViewIfNeeded();
  await expect(trust).toBeVisible();
  await expect(trust.getByText('Proof of Calm is built by one person in Portugal.')).toBeVisible();
  await expect(trust.getByText('Its builder pays its costs. It has no investors and shows no ads.')).toBeVisible();
  await expect(trust).not.toContainText('[Owner:');
  await expect(trust).toContainText("The site's host receives your internet address with each request.");
  const source = trust.getByRole('link', { name: 'Source code' });
  await expect(source).toHaveAttribute('href', 'https://github.com/dennisfsilva/proof-of-calm');
  await expect(source).toHaveAttribute('target', '_blank');
  await expect(source).toHaveAttribute('rel', /\bnoopener\b/);
  for (const request of requests.slice(before)) {
    const carried = [request.url(), JSON.stringify(await request.allHeaders()), request.postData() ?? ''].join('\n');
    expect(carried, request.url()).not.toMatch(TYPED);
  }
  const { scroll, width } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    width: document.documentElement.clientWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(width);
  expect(await violations(page)).toEqual([]);
});

test('the unchecked chip’s border holds 3:1 against the page in light and dark', async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: the chip's colours are the same on every viewport
  test.skip(testInfo.project.name !== 'iphone', 'measured once, on the iphone project');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await open(page);
    const ratio = await page.locator('label:has(input[value="other"]) > span').evaluate((chip) => {
      const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const rgb = (color: string) => {
        if (canvas === null) return [0, 0, 0, 0];
        canvas.clearRect(0, 0, 1, 1);
        canvas.fillStyle = color;
        canvas.fillRect(0, 0, 1, 1);
        return [...canvas.getImageData(0, 0, 1, 1).data];
      };
      let back = chip.parentElement;
      while (back !== null && rgb(getComputedStyle(back).backgroundColor)[3] === 0) back = back.parentElement;
      const luminance = (color: string) => {
        const [r = 0, g = 0, b = 0] = rgb(color).map((value) => {
          const c = value / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const border = luminance(getComputedStyle(chip).borderTopColor);
      const ground = luminance(back === null ? 'white' : getComputedStyle(back).backgroundColor);
      return (Math.max(border, ground) + 0.05) / (Math.min(border, ground) + 0.05);
    });
    expect(ratio, colorScheme).toBeGreaterThanOrEqual(3);
  }
});

test('typed units replace the estimate, the credit goes with it, and a reload keeps them', async ({ page }) => {
  await open(page);
  await writeDown(page);
  const before = requests.length;
  const line = lines(page).first();
  // Each line's buttons name their purchase, so a list's buttons differ for a screen reader.
  const purchase = `of the purchase of Bitcoin on ${written(BOUGHT)}`;
  const edit = line.getByRole('button', { name: `Type the units ${purchase}`, exact: true });
  await expect(edit).toHaveAttribute('aria-expanded', 'false');
  await edit.click();
  await expect(edit).toHaveAttribute('aria-expanded', 'true');
  const units = line.getByLabel('Units bought');
  await expect(units).toBeFocused();
  await units.fill('0.000000001');
  const save = line.getByRole('button', { name: `Save units ${purchase}`, exact: true });
  await save.click();
  await expect(units).toHaveAccessibleDescription(
    'Type the units bought, more than 0, with no more decimal places than 8.',
  );
  await expect(units).toHaveAttribute('aria-invalid', 'true');
  await units.fill('0,5');
  await save.click();
  await expect(line).toContainText(/0\.50000000\sBTC \(typed by you\)/);
  await expect(line).not.toContainText('estimated');
  await expect(page.locator('[data-credit-line]')).toBeHidden();
  await expect(line.getByRole('button', { name: `Type the units ${purchase}`, exact: true })).toBeFocused();
  // Typing units asks for nothing.
  expect(requests.slice(before).map((request) => request.url())).toEqual([]);
  expect(await violations(page)).toEqual([]);
  await page.reload();
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(lines(page).first()).toContainText(/0\.50000000\sBTC \(typed by you\)/);
  expect(await violations(page)).toEqual([]);
});

test('Remove takes a line away at once, the status names it and counts the rest, and a reload keeps one', async ({
  page,
}) => {
  await open(page);
  await writeDown(page);
  await writeDown(page, '2025-03-15');
  const before = requests.length;
  // Newest first: the 15 Mar line, then the 1 Mar line.
  await lines(page)
    .first()
    .getByRole('button', { name: `Remove the purchase of Bitcoin on ${written('2025-03-15')}` })
    .click();
  await expect(lines(page)).toHaveCount(1);
  // The status says once what the removal did, then the remaining total.
  await expect(status(page)).toContainText(
    new RegExp(`^Removed: the purchase of Bitcoin on ${written('2025-03-15')}\\. Written down: 1 purchase, `),
  );
  const left = lines(page)
    .first()
    .getByRole('button', { name: /^Remove the purchase of Bitcoin on / });
  await expect(left).toBeFocused();
  // A units save next says the total without the removal.
  await lines(page)
    .first()
    .getByRole('button', { name: /^Type the units / })
    .click();
  await lines(page).first().getByLabel('Units bought').fill('0.5');
  await lines(page)
    .first()
    .getByRole('button', { name: /^Save units / })
    .click();
  await expect(lines(page).first()).toContainText('(typed by you)');
  await expect(status(page)).toContainText(/^Written down: 1 purchase, /);
  await expect(status(page)).not.toContainText('Removed');
  await page.reload();
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(lines(page)).toHaveCount(1);
  await expect(lines(page).first()).toContainText(written(BOUGHT));
  await lines(page)
    .first()
    .getByRole('button', { name: /^Remove / })
    .click();
  await expect(lines(page)).toHaveCount(0);
  await expect(coinField(page)).toBeFocused();
  // The last one removed: the removal alone, where the status was empty before.
  await expect(status(page)).toHaveText(`Removed: the purchase of Bitcoin on ${written(BOUGHT)}.`);
  // Remove and the units save ask for nothing; the reload asks once for the record's coin, so the long view can draw.
  const asked = requests.slice(before).map((request) => new URL(request.url()).pathname);
  expect(asked.filter((path) => path.startsWith('/data/'))).toEqual(['/data/p/BTC-EUR.json']);
  for (const request of requests.slice(before)) expect(request.url()).not.toMatch(TYPED);
  // The next Write down says the total without the removal.
  await writeDown(page);
  await expect(status(page)).toContainText(/^Written down: 1 purchase, /);
  await expect(status(page)).not.toContainText('Removed');
  expect(await violations(page)).toEqual([]);
});

test('two purchases on one day name the date once in the status', async ({ page }) => {
  await open(page);
  await writeDown(page);
  await writeDown(page);
  await expect(status(page)).toContainText(/^Written down: 2 purchases, /);
  await expect(status(page)).toContainText(` put in on ${written(BOUGHT)}; `);
  await expect(status(page)).not.toContainText(' from ');
  expect(await violations(page)).toEqual([]);
});

test('at 360 px every date in the lines and the status stays on one line', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page);
  await choose(page, 'Portugal');
  await writeDown(page);
  await writeDown(page, '2025-03-15');
  const dates = page.locator('form ol time, [role="status"] [data-slot="first"], [role="status"] [data-slot="last"]');
  await expect(dates).toHaveCount(6);
  for (const date of await dates.all()) {
    const { rects, text } = await date.evaluate((element) => ({
      rects: element.getClientRects().length,
      text: element.textContent ?? '',
    }));
    expect(rects, text).toBe(1);
    expect(text).not.toContain(' ');
  }
});

test('on a 360 × 780 phone the status shows after Write down without a scroll, above the fields', async ({ page }) => {
  // android-small's viewport: the cursor goes back to Coin, whose keyboard would cover a line under the button.
  await page.setViewportSize({ width: 360, height: 780 });
  await open(page);
  await writeDown(page);
  await expect(status(page)).toContainText(/^Written down: 1 purchase, /);
  await expect(coinField(page)).toBeFocused();
  const box = await status(page).boundingBox();
  expect(box).not.toBeNull();
  expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(780);
  expect(await violations(page)).toEqual([]);
});
