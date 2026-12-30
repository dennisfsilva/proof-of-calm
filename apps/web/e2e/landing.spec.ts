import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { test } from './support';

// The landing (docs/ROADMAP.md M3 Done when 12; ADR-0045 Deviations of 2026-12-11): `/` is the English record page in
// place, out of search by the header and the meta until the English landing page opens, with the record page's headline,
// its door line once and the Risk link, the form and the island. A record typed on `/` is the tab's record, the one
// /en/record shows, and the Keep bar leads to /en/keep. Desktop and iphone: the island does not depend on more.

const TITLE = 'A record of what you put into crypto and how long you have held it';
const DOOR =
  'Crypto can lose all its value. Proof of Calm writes down your purchases on this device; it gives no financial or tax advice and places no orders.';
const DAY_MS = 86_400_000;
// Bitcoin's last published close, read at test time, so the dates follow the dataset's daily refresh.
const index = JSON.parse(
  readFileSync(new URL('../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
) as { coins: { coin: string; last: string }[] };
const LAST = index.coins.find((each) => each.coin === 'BTC')?.last ?? '';
const TODAY = new Date(Date.parse(`${LAST}T00:00:00Z`) + 2 * DAY_MS).toISOString().slice(0, 10);

test.use({ timezoneId: 'Europe/Lisbon' });

test.beforeEach(async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on the projects this page leaves out, not a disabled test
  test.skip(!['desktop', 'iphone'].includes(testInfo.project.name), 'the page is the same on every viewport');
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

/** A page with the record island started: the form is shown and the boot script has loaded the island's module. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('script[type="module"][src^="/assets/islands/record-"]')).toHaveCount(1);
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
}

/** A Bitcoin purchase typed in, as a person does: the coin chosen from the search, then the amount and the date. */
async function typePurchase(page: Page) {
  const coin = page.getByRole('combobox', { name: 'Coin' });
  await coin.fill('bit');
  await expect(coin).toHaveAttribute('aria-expanded', 'true');
  await coin.press('ArrowDown');
  await expect(coin).toHaveAttribute('aria-activedescendant', 'record-coin-BTC');
  await coin.press('Enter');
  await page.getByLabel('Paid (€)').fill('100');
  await page.getByLabel('Purchase date').fill('2025-03-01');
  await page.getByRole('button', { name: 'Write down' }).click();
  await expect(lines(page)).toHaveCount(1);
}

test('/ is the record page out of search: the header, the meta, the headline, the door line once and the Risk link', async ({
  page,
}) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page).toHaveTitle(`${TITLE} · Proof of Calm`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TITLE);
  await expect(page.getByText(DOOR)).toHaveCount(1);
  const door = page.locator('main p').filter({ hasText: DOOR });
  await expect(door.getByRole('link', { name: 'Risk disclosure' })).toHaveAttribute('href', '/risk');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Read the risk disclosure' })).toHaveAttribute(
    'href',
    '/risk',
  );
  expect(await violations(page)).toEqual([]);
});

test('a purchase typed on / is written down with a dated line, and /en/record shows the same record', async ({
  page,
}) => {
  await open(page, '/');
  await typePurchase(page);
  await expect(page.locator('[role="status"]')).toContainText(/^Written down: 1 purchase, /);
  const line = lines(page).first();
  await expect(line).toContainText('Bitcoin');
  await expect(line.locator('time[data-bought]')).toHaveAttribute('datetime', '2025-03-01');
  const typed = await line.textContent();
  // The same tab's storage: the record typed on / is the one /en/record opens with.
  await open(page, '/en/record');
  await expect(lines(page)).toHaveCount(1);
  await expect(lines(page).first()).toHaveText(typed ?? '');
  expect(await violations(page)).toEqual([]);
});

test('the Keep bar on / leads to /en/keep', async ({ page }) => {
  await open(page, '/');
  await typePurchase(page);
  const bar = page.locator('section[data-keep-bar]');
  await expect(bar).toBeVisible();
  await bar.getByRole('link', { name: 'Keep this record' }).click();
  await expect(page).toHaveURL(/\/en\/keep$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Keep this record');
  expect(await violations(page)).toEqual([]);
});

test('at 360 px / scrolls nothing sideways, and axe finds nothing in light and dark', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page, '/');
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
