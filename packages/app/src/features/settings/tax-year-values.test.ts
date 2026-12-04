import type { CoinId, TaxYearCessions, TaxYearSnapshot } from '@proofofcalm/core';
import type { Dataset } from '@proofofcalm/data';
import { createTranslator } from 'use-intl/core';
import { describe, expect, it } from 'vitest';
import type { FileCloses } from '../../lib/closes/file-closes';
import closesEnglish from '../../messages/en/closes.json';
import english from '../../messages/en/settings.json';
import { cessionValueLines, snapshotValueLines, type UsdLine } from './tax-year-values';

// The header lines the French and Dutch files' values add (docs/DOMAIN.md §3.13): the credit of the coin-days the
// values use, the conversion line, and the notes on empty cells, over hand-made files. Synthetic figures only: round
// invented closes, no exchange's close (ADR-0036, Reading of 2026-11-27).

const t = createTranslator({ locale: 'en', messages: { settings: english }, namespace: 'settings.data.taxYear.file' });

const closesWords = createTranslator({ locale: 'en', messages: { closes: closesEnglish }, namespace: 'closes' });
const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
/** The line on closes converted from Kraken's US dollar closes, as tax-year.ts words it. */
const usdLine: UsdLine = (coins, fromEuros) =>
  closesWords('usdLine', {
    coins: list.format(coins),
    count: Number.POSITIVE_INFINITY,
    span: 'each',
    next: fromEuros ? 'fromEuros' : 'none',
  });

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

