import type { CalendarDate, CoinId, Money, Price, Units } from '@proofofcalm/core';
import { type Dataset, DatasetSchema } from '@proofofcalm/data';
import { describe, expect, it } from 'vitest';
import { chartCredit, closeFor, pageCredit, pricedPurchase } from './closes.ts';
import { type Purchase, readRecord, writeRecord } from './record.ts';

// The day's own reference close for a purchase, never a neighbour's (packages/data/DATA-LICENSE.md: a missing day is
// never filled), and the credit line the record's purchases call for (its Credit section, as `creditOn` chooses one).

const day = (value: string) => value as CalendarDate;

// Copied from packages/data/prices/BTC-EUR.json as of 2026-12-08: 2018-01-12 has no entry, and the file ends on
// 2026-12-03. The last entry is a two-exchange day.
const BTC: Dataset = DatasetSchema.parse({
  coin: 'BTC',
  currency: 'EUR',
  days: [
    { date: '2018-01-11', close: '11420', sources: 1, only: 'kraken' },
    { date: '2018-01-13', close: '11764.8', sources: 1, only: 'kraken' },
    { date: '2025-03-01', close: '83020.3', sources: 1, only: 'kraken' },
    { date: '2026-12-03', close: '48805.215', sources: 2 },
  ],
});
// Copied from packages/data/prices/DCR-EUR.json as of 2026-12-08: Kraken's US dollar close converted at the ECB's rate.
const DCR: Dataset = DatasetSchema.parse({
  coin: 'DCR',
  currency: 'EUR',
  days: [{ date: '2026-05-22', close: '14.397585166', sources: 1, only: 'kraken', from: 'USD' }],
});

describe('closeFor', () => {
  it('reads the day’s own entry', () => {
    expect(closeFor(BTC, day('2025-03-01'))).toEqual({ close: '83020.3', krakenOnly: true, fromUsd: false });
    expect(closeFor(BTC, day('2026-12-03'))).toEqual({ close: '48805.215', krakenOnly: false, fromUsd: false });
    expect(closeFor(DCR, day('2026-05-22'))).toEqual({ close: '14.397585166', krakenOnly: true, fromUsd: true });
  });

  it('gives null on a missing day, never the close before or after it', () => {
    expect(closeFor(BTC, day('2018-01-12'))).toBeNull();
  });

  it('gives null after the file’s last day and before its first', () => {
    expect(closeFor(BTC, day('2026-12-04'))).toBeNull();
    expect(closeFor(BTC, day('2013-01-01'))).toBeNull();
  });
});

const bought = (units: string | null, krakenOnly = false, fromUsd = false): Purchase => ({
  id: 'p',
  coin: 'BTC' as CoinId,
  paid: '100' as Money,
  date: day('2025-03-01'),
  units: units as Units | null,
  estimated: true,
  krakenOnly,
  fromUsd,
});

describe('pricedPurchase', () => {
  const base = { id: 'p2', coin: 'AAVE' as CoinId, paid: '0.01' as Money, date: day('2021-01-10') };
  // closeFor on packages/data/prices/AAVE-EUR.json's 2021-01-10 as of 2026-12-09: Kraken's alone.
  const aaveDay = { close: '103.45' as Price, krakenOnly: true, fromUsd: false };

  it('keeps the day’s flags with the estimate', () => {
    expect(pricedPurchase({ ...base, paid: '100' as Money }, aaveDay, 4)).toEqual({
      ...base,
      paid: '100',
      units: '0.9666',
      estimated: true,
      krakenOnly: true,
      fromUsd: false,
    });
    expect(pricedPurchase(base, { close: '14.397585166' as Price, krakenOnly: true, fromUsd: true }, 8)).toMatchObject({
      units: '0.00069456',
      krakenOnly: true,
      fromUsd: true,
    });
  });

  it('gives no units and neither flag on a day with no close', () => {
    expect(pricedPurchase(base, null, 4)).toEqual({
      ...base,
      units: null,
      estimated: true,
      krakenOnly: false,
      fromUsd: false,
    });
  });

  it('drops the day’s flags when the estimate cuts to 0, so a reload keeps the whole record', () => {
    const priced = pricedPurchase(base, aaveDay, 4);
    expect(priced).toMatchObject({ units: null, krakenOnly: false, fromUsd: false });
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
      removeItem: (key: string) => void values.delete(key),
    };
    writeRecord(storage, { v: 1, country: null, purchases: [bought('0.001'), priced] });
    expect(readRecord(storage).purchases).toEqual([bought('0.001'), priced]);
  });
});

