import { expect, type Page } from '@playwright/test';
import { krakenLedger } from './record-files';
import { test } from './support';

// The record page's file read at its caps on a slow phone (docs/ENGINEERING.md §4, "The record page's file read"; #770):
// Kraken ledgers of 250 to 2,000 purchases and rewards-only ledgers of 5, 2 and 1 million bytes, each read on a fresh page with
// Chromium's CPU throttle at 6x standing in for the phone. The time runs from the input's change event to the result
// first naming what the read did, the lazy chunk's load included, as the page measures them. It asserts only that the
// read finished; the figures are annotations, and the caps in limits.ts follow their medians (2,000 ms). Desktop project
// only, and only on request (FILE_CAP=1; apps/web/playwright.config.ts): the throttle is a Chromium DevTools command.
// A size above PAGE_MAX_PURCHASES is refused whole, so measuring one means building with a raised cap first.

const CPU_RATE = 6;
/** The byte caps tried, largest first: the first whose median stays within 2,000 ms is the cap. */
const BYTES = [5_000_000, 2_000_000, 1_000_000];
const PURCHASES = [250, 500, 1_000, 2_000];

test.use({ serviceWorkers: 'block', timezoneId: 'Europe/Lisbon' });
test.setTimeout(120_000);

/** The most staking rows a ledger of at most `bytes` holds. */
function rewardsWithin(bytes: number): string {
  const row = Buffer.byteLength(krakenLedger({ rewards: 2 })) - Buffer.byteLength(krakenLedger({ rewards: 1 }));
  const header = Buffer.byteLength(krakenLedger({}));
  return krakenLedger({ rewards: Math.floor((bytes - header) / row) });
}

/** Reads `text` as a file on the throttled page; the milliseconds from the change event to the result's first words. */
async function timeRead(page: Page, text: string): Promise<{ ms: number; said: string }> {
  await page.goto('/en/record');
  await expect(page.locator('form[data-ready]')).toBeAttached();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE });
  await page.evaluate(() => {
    const result = document.querySelector('#record-file-result');
    const times = { start: 0, end: 0, said: '' };
    (window as unknown as { capTimes: typeof times }).capTimes = times;
    document.addEventListener('change', () => (times.start = performance.now()), { capture: true });
    if (result === null) return;
    new MutationObserver(() => {
      const said = result.textContent?.trim() ?? '';
      if (times.end === 0 && said !== '' && said !== 'Reading the file.')
        Object.assign(times, { end: performance.now(), said });
    }).observe(result, { childList: true, subtree: true, characterData: true });
  });
  await page
    .locator('#record-file-input')
    .setInputFiles({ name: 'ledgers.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  await page.waitForFunction(() => (window as unknown as { capTimes: { end: number } }).capTimes.end > 0, null, {
    timeout: 100_000,
  });
  const times = await page.evaluate(
    () => (window as unknown as { capTimes: { start: number; end: number; said: string } }).capTimes,
  );
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  return { ms: Math.round(times.end - times.start), said: times.said };
}

for (const purchases of PURCHASES)
  test(`a Kraken ledger of ${purchases} purchases at ${CPU_RATE}x`, async ({ page }, testInfo) => {
    const { ms, said } = await timeRead(page, krakenLedger({ purchases }));
    testInfo.annotations.push({ type: 'file read', description: `${purchases} purchases: ${ms} ms (${said})` });
    console.info(`file cap: ${purchases} purchases ${ms} ms`);
    expect(said).toContain(String(purchases));
  });

for (const cap of BYTES)
  test(`a rewards-only Kraken ledger of at most ${cap} bytes at ${CPU_RATE}x`, async ({ page }, testInfo) => {
    const text = rewardsWithin(cap);
    const { ms, said } = await timeRead(page, text);
    const bytes = Buffer.byteLength(text);
    testInfo.annotations.push({ type: 'file read', description: `${bytes} bytes: ${ms} ms (${said})` });
    console.info(`file cap: ${bytes} bytes ${ms} ms`);
    expect(said).not.toContain('could not be read');
    console.info(`file cap said: ${said}`);
  });