const UNAVAILABLE =
  'Not every reference close could be read when this file was saved, so the value cells that need one are empty. Save the file again to fill them.';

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
    expect(cessionValueLines(file, closes(), t, usdLine)).toEqual({
      values: [t('cessionValues'), 'Reference closes derived from Kraken and Bitstamp public data'],
      notes: [],
    });
  });

  it('adds the FX part and the conversion line after the credit when the closes were converted', () => {
    const file = cessions([{ date: '2026-03-10', holdings: [{ coin: 'BTC', source: 'close' }] }], []);
    const usd = closes({ converted: true, histories: { currency: 'USD', coins: {} } });
    expect(cessionValueLines(file, usd, t, usdLine).values).toEqual([
      t('cessionValues'),
      "Reference closes: Kraken's own daily closes, from Kraken public data · FX: ECB reference rates",
      "Reference closes and the values from them are in USD, converted from euros. Each close is converted at the ECB's reference rate of its date, or on a weekend or holiday at the last rate before it.",
    ]);
  });

  // Kraken's US dollar close converted to euros at the ECB's rate (`from: 'USD'`): its FX part and its own line, which
  // follows the credit and comes before the line on a conversion out of euros.
  it('a file using a converted day adds the FX part and the line; an unused one adds neither', () => {
    const DCR = dataset('DCR', [
      { date: '2026-03-10', close: '20', sources: 1, only: 'kraken', from: 'USD' },
      { date: '2026-03-11', close: '21', sources: 1, only: 'kraken', from: 'USD' },
    ] as Dataset['days']);
    const LINE =
      "DCR: Kraken's closes in US dollars, converted to euros at the ECB's reference rate of each day. A weekend or holiday uses the last rate before it.";
    const KRAKEN_FX = "Reference closes: Kraken's own daily closes, from Kraken public data · FX: ECB reference rates";
    const used = cessions([{ date: '2026-03-10', holdings: [{ coin: 'DCR', source: 'close' }] }], []);
    expect(cessionValueLines(used, closes({ datasets: [BTC, DCR] }), t, usdLine).values).toEqual([
      t('cessionValues'),
      KRAKEN_FX,
      LINE,
    ]);
    const usd = closes({ datasets: [BTC, DCR], converted: true, histories: { currency: 'USD', coins: {} } });
    const [, credit, line, fx] = cessionValueLines(used, usd, t, usdLine).values;
    // The conversion line after it says how a weekend reads, so the coins' line leaves its second sentence out.
    expect([credit, line, fx?.startsWith('Reference closes and the values from them are in USD')]).toEqual([
      KRAKEN_FX,
      LINE.slice(0, LINE.indexOf(' A weekend')),
      true,
    ]);
    const unused = cessions([{ date: '2026-03-10', holdings: [{ coin: 'ETH', source: 'close' }] }], []);
    expect(cessionValueLines(unused, closes({ datasets: [ETH, DCR] }), t, usdLine).values).toEqual([
      t('cessionValues'),
      'Reference closes derived from Kraken and Bitstamp public data',
    ]);
  });

  it('writes no credit and no conversion line when no value uses a close', () => {
    const file = cessions([{ date: '2026-03-10', holdings: [{ coin: 'ETH', source: 'sale' }] }], []);
    expect(cessionValueLines(file, closes({ converted: true }), t, usdLine).values).toEqual([t('cessionValues')]);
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
    expect(cessionValueLines(file, closes({ unavailable: true }), t, usdLine).notes).toEqual([
      UNAVAILABLE,
      'Empty value cells for ETH: no reference close dated 2026-05-02 was available when this file was saved.',
      'Empty value cells for SOL: no reference close dated 2026-04-01, 2026-05-02 was available when this file was saved.',
    ]);
  });

  it("says not every close could be read when one coin's file failed and another's filled its cells", () => {
    const file = cessions(
      [
        {
          date: '2026-03-10',
          holdings: [
            { coin: 'BTC', source: 'close' },
            { coin: 'ETH', source: null },
          ],
        },
      ],
      ['ETH'],
    );
    expect(cessionValueLines(file, closes({ unavailable: true, datasets: [BTC] }), t, usdLine)).toEqual({
      values: [t('cessionValues'), "Reference closes: Kraken's own daily closes, from Kraken public data"],
      notes: [
        UNAVAILABLE,
        'Empty value cells for ETH: no reference close dated 2026-03-10 was available when this file was saved.',
      ],
    });
  });

  it('names the ECB rates in a converted plan whose rates could not be read, and no credit or conversion line', () => {
    const file = cessions([{ date: '2026-03-10', holdings: [{ coin: 'BTC', source: null }] }], ['BTC']);
    const failedRates = closes({ histories: { currency: 'USD', coins: {} }, datasets: [], unavailable: true });
    expect(cessionValueLines(file, failedRates, t, usdLine)).toEqual({
      values: [t('cessionValues')],
      notes: [
        'Not every reference close or ECB rate could be read when this file was saved, so the value cells that need one are empty. Save the file again to fill them.',
        'Empty value cells for BTC: no reference close dated 2026-03-10 was available when this file was saved.',
      ],
    });
  });

  it('values the other coins as at 00:00 UTC on the next day, in sentences of their own', () => {
    expect(t('cessionValues')).toBe(
      "On holding rows, the coin sold is valued at its own sale price. Each other coin is valued at its reference close dated the sale day (the date column), as at 00:00 UTC on the next day. Reference closes are reference values, not prices traded at. value and estimated_portfolio_value are estimates to be checked and cover only the coins in this log. estimated_portfolio_value is empty when a value in the sale's block is empty or your log holds fewer units than the sale.",
    );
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
      ongoing: closing === null,
      rows: [{ coin: 'BTC' }, { coin: 'ETH' }],
    }) as unknown as TaxYearSnapshot;
  const COMMON =
    'The values are estimates to be checked and cover only the coins in this log. Reference closes are reference values, not prices traded at. A value is 0.00 where you held none, and a total is empty when one of its values is.';
  const EVE =
    "value_on_01-01 values units_on_01-01 at each coin's reference close dated 2025-12-31, as at 00:00 UTC on the next day.";

  it("names the eve's close, says the year end's cells stay empty, and credits the eve alone while the year runs", () => {
    const file = snapshot(null, value('2025-12-31', [{ coin: 'BTC', units: '1', value: '100' }]));
    expect(snapshotValueLines(file, closes(), t, usdLine)).toEqual({
      values: [
        `${EVE} value_on_12-31 and its total stay empty until the year has ended. ${COMMON}`,
        'Reference closes derived from Kraken and Bitstamp public data',
      ],
      notes: [],
    });
  });

  it("names the year end's reference close once the year has ended", () => {
    const file = snapshot(value('2026-12-31', [{ coin: 'BTC', units: '1', value: '300' }]));
    expect(snapshotValueLines(file, closes(), t, usdLine).values[0]).toBe(
      `${EVE} value_on_12-31 values units_on_12-31 at the reference close dated 2026-12-31. ${COMMON}`,
    );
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
    expect(snapshotValueLines(file, closes(), t, usdLine)).toEqual({
      values: [
        `${EVE} value_on_12-31 values units_on_12-31 at the reference close dated 2026-12-31. ${COMMON}`,
        "Reference closes derived from Kraken and Bitstamp public data, or Kraken's own close where it is the only one",
      ],
      notes: [
        'Empty value cells for ETH: no reference close dated 2025-12-31, 2026-12-31 was available when this file was saved.',
      ],
    });
  });

  it('never credits a coin held at 0 units', () => {
    const file = snapshot(value('2026-12-31', [{ coin: 'BTC', units: '0', value: '0' }]));
    expect(snapshotValueLines(file, closes(), t, usdLine).values).toHaveLength(1);
  });
});