describe('pageCredit', () => {
  it('gives null when no purchase has units', () => {
    expect(pageCredit([])).toBeNull();
    expect(pageCredit([bought(null), bought(null)])).toBeNull();
  });

  it('credits the mean when no close is Kraken’s alone, and a purchase without units never counts', () => {
    expect(pageCredit([bought('0.001'), bought(null)])).toEqual({ kind: 'mean', fx: false });
  });

  it('credits Kraken when every close is Kraken’s alone, and mixed when some are', () => {
    expect(pageCredit([bought('0.001', true), bought(null)])).toEqual({ kind: 'kraken', fx: false });
    expect(pageCredit([bought('0.001', true), bought('0.002')])).toEqual({ kind: 'mixed', fx: false });
  });

  it('gives null when every purchase’s units are typed, and counts only the estimates beside typed units', () => {
    const typed: Purchase = { ...bought('0.5'), estimated: false };
    expect(pageCredit([typed])).toBeNull();
    expect(pageCredit([typed, bought(null)])).toBeNull();
    expect(pageCredit([typed, bought('0.001', true)])).toEqual({ kind: 'kraken', fx: false });
  });

  it('adds the FX part when a close is converted from US dollars', () => {
    expect(pageCredit([bought('2', true, true)])).toEqual({ kind: 'kraken', fx: true });
    expect(pageCredit([bought('2', true, true), bought('0.001', true)])).toEqual({ kind: 'kraken', fx: true });
    expect(pageCredit([bought('2', true, true), bought('0.001')])).toEqual({ kind: 'mixed', fx: true });
  });
});

describe('chartCredit', () => {
  const point = (date: string) => ({ date: day(date), value: '1' as Money });
  const btc = bought('0.001', true);

  // The integration read's repro: one purchase on 2025-03-01, a Kraken-only day, whose worth line reaches the
  // two-exchange days of late November 2026. The lines' credit is Kraken's; the chart's, chosen by its days, is mixed.
  it('credits the days the worth line draws, from its first to its last point, not the purchases’ days', () => {
    const series = [point('2025-03-01'), point('2026-12-03')];
    expect(pageCredit([btc])).toEqual({ kind: 'kraken', fx: false });
    expect(chartCredit([btc], [BTC], series)).toEqual({ kind: 'mixed', fx: false, usd: [] });
    expect(chartCredit([btc], [BTC], [point('2025-03-01')])).toEqual({ kind: 'kraken', fx: false, usd: [] });
  });

  it('counts a coin’s days from its own first purchase only, and names the coins with a converted day drawn, with the FX part', () => {
    const dcr: Purchase = { ...bought('2', true, true), coin: 'DCR' as CoinId, date: day('2026-05-22') };
    const series = [point('2025-03-01'), point('2026-05-22'), point('2026-12-03')];
    expect(chartCredit([btc, dcr], [BTC, DCR], series)).toEqual({ kind: 'mixed', fx: true, usd: ['DCR'] });
    const later: Purchase = { ...dcr, date: day('2026-06-01') };
    expect(chartCredit([btc, later], [BTC, DCR], series)).toEqual({ kind: 'mixed', fx: false, usd: [] });
  });

  it('gives null when no worth line is drawn', () => {
    expect(chartCredit([btc], [BTC], [])).toBeNull();
  });
});
