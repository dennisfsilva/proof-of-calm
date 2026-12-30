import { describe, expect, it } from 'vitest';
import { anEntry, BTC, date, ETH, money, units } from '../../test/builders';
import { decimal, type Price } from '../money/decimal';
import type { Entry } from '../schema/entry';
import { heldRecord } from './held';
import { worthByYear } from './worth-years';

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

function table(entries: readonly Entry[], last: { readonly [coin: string]: string }, currency: 'EUR' | 'GBP' = 'EUR') {
  const coins = Object.fromEntries(Object.entries(last).map(([coin, close]) => [coin, decimal<Price>(close)]));
  const record = heldRecord(entries, { lotScope: 'global', lotRule: 'fifo' }, 'EUR');
  return worthByYear(record, { currency, coins }, 'EUR', TODAY);
}

describe('worthByYear (docs/DOMAIN.md §3.20)', () => {
  it('has a row for each year of purchase, whose cents add up to the foot', () => {
    const thirds = [
      buy(null, '0.001', '2026-06-01'),
      buy('40', '0.001', '2024-06-01'),
      buy('50', '0.001', '2025-06-01'),
    ];
    expect(table(thirds, { BTC: '45886.13' })).toEqual({
      rows: [
        { year: 2024, years: 2, purchases: 1, unknown: 0, invested: '40', value: '45.89' },
        { year: 2025, years: 1, purchases: 1, unknown: 0, invested: '50', value: '45.88' },
        { year: 2026, years: 0, purchases: 1, unknown: 1, invested: '0', value: '45.89' },
      ],
      invested: '90',
      value: '137.66',
      opens: false,
    });
  });

  it('counts the purchases still held over all coins, and has no row for a year of which nothing is left', () => {
    const entries = [
      buy('10', '1', '2022-03-01'),
      buy('20', '1', '2023-02-01'),
      buy('30', '1', '2023-12-30'),
      sell('2', '2024-01-01'),
      buy('40', '2', '2023-12-29', { coin: ETH.id }),
      buy('50', '1', '2025-05-05'),
    ];
    // The two full years of 2023 are ETH's: the older purchase of that year was sold.
    expect(table(entries, { [BTC.id]: '100', [ETH.id]: '7.005' })).toEqual({
      rows: [
        { year: 2023, years: 3, purchases: 2, unknown: 0, invested: '70', value: '114.01' },
        { year: 2025, years: 1, purchases: 1, unknown: 0, invested: '50', value: '100' },
      ],
      invested: '120',
      value: '214.01',
      opens: false,
    });
    expect(table(entries.slice(0, 4), { [BTC.id]: '100' })?.rows.map(({ years }) => years)).toEqual([2]);
  });

  it('leaves a coin without a price out of every row, and is null when nothing held has one', () => {
    const entries = [buy('10', '1', '2024-03-01'), buy('99', '1', '2020-03-01', { coin: ETH.id })];
    expect(table(entries, { [BTC.id]: '100' })).toMatchObject({
      rows: [{ year: 2024, purchases: 1, invested: '10', value: '100' }],
      invested: '10',
      value: '100',
    });
    expect(table(entries, {})).toBeNull();
    expect(table(entries, { [BTC.id]: '100', [ETH.id]: '1' }, 'GBP')).toBeNull();
    expect(table([buy('10', '1', '2024-03-01'), sell('1', '2024-04-01')], { [BTC.id]: '100' })).toBeNull();
    expect(table([], { [BTC.id]: '100' })).toBeNull();
  });

  it('opens by itself with two rows and a value over eight times what was invested', () => {
    const two = [buy('150', '1', '2024-03-01'), buy('50', '1', '2025-03-01')];
    expect(table(two, { BTC: '800' })).toMatchObject({ value: '1600', invested: '200', opens: false });
    expect(table(two, { BTC: '800.005' })).toMatchObject({ value: '1600.01', opens: true });
    expect(table(two.slice(0, 1), { BTC: '1000000' })?.opens).toBe(false);
  });
});
