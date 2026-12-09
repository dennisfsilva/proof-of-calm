import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import { test } from './support';

// The record page's dated copy (#771's settled copy; the evaluator's findings on #800): the lines' days held name the
// day they count to, filled from the same device day in the same pass, and the credit line names the last published
// close. The page never says the closes' end twice on one screen: where the chart's no-closes line would say it too,
// the chart's line yields. Desktop and iphone, as record.spec.ts: the island does not depend on more.

const PATH = '/en/record';
const DAY_MS = 86_400_000;
// The last published close, read from the dataset's index at test time, so the dates follow the daily refresh.
const index = JSON.parse(
  readFileSync(new URL('../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
) as { coins: { coin: string; last: string }[] };
const LAST = index.coins.find((each) => each.coin === 'BTC')?.last ?? '';
const plus = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
// The device's day: two days past the last close, as record.spec.ts fixes it.
const TODAY = plus(LAST, 2);
const BOUGHT = '2025-03-01';
const held = (date: string) => (Date.parse(`${TODAY}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / DAY_MS;
/** A date as the page writes it in English: the day, the short month and the year, joined by no-break spaces. */
const written = (date: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`))
    .replaceAll(' ', ' ');

test.use({ timezoneId: 'Europe/Lisbon' });

test.beforeEach(async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on the projects this flow leaves out, not a disabled test
  test.skip(!['desktop', 'iphone'].includes(testInfo.project.name), 'the island runs the same on every viewport');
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
const lines = (page: Page) => page.locator('form ol > li');
const heldTo = (page: Page) => page.locator('[data-held-to]');
const credit = (page: Page) => page.locator('[data-credit-line]');
const gapLine = (page: Page) => page.locator('figure[data-chart] [data-gap-line]');

async function open(page: Page) {
  await page.goto(PATH);
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
}

/** Chooses the coin by clicking its option, fills a purchase in, presses Write down and waits for its line. */
async function writeDown(page: Page, coin: { id: string; query: string }, date: string) {
  const before = await lines(page).count();
  const field = page.getByRole('combobox', { name: 'Coin' });
  await field.fill(coin.query);
  await page.locator(`#record-coin-${coin.id}`).click();
  await expect(page.locator(`#record-coin-${coin.id}`)).toHaveAttribute('aria-selected', 'true');
  await page.getByLabel('Paid (€)').fill('100');
  await page.getByLabel('Purchase date').fill(date);
  await page.getByRole('button', { name: 'Write down' }).click();
  await expect(lines(page)).toHaveCount(before + 1);
}
const BITCOIN = { id: 'BTC', query: 'bit' };
const ETHEREUM = { id: 'ETH', query: 'ethereum' };

test('the lines say once which day their time held counts to, the device’s day, and count each line to it', async ({
  page,
}) => {
  await open(page);
  await expect(heldTo(page)).toBeHidden();
  await writeDown(page, BITCOIN, BOUGHT);
  const day = plus(LAST, 1);
  await writeDown(page, BITCOIN, day);
  await expect(heldTo(page)).toHaveCount(1);
  await expect(heldTo(page)).toBeVisible();
  await expect(heldTo(page)).toHaveText(`Time held is counted to ${written(TODAY)}.`);
  await expect(heldTo(page).locator('time')).toHaveAttribute('datetime', TODAY);
  await expect(lines(page).filter({ hasText: written(BOUGHT) })).toContainText(`${held(BOUGHT)} days held`);
  await expect(lines(page).filter({ hasText: written(day) })).toContainText(`${held(day)} day held`);
  // Another country shows no holding-period day, and the line still says what the days count to.
  await page
    .locator('fieldset label')
    .filter({ has: page.getByRole('radio', { name: 'Another country' }) })
    .click();
  await expect(heldTo(page)).toHaveText(`Time held is counted to ${written(TODAY)}.`);
  expect(await violations(page)).toEqual([]);
});

test('the credit line ends with a full stop and names the last published close', async ({ page }) => {
  await open(page);
  await writeDown(page, BITCOIN, BOUGHT);
  await expect(credit(page)).toBeVisible();
  await expect(credit(page)).toHaveText(
    new RegExp(`^Reference closes[^.]+\\. The reference closes end on ${written(LAST)}\\.$`),
  );
  await expect(page.getByText(/the reference closes end on/i).filter({ visible: true })).toHaveCount(1);
  expect(await violations(page)).toEqual([]);
});

test('a purchase of a coin the page no longer lists leaves the credit line its full stop and names no end', async ({
  page,
}) => {
  await open(page);
  await writeDown(page, BITCOIN, BOUGHT);
  // A dataset deploy dropped a coin the tab's record still holds: the record keeps its purchase, the index no end.
  await page.evaluate(() => {
    const key = 'poc.page-record';
    const record = JSON.parse(sessionStorage.getItem(key) ?? '{}') as { purchases: { id: string; coin: string }[] };
    const [first] = record.purchases;
    if (first) record.purchases.push({ ...first, id: `${first.id}-gone`, coin: 'GONE' });
    sessionStorage.setItem(key, JSON.stringify(record));
  });
  await page.reload();
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
  await expect(lines(page)).toHaveCount(2);
  await expect(credit(page)).toBeVisible();
  await expect(credit(page)).toHaveText(/^Reference closes[^.]+\.$/);
  await expect(page.getByText(/the reference closes end on/i).filter({ visible: true })).toHaveCount(0);
  expect(await violations(page)).toEqual([]);
});

test('the chart’s no-closes line yields to the credit line, so the closes’ end is said once', async ({ page }) => {
  // Ethereum's file ends a week early, so a record bought on the last close has no worth line, while Bitcoin's
  // estimate keeps the credit line on screen.
  await page.route('**/data/prices/ETH-EUR.json', async (route) => {
    const response = await route.fetch();
    const dataset = (await response.json()) as { days: { date: string }[] };
    const days = dataset.days.filter((each) => each.date <= plus(LAST, -7));
    await route.fulfill({ response, json: { ...dataset, days } });
  });
  await open(page);
  await writeDown(page, BITCOIN, LAST);
  await writeDown(page, ETHEREUM, LAST);
  const ether = lines(page).filter({ hasText: 'Ethereum' });
  await ether.getByRole('button', { name: /^Type the units / }).click();
  await ether.getByLabel('Units bought').fill('0.1');
  await ether.getByRole('button', { name: /^Save units / }).click();
  await expect(ether).toContainText('(typed by you)');
  await expect(credit(page)).toHaveText(new RegExp(`The reference closes end on ${written(LAST)}\\.$`));
  await expect(page.locator('figure[data-chart] path[data-worth]')).toHaveAttribute('d', '');
  await expect(gapLine(page)).not.toContainText(/reference closes end on/i);
  await expect(page.getByText(/the reference closes end on/i).filter({ visible: true })).toHaveCount(1);
  expect(await violations(page)).toEqual([]);
});

test('when the record’s coins end on different days, the no-closes line names the coin that ends first', async ({
  page,
}) => {
  // Ethereum's closes end a week before Bitcoin's, in the page's index and in its file, so a purchase after that end has
  // no worth line, while a Bitcoin line can still show an estimate from a later close.
  const early = plus(LAST, -7);
  await page.route(`**${PATH}`, async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    const body = html.replace(/(id="record-coin-ETH"[^>]*?data-last=")[^"]+"/, `$1${early}"`);
    await route.fulfill({ response, body });
  });
  await page.route('**/data/prices/ETH-EUR.json', async (route) => {
    const response = await route.fetch();
    const dataset = (await response.json()) as { days: { date: string }[] };
    const days = dataset.days.filter((each) => each.date <= early);
    await route.fulfill({ response, json: { ...dataset, days } });
  });
  await open(page);
  await expect(page.locator('#record-coin-ETH')).toHaveAttribute('data-last', early);
  await writeDown(page, BITCOIN, LAST);
  await writeDown(page, ETHEREUM, plus(early, 1));
  const ether = lines(page).filter({ hasText: 'Ethereum' });
  await ether.getByRole('button', { name: /^Type the units / }).click();
  await ether.getByLabel('Units bought').fill('0.1');
  await ether.getByRole('button', { name: /^Save units / }).click();
  await expect(ether).toContainText('(typed by you)');
  await expect(page.locator('figure[data-chart] path[data-worth]')).toHaveAttribute('d', '');
  await expect(gapLine(page)).toHaveText(
    `No worth line yet: the reference closes for Ethereum end on ${written(early)}, and the line starts with the next close for every coin held.`,
  );
  // The credit line names no one day for coins that end on different days.
  await expect(credit(page)).toHaveText(/^Reference closes[^.]+\.$/);
  expect(await violations(page)).toEqual([]);
});
