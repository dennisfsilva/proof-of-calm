import { describe, expect, it } from 'vitest';
import { anEntry, BTC, date, ETH, money, units } from '../../test/builders';
import { addDays } from '../dates/calendar';
import { decimal, type Price } from '../money/decimal';
import type { Entry } from '../schema/entry';
import type { PriceHistories, PriceHistory } from '../schema/prices';
import { heldRecord } from './held';
import type { LastCloses } from './worth';
import { ageBands } from './worth-bands';
import { worthDays } from './worth-days';

const TODAY = date('2026-12-29');

const buy = (paid: string | null, quantity: string, day: string, overrides: Partial<Entry> = {}) =>
  anEntry({
    kind: 'held',
    slot: null,
    date: date(day),
    amount: paid === null ? null : money(paid),
    units: units(quantity),
    ...overrides,
  });
const sell = (quantity: string, day: string) => buy('500', quantity, day, { kind: 'sell' });
const daily = (from: string, ...closes: readonly string[]): PriceHistory =>
  closes.map((close, index) => [addDays(date(from), index), decimal<Price>(close)]);

/** The bands of every point of the record, beside the points' dates and values. */
function bands(
  entries: readonly Entry[],
  coins: { readonly [coin: string]: PriceHistory },
  last: { readonly [coin: string]: string },
  currency: 'EUR' | 'GBP' = 'EUR',
) {
  const record = heldRecord(entries, { lotScope: 'global', lotRule: 'fifo' }, 'EUR');
  const histories: PriceHistories = { currency, coins };
  const closes: LastCloses = {
    currency,
    coins: Object.fromEntries(Object.entries(last).map(([coin, close]) => [coin, decimal<Price>(close)])),
  };
  const { days } = worthDays(record, histories, closes, 'EUR', TODAY);
  return {
    days: days.map((day) => day.date),
    value: days.map((day) => day.value),
    bands: ageBands(record, histories, closes, 'EUR', TODAY)(days).map(({ years, values }) => [years, ...values]),
  };
}

describe('ageBands (docs/DOMAIN.md §3.20)', () => {
  it('gives each band the running total less the one before, so that the cents add up', () => {
    const thirds = [
      buy('40', '0.001', '2024-06-01'),
      buy('50', '0.001', '2025-06-01'),
      buy(null, '0.001', '2026-06-01'),
    ];
    const all = bands(thirds, { BTC: daily('2026-12-28', '45886.13') }, { BTC: '45886.13' });
    expect(all.value).toEqual(['137.66', '137.66']);
    expect(all.bands).toEqual([
      [2, '45.89', '45.89'],
      [1, '45.88', '45.88'],
      [0, '45.89', '45.89'],
    ]);
  });

  it('keeps a purchase in the band of its full years today on every day, also once it is sold', () => {
    const entries = [
      buy('100', '1', '2024-12-29'),
      buy('100', '2', '2024-12-30'),
      buy('100', '4', '2026-12-27'),
      sell('1', '2026-12-28'),
    ];
    const btc = [...daily('2024-12-29', '10', '10'), ...daily('2026-12-27', '10', '20')];
    const all = bands(entries, { BTC: btc }, { BTC: '30' });
    expect(all.days).toEqual(['2024-12-29', '2024-12-30', '2026-12-27', '2026-12-28', '2026-12-29']);
    expect(all.bands).toEqual([
      [2, '10', '10', '10', '0', '0'],
      [1, '0', '20', '20', '40', '60'],
      [0, '0', '0', '40', '80', '120'],
    ]);
  });

  it('adds a band up over the coins, each at its own close and from its first close on', () => {
    const entries = [
      buy('100', '1', '2025-12-01'),
      buy('100', '3', '2026-12-20', { coin: ETH.id }),
      buy('100', '1.5', '2025-12-02', { coin: ETH.id }),
    ];
    const coins = { [BTC.id]: daily('2026-12-26', '10', '11', '12'), [ETH.id]: daily('2026-12-28', '0.333') };
    const all = bands(entries, coins, { [BTC.id]: '12', [ETH.id]: '0.333' });
    expect(all.value).toEqual(['10', '11', '13.5', '13.5']);
    // 0.4995 rounds to 0.5, and all of ETH, 1.4985, to 1.5.
    expect(all.bands).toEqual([
      [1, '10', '11', '12.5', '12.5'],
      [0, '0', '0', '1', '1'],
    ]);
  });

  it("takes today's point from the last closes and all the units held, an entry after today included", () => {
    const entries = [buy('100', '1', '2026-12-28'), buy('100', '2', '2027-01-03')];
    const all = bands(entries, { BTC: daily('2026-12-28', '10', '99') }, { BTC: '20' });
    expect(all.bands).toEqual([[0, '10', '60']]);
    // A coin without a last close is not in the headline, and not in its bands.
    const ether = buy('100', '1', '2023-01-01', { coin: ETH.id });
    expect(bands([...entries, ether], { BTC: daily('2026-12-28', '10') }, { BTC: '20' }).bands).toEqual([
      [0, '10', '60'],
    ]);
  });

  it('leaves out a band without a value on any point', () => {
    const entries = [buy('100', '1', '2020-01-01'), sell('1', '2020-02-01'), buy('100', '1', '2026-12-28')];
    // The days on which nothing was held are points too, of 0.
    const all = bands(entries, { BTC: daily('2026-12-28', '10') }, { BTC: '10' });
    expect(all.value.slice(-3)).toEqual(['0', '10', '10']);
    expect(all.bands).toEqual([[0, ...all.value]]);
  });

  it('is empty without points, and takes no close in another currency', () => {
    const entries = [buy('100', '1', '2026-12-28')];
    expect(bands(entries, { BTC: daily('2026-12-28', '10') }, { BTC: '10' }, 'GBP').bands).toEqual([]);
    const record = heldRecord(entries, { lotScope: 'global', lotRule: 'fifo' }, 'EUR');
    const pounds = { currency: 'GBP' as const, coins: { [BTC.id]: daily('2026-12-28', '10') } };
    const last = { currency: 'GBP' as const, coins: { [BTC.id]: decimal<Price>('10') } };
    const { days } = worthDays(record, { ...pounds, currency: 'EUR' }, { ...last, currency: 'EUR' }, 'EUR', TODAY);
    expect(days).toHaveLength(2);
    expect(ageBands(record, pounds, last, 'EUR', TODAY)(days)).toEqual([]);
  });
});
