import type { Page } from '@playwright/test';
import { closesFetcher } from '../../../packages/app/src/features/settings/fixtures/tax-year-closes';

// The reference closes a French or Dutch plan's Settings reads (docs/DOMAIN.md §3.13): every request under
// /data/prices/ answers from the synthetic files of the tax-year tests (their index, BTC's and ETH's datasets),
// 404 for any other, so no spec reads the site's published closes and the tax-year files' values match the
// `-valued` expected files. Synthetic figures only (ADR-0036, Reading of 2026-11-27).

/** Serves /data/prices/ from the tax-year fixture's files for the rest of the page's life. */
export async function routeTaxYearCloses(page: Page) {
  const fetcher = closesFetcher();
  await page.route('**/data/prices/**', async (route) => {
    const response = await fetcher(new URL(route.request().url()).pathname);
    await route.fulfill({
      status: response.status,
      contentType: 'application/json',
      body: await response.text(),
    });
  });
}
