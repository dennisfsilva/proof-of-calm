import { readFileSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';
import recordEn from '../../../packages/app/src/messages/en/record.json' with { type: 'json' };
import recordPt from '../../../packages/app/src/messages/pt-PT/record.json' with { type: 'json' };
import { test } from './support';

// The record page's long view in each of its languages where it is narrowest (ADR-0022, the Reading of 2026-12-09):
// its two axis dates sit in an overlay svg, side by side under the plot, where no text wraps, so each must stay apart
// from the other and inside the figure at 360 px and at 125 % text. pt-PT's long date ('1 de março de 2025') ran over
// its neighbour there; the axis writes the locale's short month instead (docs/CONTENT-STYLE.md §4). Its own file
// rather than record-language.spec.ts, which the language rule in playwright.config.ts keeps off the narrow projects.

const DAY_MS = 86_400_000;
const index = JSON.parse(
  readFileSync(new URL('../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
) as { coins: { coin: string; last: string }[] };
const LAST = index.coins.find((each) => each.coin === 'BTC')?.last ?? '';
const TODAY = new Date(Date.parse(`${LAST}T00:00:00Z`) + 2 * DAY_MS).toISOString().slice(0, 10);
const PAGES = [
  ['/pt/record', recordPt.page],
  ['/en/record', recordEn.page],
] as const;

test.use({ timezoneId: 'Europe/Lisbon' });

test.beforeEach(async ({ page }, testInfo) => {
  // biome-ignore lint/suspicious/noSkippedTests: a runtime skip on the projects this layout leaves out, not a disabled test
  test.skip(
    !['desktop', 'iphone', 'android-small', 'zoom-125'].includes(testInfo.project.name),
    'the narrowest widths and the widest text, with one desktop',
  );
  await page.clock.setFixedTime(new Date(`${TODAY}T12:00:00Z`));
});

/** A Bitcoin purchase typed in with the page's own labels, `messages` being the page's record messages. */
async function typePurchase(page: Page, messages: (typeof PAGES)[number][1], date: string) {
  const coin = page.getByRole('combobox', { name: messages.coin });
  await coin.fill('bit');
  await expect(coin).toHaveAttribute('aria-expanded', 'true');
  await coin.press('ArrowDown');
  await expect(coin).toHaveAttribute('aria-activedescendant', 'record-coin-BTC');
  await coin.press('Enter');
  await page.getByLabel(messages.paid).fill('100');
  await page.getByLabel(messages.date).fill(date);
  await page.getByRole('button', { name: messages.submit }).click();
  await expect(page.locator('form ol > li')).toHaveCount(1);
}

for (const [path, messages] of PAGES) {
  test(`${path}: the long view's two axis dates stay apart and inside the chart`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('form[method="dialog"]')).toHaveAttribute('data-ready', '');
    await typePurchase(page, messages, '2025-03-01');
    const figure = page.locator('figure[data-chart]');
    await expect(figure.locator('path[data-worth]')).toHaveAttribute('d', /^M/);
    const ticks = figure.locator('text[data-x-tick]');
    await expect(ticks).toHaveCount(2);
    for (const tick of await ticks.all()) await expect(tick).not.toHaveText('');
    // Each label's own box in its svg, placed by the svg's box on the page: WebKit's client rect of a text in an svg
    // without a viewBox is the figure's corner, whatever the text's x.
    const [frame, first, last] = await figure.evaluate((node) => {
      const place = (text: SVGTextElement) => {
        const own = text.getBBox();
        const svg = text.ownerSVGElement?.getBoundingClientRect() ?? new DOMRect();
        return { x: svg.x + own.x, width: own.width };
      };
      const [start, end] = [...node.querySelectorAll<SVGTextElement>('text[data-x-tick]')].map(place);
      const box = node.getBoundingClientRect();
      return [{ x: box.x, width: box.width }, start, end] as const;
    });
    if (first === undefined || last === undefined) throw new Error('two axis dates');
    const texts = await ticks.allTextContents();
    expect(first.x + first.width, `${texts.join(' | ')}: apart`).toBeLessThan(last.x);
    expect(first.x, 'the first date inside the figure').toBeGreaterThanOrEqual(frame.x);
    expect(last.x + last.width, 'the last date inside the figure').toBeLessThanOrEqual(frame.x + frame.width);
  });
}
