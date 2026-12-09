import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { createDateFormatter } from '@proofofcalm/app/features/record/site/island';
import type { CalendarDate } from '@proofofcalm/core';
import recordEn from '../../../packages/app/src/messages/en/record.json' with { type: 'json' };
import recordPt from '../../../packages/app/src/messages/pt-PT/record.json' with { type: 'json' };
import { test } from './support';

// The record page in the language its address gives (ADR-0045 Deviations of 2026-12-09): /pt/record and /pt/keep are
// pages in pt-PT whose island formats and reads in pt-PT, and /en/record stays English whatever the browser's
// language, with no redirect. Every word expected here is the merged message files', never typed Portuguese.

const DAY_MS = 86_400_000;
const index = JSON.parse(
  readFileSync(new URL('../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
) as { coins: { coin: string; last: string }[] };
const LAST = index.coins.find((each) => each.coin === 'BTC')?.last ?? '';
const TODAY = new Date(Date.parse(`${LAST}T00:00:00Z`) + 2 * DAY_MS).toISOString().slice(0, 10) as CalendarDate;
const FILE_NAME = `proof-of-calm-backup-${TODAY}.json`;
const PT = recordPt.page;
const ptDate = createDateFormatter('pt-PT');
/** A message's words before its first tag, as the page shows them before the filled part. */
const lead = (message: string) => message.slice(0, message.indexOf('<'));

test.use({ timezoneId: 'Europe/Lisbon' });

test.beforeEach(async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on the projects this flow leaves out, not a disabled test
  test.skip(!['desktop', 'iphone', 'android-small'].includes(testInfo.project.name), 'the same on every viewport');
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

/** The record page at `path` with its island started. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
}

/** A Bitcoin purchase typed in with the page's own labels, `messages` being the page's record messages. */
async function typePurchase(page: Page, messages: typeof PT, paid: string, date: string) {
  const coin = page.getByRole('combobox', { name: messages.coin });
  await coin.fill('bit');
  await expect(coin).toHaveAttribute('aria-expanded', 'true');
  await coin.press('ArrowDown');
  await expect(coin).toHaveAttribute('aria-activedescendant', 'record-coin-BTC');
  await coin.press('Enter');
  await page.getByLabel(messages.paid).fill(paid);
  await page.getByLabel(messages.date).fill(date);
  await page.getByRole('button', { name: messages.submit }).click();
  await expect(lines(page)).toHaveCount(1);
}

test('/pt/record is in pt-PT: its dates and amounts read and show in pt-PT, and its Keep bar reaches /pt/keep', async ({
  page,
}) => {
  // The pt-PT date differs from the English one, so the checks below cannot pass on an English island.
  expect(ptDate('2026-03-01' as CalendarDate)).not.toBe(createDateFormatter('en-GB')('2026-03-01' as CalendarDate));
  await open(page, '/pt/record');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(PT.title);
  await page
    .locator('fieldset label')
    .filter({ has: page.getByRole('radio', { name: PT.portugal }) })
    .click();
  // pt-PT's comma is the decimal point: 12,50 is twelve and a half.
  await typePurchase(page, PT, '12,50', '2025-03-01');
  const stored = await page.evaluate(() => sessionStorage.getItem('poc.page-record'));
  expect(JSON.parse(stored ?? 'null')).toMatchObject({ purchases: [{ paid: '12.5', date: '2025-03-01' }] });
  await expect(page.locator('[role="status"]').first()).toContainText('12,50');
  await expect(lines(page).first().locator('time[data-from]')).toHaveText(ptDate('2026-03-01' as CalendarDate));
  await expect(heldTo(page).locator('time')).toHaveText(ptDate(TODAY));

  const bar = page.locator('section[data-keep-bar]');
  const link = bar.getByRole('link', { name: PT.keep.link });
  await expect(link).toHaveAttribute('href', '/pt/keep');
  await link.click();
  await expect(page).toHaveURL(/\/pt\/keep$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(recordPt.keep.title);
  const save = page.getByRole('button', { name: recordPt.keep.file.save });
  await expect(save).toBeVisible();
  const event = page.waitForEvent('download');
  await save.click();
  expect((await event).suggestedFilename()).toBe(FILE_NAME);
  await expect(page.locator('#keep-status')).toContainText(ptDate(TODAY));
  expect(await violations(page)).toEqual([]);
});

test('/pt/record and /pt/keep scroll nothing sideways at 360 px, and axe finds nothing in light and dark', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ['/pt/record', '/pt/keep']) {
    await page.goto(path);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} ${colorScheme}: no horizontal page scroll`).toBeLessThanOrEqual(0);
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(axe.violations.map((violation) => `${path} ${colorScheme} ${violation.id}: ${violation.help}`)).toEqual(
        [],
      );
    }
    expect(await violations(page), path).toEqual([]);
  }
});

test.describe('a German browser', () => {
  test.use({ locale: 'de-DE' });

  test('on /en/record stays in English with no redirect, counts time held and shows no holding date', async ({
    page,
  }) => {
    await open(page, '/en/record');
    await expect(page).toHaveURL(/\/en\/record$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await typePurchase(page, recordEn.page, '100', '2025-03-01');
    await expect(lines(page).first()).toContainText(recordEn.page.line.heldOther.replace('<count></count>', '').trim());
    await expect(heldTo(page)).toBeVisible();
    await expect(heldTo(page)).toContainText(lead(recordEn.page.heldTo));
    await expect(heldTo(page).locator('time')).toHaveText(createDateFormatter('en-GB')(TODAY));
    await expect(lines(page).first().getByText(lead(recordEn.page.line.holding).trim())).toBeHidden();
    expect(await violations(page)).toEqual([]);
  });
});
