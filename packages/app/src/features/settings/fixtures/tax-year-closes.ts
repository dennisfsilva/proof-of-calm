// Reference closes for the tax-year files' tests (tax-year.test.ts) over the plan of lib/services/fixtures.ts: the
// dataset files of BTC and ETH, their index and the ECB's dollar rates, as the site would serve them from
// packages/data/prices. Synthetic figures only: round invented values, no exchange's close and no ECB rate
// (ADR-0036, Reading of 2026-11-27).
import type { Dataset, DatasetIndex, FxFile } from '@proofofcalm/data';
import { closesPath, INDEX_PATH, ratesPath } from '../../../lib/closes/reference-closes';

/**
 * BTC has a close on 2025-12-31 (the eve of 2026), on the fixture's sale day 2026-09-20 and on 2026-12-31, that
 * last one Kraken's alone; ETH none on 2026-10-10, so a sale that day leaves its holding without a value.
 */
export const TAX_YEAR_DATASETS: readonly Dataset[] = [
  {
    coin: 'BTC',
    currency: 'EUR',
    days: [
      { date: '2025-12-31', close: '50000', sources: 2 },
      { date: '2026-09-20', close: '60000', sources: 2 },
      { date: '2026-12-31', close: '70000', sources: 1, only: 'kraken' },
    ],
  },
  {
    coin: 'ETH',
    currency: 'EUR',
    days: [
      { date: '2025-12-31', close: '2000', sources: 2 },
      { date: '2026-09-20', close: '2400', sources: 2 },
      { date: '2026-12-31', close: '3000', sources: 2 },
    ],
  },
] as Dataset[];

export const TAX_YEAR_INDEX: DatasetIndex = {
  currency: 'EUR',
  coins: TAX_YEAR_DATASETS.map(({ coin, days }) => ({
    coin,
    first: days[0]?.date ?? '',
    last: days.at(-1)?.date ?? '',
  })),
} as DatasetIndex;

/** One rate on Friday 2026-09-18, carried to the sale on Sunday 2026-09-20. */
export const TAX_YEAR_USD_RATES: FxFile = {
  base: 'EUR',
  currency: 'USD',
  days: [{ date: '2026-09-18', rate: '1.5' }],
} as FxFile;

/** Serves the files above at the site's paths, 404 for any other; a path in `offline` fails as the network would. */
export function closesFetcher(offline: readonly string[] = []): typeof fetch {
  const files = new Map<string, unknown>([
    [INDEX_PATH, TAX_YEAR_INDEX],
    [ratesPath('USD'), TAX_YEAR_USD_RATES],
    ...TAX_YEAR_DATASETS.map((dataset): [string, unknown] => [closesPath(dataset.coin), dataset]),
  ]);
  return async (input) => {
    const path = String(input);
    if (offline.includes(path)) throw new TypeError('Failed to fetch');
    const body = files.get(path);
    return new Response(JSON.stringify(body ?? {}), {
      status: body === undefined ? 404 : 200,
      headers: { 'content-type': 'application/json' },
    });
  };
}
