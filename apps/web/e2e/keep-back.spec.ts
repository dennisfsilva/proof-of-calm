import { expect } from '@playwright/test';
import { test } from './support';

// An answer to the question under the Portuguese What to keep costs nobody their ticks: the page stores none, but the
// browser keeps a page that was left in memory, and going back shows it as it stood. This holds only while nothing on
// the page makes it unfit for that memory, as an `unload` listener does. Playwright starts
// Chromium with that memory off, and its headless shell and its WebKit restored no page at all, not even a bare one
// (tried on 2026-12-31): so this runs in the full Chromium, on desktop only (playwright.config.ts).
test.use({ channel: 'chromium', launchOptions: { ignoreDefaultArgs: ['--disable-back-forward-cache'] } });

const TICKS = 5;

for (const answer of ['Sim', 'Não'])
  test(`«${answer}» and the way back: the ticks are still there`, async ({ page }) => {
    await page.goto('/pt/o-que-guardar-para-o-irs');
    const boxes = page.getByRole('checkbox');
    for (let row = 0; row < TICKS; row += 1) await boxes.nth(row).check();
    await page.getByRole('link', { name: answer, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Obrigado');
    // Not page.goBack(), which waits for a load that a page restored from memory never has.
    await page.evaluate(() => {
      setTimeout(() => history.back(), 0);
    });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('O que guardar da cripto para o IRS');
    // Null when the page came from memory; otherwise the browser's reasons, which a failure prints.
    const reasons = await page.evaluate(() => {
      const [entry] = performance.getEntriesByType('navigation');
      return JSON.stringify((entry as { notRestoredReasons?: unknown } | undefined)?.notRestoredReasons ?? null);
    });
    expect(reasons, 'why the page was not kept in memory').toBe('null');
    await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(TICKS);
  });
