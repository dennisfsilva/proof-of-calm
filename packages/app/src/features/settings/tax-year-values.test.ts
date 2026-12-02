import type { CoinId, TaxYearCessions, TaxYearSnapshot } from '@proofofcalm/core';
import type { Dataset } from '@proofofcalm/data';
import { createTranslator } from 'use-intl/core';
import { describe, expect, it } from 'vitest';
import type { FileCloses } from '../../lib/closes/file-closes';
import english from '../../messages/en/settings.json';
import { cessionValueLines, snapshotValueLines } from './tax-year-values';

// The header lines the French and Dutch files' values add (docs/DOMAIN.md §3.13): the credit of the coin-days the
// values use, the conversion line, and the notes on empty cells, over hand-made files. Synthetic figures only: round
// invented closes, no exchange's close (ADR-0036, Reading of 2026-11-27).

const t = createTranslator({ locale: 'en', messages: { settings: english }, namespace: 'settings.data.taxYear.file' });

const dataset = (coin: string, days: Dataset['days']): Dataset => ({ coin, currency: 'EUR', days }) as Dataset;
const BTC = dataset('BTC', [
  { date: '2025-12-31', close: '100', sources: 2 },
  { date: '2026-03-10', close: '200', sources: 1, only: 'kraken' },
  { date: '2026-12-31', close: '300', sources: 1, only: 'kraken' },
] as Dataset['days']);
const ETH = dataset('ETH', [{ date: '2026-03-10', close: '10', sources: 2 }] as Dataset['days']);

const closes = (overrides: Partial<FileCloses> = {}): FileCloses => ({
  histories: { currency: 'EUR', coins: {} },
  datasets: [BTC, ETH],
  converted: false,
  unavailable: false,
  ...overrides,
});

type Holding = { coin: string; source: 'sale' | 'close' | null };
const cessions = (sales: readonly { date: string; holdings: readonly Holding[] }[], missing: readonly string[]) =>
  ({ cessions: sales, missing }) as unknown as TaxYearCessions;

describe('cessionValueLines', () => {
  it("credits only the closes a holding row used, not the coin sold's own price", () => {
    const file = cessions(
      [
        {
          date: '2026-03-10',
          holdings: [
            { coin: 'BTC', source: 'sale' },
            { coin: 'ETH', source: 'close' },
          ],
        },
      ],
      [],
    );
    expect(cessionValueLines(file, closes(), t)).toEqual({
      values: [t('cessionValues'), 'Reference closes derived from Kraken and Bitstamp public data'],
      notes: [],
    });
  });

  it('adds the FX part and the conversion line after the credit when the closes were converted', () => {
    const file = cessions([{ date: '2026-03-10', holdings: [{ coin: 'BTC', source: 'close' }] }], []);
    expect(cessionValueLines(file, closes({ converted: true }), t).values).toEqual([
      t('cessionValues'),
      "Reference closes: Kraken's own daily closes, from Kraken public data · FX: ECB reference rates",
      t('fxLine'),
    ]);
  });

  it('writes no credit and no conversion line when no value uses a close', () => {
    const file = cessions([{ date: '2026-03-10', holdings: [{ coin: 'ETH', source: 'sale' }] }], []);
    expect(cessionValueLines(file, closes({ converted: true }), t).values).toEqual([t('cessionValues')]);
  });

  it('notes unavailable closes first, then each coin without a close in the order given, its dates sorted', () => {
    const file = cessions(
      [
        {
          date: '2026-05-02',
          holdings: [
            { coin: 'SOL', source: null },
            { coin: 'ETH', source: null },
          ],
        },
        { date: '2026-04-01', holdings: [{ coin: 'SOL', source: null }] },
      ],
      ['ETH', 'SOL'],
    );
    expect(cessionValueLines(file, closes({ unavailable: true }), t).notes).toEqual([
      t('closesUnavailable'),
      'Empty value cells for ETH: it has no reference close dated 2026-05-02.',
      'Empty value cells for SOL: it has no reference close dated 2026-04-01, 2026-05-02.',
    ]);
  });
});

describe('snapshotValueLines', () => {
  const value = (date: string, coins: readonly { coin: string; units: string; value: string | null }[]) => ({
    date,
    coins,
    missing: coins.filter((coin) => coin.value === null).map((coin) => coin.coin as CoinId),
  });
  const snapshot = (closing: ReturnType<typeof value> | null, opening = value('2025-12-31', [])) =>
    ({
      reference: '2026-01-01',
      span: { from: '2026-01-01', to: '2026-12-31' },
      opening,
      closing,
      rows: [{ coin: 'BTC' }, { coin: 'ETH' }],
    }) as unknown as TaxYearSnapshot;

  it("names the eve's close and the year end's, and credits the eve alone while the year runs", () => {
    const file = snapshot(null, value('2025-12-31', [{ coin: 'BTC', units: '1', value: '100' }]));
    expect(snapshotValueLines(file, closes(), t)).toEqual({
      values: [
        t('snapshotCloses', { opening: '01-01', closing: '12-31', eve: '2025-12-31', to: '2026-12-31' }),
        'Reference closes derived from Kraken and Bitstamp public data',
      ],
      notes: [],
    });
  });

  it('credits both kinds once the year has ended and notes a coin missing on both dates', () => {
    const file = snapshot(
      value('2026-12-31', [
        { coin: 'BTC', units: '1', value: '300' },
        { coin: 'ETH', units: '2', value: null },
      ]),
      value('2025-12-31', [
        { coin: 'BTC', units: '1', value: '100' },
        { coin: 'ETH', units: '2', value: null },
      ]),
    );
    expect(snapshotValueLines(file, closes(), t)).toEqual({
      values: [
        t('snapshotCloses', { opening: '01-01', closing: '12-31', eve: '2025-12-31', to: '2026-12-31' }),
        "Reference closes derived from Kraken and Bitstamp public data, or Kraken's own close where it is the only one",
      ],
      notes: ['Empty value cells for ETH: it has no reference close dated 2025-12-31, 2026-12-31.'],
    });
  });

  it('never credits a coin held at 0 units', () => {
    const file = snapshot(value('2026-12-31', [{ coin: 'BTC', units: '0', value: '0' }]));
    expect(snapshotValueLines(file, closes(), t).values).toHaveLength(1);
  });
});
