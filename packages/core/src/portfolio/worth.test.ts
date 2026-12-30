import { describe, expect, it } from 'vitest';
import { anEntry, BTC, date, ETH, money, units } from '../../test/builders';
import type { CurrencyCode } from '../money/currency';
import { decimal, type Price } from '../money/decimal';
import type { Entry } from '../schema/entry';
import type { CoinId } from '../schema/ids';
import type { PriceHistories } from '../schema/prices';
import { heldRecord } from './held';
import { type LastCloses, purchaseWorth, purchaseYears, recordWorth } from './worth';

const FIFO = { lotScope: 'global', lotRule: 'fifo' } as const;
const price = decimal<Price>;

/** A purchase; `paid` null is a cost nobody knows. */
const buy = (paid: string | null, quantity: string, overrides: Partial<Entry> = {}) =>
  anEntry({
    kind: 'held',
    slot: null,
    date: date('2024-01-03'),
    amount: paid === null ? null : money(paid),
    units: units(quantity),
    ...overrides,
  });
const sell = (quantity: string, day: string, coin = BTC.id) =>
  anEntry({ kind: 'sell', slot: null, date: date(day), amount: money('500'), units: units(quantity), coin });
const eth = { coin: ETH.id };

const closes = (coins: Record<string, string>, currency: CurrencyCode = 'EUR'): LastCloses => ({
  currency,
  coins: Object.fromEntries(Object.entries(coins).map(([coin, close]) => [coin, price(close)])),
});
const record = (...entries: Entry[]) => heldRecord(entries, FIFO, 'EUR');
const worth = (last: LastCloses, ...entries: Entry[]) => recordWorth(record(...entries), last, 'EUR');
const AT_45886 = closes({ BTC: '45886.13' });
const NOTHING_HELD = { value: '0', knownValue: '0', unknownValue: '0', difference: null, percent: null };
const NO_PRICE = { value: null, knownValue: null, unknownValue: null, difference: null, percent: null };

describe('recordWorth (docs/DOMAIN.md §3.18)', () => {
  it('compares what is held with what was paid for it, fees included', () => {
    const entries = [
      buy('1500', '0.03791560'),
      buy('99.995', '0.00123457'),
      buy('50', '0.00111111', { kind: 'extra', fee: money('0.25') }),
    ];
    const values = { value: '1847.43', knownValue: '1847.43', unknownValue: '0' };
    const all = { ...values, difference: '197.18', percent: '11.9485' };
    expect(worth(AT_45886, ...entries)).toEqual({
      ...all,
      coins: [
        {
          ...all,
          coin: 'BTC',
          units: '0.04026128',
          unknownUnits: '0',
          invested: '1650.25',
          average: '40988.5130328693',
          price: '45886.13',
        },
      ],
      missing: [],
      against: '1650.25',
    });
  });

  it('counts units of unknown cost in the value and nowhere else', () => {
    const all = worth(AT_45886, buy('100', '0.002'), buy(null, '0.001'));
    expect(all).toMatchObject({ value: '137.66', against: '100', difference: '-8.23', percent: '-8.23' });
    expect(all.coins[0]).toMatchObject({ unknownUnits: '0.001', average: '50000', difference: '-8.23' });
  });

  it.each([
    ['100', '0.002', { value: '137.66', knownValue: '91.77', unknownValue: '45.89' }],
    ['50', '0.001', { value: '91.77', knownValue: '45.89', unknownValue: '45.88' }],
  ])('divides the value to the cent between €%s for %s and 0.001 of unknown cost', (paid, quantity, values) => {
    const all = worth(AT_45886, buy(paid, quantity), buy(null, '0.001'));
    expect(all).toMatchObject(values);
    expect(all.coins[0]).toMatchObject(values);
  });

  it("adds up the coins' two values, over the coins with a price", () => {
    const entries = [buy('50', '0.001'), buy(null, '0.001'), buy('10', '1', eth), buy(null, '1', eth)];
    const both = worth(closes({ BTC: '45886.13', ETH: '10.005' }), ...entries);
    expect(both.coins[1]).toMatchObject({ value: '20.01', knownValue: '10', unknownValue: '10.01' });
    expect(both).toMatchObject({ value: '111.78', knownValue: '55.89', unknownValue: '55.89' });
    expect(worth(AT_45886, ...entries)).toMatchObject({ value: '91.77', knownValue: '45.89', unknownValue: '45.88' });
  });

  it('has no difference and no average when nobody knows any cost', () => {
    const all = worth(AT_45886, buy(null, '0.002'));
    const values = { value: '91.77', knownValue: '0', unknownValue: '91.77' };
    expect(all).toMatchObject({ ...values, against: '0', difference: null, percent: null });
    expect(all.coins[0]).toMatchObject({
      ...values,
      units: '0.002',
      unknownUnits: '0.002',
      average: null,
      difference: null,
    });
  });

  it('leaves a coin without a price out of the total, with what was paid for it, and names it', () => {
    const held = record(buy('100', '0.002'), buy('200', '0.1', eth));
    const all = recordWorth(held, AT_45886, 'EUR');
    expect(held.invested).toBe('300');
    expect(all).toMatchObject({ value: '91.77', against: '100', difference: '-8.23', percent: '-8.23' });
    expect(all.missing).toEqual(['ETH']);
    expect(all.coins[1]).toEqual({
      coin: 'ETH',
      units: '0.1',
      unknownUnits: '0',
      invested: '200',
      average: '2000',
      price: null,
      ...NO_PRICE,
    });
  });

  it('keeps a coin that is sold out, worth 0 and with nothing to compare', () => {
    const entries = [buy('100', '0.002'), sell('0.002', '2025-01-01'), buy('200', '0.1', eth)];
    const all = worth(closes({ BTC: '45886.13', ETH: '2500.5' }), ...entries);
    expect(all).toMatchObject({ value: '250.05', against: '200', difference: '50.05', percent: '25.025', missing: [] });
    const soldOut = { units: '0', average: null, ...NOTHING_HELD };
    expect(all.coins).toMatchObject([
      { coin: 'BTC', ...soldOut },
      { coin: 'ETH', value: '250.05' },
    ]);
  });

  it('has no total when nothing held has a price, whatever was sold out', () => {
    const entries = [buy('100', '0.002'), sell('0.002', '2025-01-01'), buy('200', '0.1', eth)];
    const none = { ...NO_PRICE, against: '0', missing: ['ETH'] };
    expect(worth(AT_45886, ...entries)).toMatchObject(none);
    expect(worth(closes({}), ...entries)).toMatchObject(none);
  });

  it.each([
    ['without entries', []],
    ['when all is sold', [buy('100', '0.002'), sell('0.002', '2025-01-01')]],
  ])('is worth 0 %s, with or without a price', (_when, entries) => {
    const nothing = { ...NOTHING_HELD, against: '0', missing: [] };
    expect(worth(AT_45886, ...entries)).toMatchObject(nothing);
    expect(worth(closes({}), ...entries)).toMatchObject(nothing);
  });

  it('has a difference and no percent for units that cost 0', () => {
    const all = worth(AT_45886, buy('0', '0.002'));
    expect(all).toMatchObject({ value: '91.77', difference: '91.77', percent: null });
    expect(all.coins[0]).toMatchObject({ average: '0', value: '91.77', difference: '91.77', percent: null });
  });

  it('keeps ten significant figures of an average far below a cent', () => {
    const all = worth(closes({ BTC: '0.0000123' }), buy('100', '7654321.12345678'));
    expect(all.coins[0]).toMatchObject({ average: '0.0000130645159', value: '94.15', difference: '-5.85' });
  });

  it('rounds half a cent to the even one', () => {
    expect(worth(closes({ BTC: '0.25' }), buy('0.12', '0.5'))).toMatchObject({ value: '0.12', difference: '0' });
  });

  it("adds up the coins' values as they are shown", () => {
    const all = worth(closes({ BTC: '10.004', ETH: '10.004' }), buy('10', '1'), buy('10', '1', eth));
    expect(all.coins.map((coin) => coin.value)).toEqual(['10', '10']);
    expect(all).toMatchObject({ value: '20', difference: '0', percent: '0' });
  });

  it('adds up as it is read when an exchange stored finer amounts', () => {
    const stored = { kind: 'extra', fee: money('0.13') } as const;
    const all = worth(
      closes({ BTC: '45886.13', ETH: '2500.5', SOL: '120' }),
      buy('49.9963', '0.001', stored),
      buy('49.9963', '0.02', { ...stored, ...eth }),
      buy('49.9963', '0.4', { ...stored, coin: 'SOL' as CoinId }),
    );
    expect(all.coins.map((coin) => [coin.value, coin.invested, coin.difference])).toEqual([
      ['45.89', '50.13', '-4.24'],
      ['50.01', '50.13', '-0.12'],
      ['48', '50.13', '-2.13'],
    ]);
    expect(all).toMatchObject({ value: '143.9', against: '150.39', difference: '-6.49' });
  });

  it('takes closes in another currency for none', () => {
    const all = worth(closes({ BTC: '45886.13' }, 'USD'), buy('100', '0.002'));
    expect(all).toMatchObject({ value: null, difference: null, against: '0', missing: ['BTC'] });
    expect(all.coins[0]).toMatchObject({ price: null, average: '50000' });
  });
});

describe('purchaseWorth (docs/DOMAIN.md §3.18)', () => {
  const each = (last: LastCloses, ...entries: Entry[]) =>
    record(...entries).coins.flatMap(({ purchases }) => purchases.map((one) => purchaseWorth(one, last, 'EUR')));

  it('gives each purchase what is left of it, at its own cost', () => {
    const entries = [
      buy('100', '0.004'),
      sell('0.002', '2025-01-01'),
      buy(null, '0.002', { date: date('2025-02-01') }),
      buy('0', '0.002', { date: date('2025-03-01') }),
    ];
    expect(each(AT_45886, ...entries)).toEqual([
      { value: '91.77', knownValue: '91.77', unknownValue: '0', difference: '41.77', percent: '83.54' },
      { value: '91.77', knownValue: '0', unknownValue: '91.77', difference: null, percent: null },
      { value: '91.77', knownValue: '91.77', unknownValue: '0', difference: '91.77', percent: null },
    ]);
  });

  it('is worth 0 when nothing is left, and nothing is known without a price', () => {
    const entries = [buy('100', '0.002'), sell('0.002', '2025-01-01'), buy('200', '0.1', eth)];
    expect(each(closes({}), ...entries)).toEqual([NOTHING_HELD, NO_PRICE]);
  });
});

describe('purchaseYears (docs/DOMAIN.md §3.18)', () => {
  const TODAY = date('2026-12-29');
  const history = (days: Record<string, string>, currency: CurrencyCode = 'EUR'): PriceHistories => ({
    currency,
    coins: { [BTC.id]: Object.entries(days).map(([day, close]) => [date(day), price(close)]) },
  });
  const CLOSES = history({ '2025-01-03': '94321.55', '2026-01-03': '76543.21' });
  /** The years of the first purchase. */
  const years = (entries: Entry[], histories = CLOSES, today = TODAY) =>
    record(...entries).coins.flatMap(({ purchases }) =>
      purchases.slice(0, 1).flatMap((one) => purchaseYears(one, histories, 'EUR', today)),
    );

  it("gives each full year the units held at its end, at that day's close", () => {
    const entries = [buy('1500', '0.03791560'), sell('0.01', '2025-06-01'), sell('0.01', '2026-01-03')];
    expect(years(entries)).toEqual([
      { years: 1, date: '2025-01-03', units: '0.0379156', value: '3576.26', pending: false },
      { years: 2, date: '2026-01-03', units: '0.0179156', value: '1371.32', pending: false },
    ]);
  });

  it('has no line for a year on whose last day the rest was sold', () => {
    const lines = years([buy('1500', '0.03791560'), sell('0.03791560', '2026-01-03')]);
    expect(lines.map((line) => line.years)).toEqual([1]);
  });

  it('waits for a close that may still come', () => {
    const lines = years([buy('100', '1', { date: date('2024-01-04') })], CLOSES, date('2026-01-04'));
    expect(lines[1]).toEqual({ years: 2, date: '2026-01-04', units: '1', value: null, pending: true });
  });

  it('has no value for a day without a close of its own, and takes no neighbour', () => {
    const closes = history({ '2018-01-11': '11000', '2018-01-13': '12000', '2019-01-12': '3100' });
    const lines = years([buy('100', '0.1', { date: date('2017-01-12') })], closes, date('2019-01-12'));
    expect(lines).toEqual([
      { years: 1, date: '2018-01-12', units: '0.1', value: null, pending: false },
      { years: 2, date: '2019-01-12', units: '0.1', value: '310', pending: false },
    ]);
  });

  it('ends the year of a 29 February on the 28th', () => {
    const closes = history({ '2025-02-28': '80000.555' });
    const lines = years([buy('100', '0.1', { date: date('2024-02-29') })], closes, date('2025-02-28'));
    expect(lines).toEqual([{ years: 1, date: '2025-02-28', units: '0.1', value: '8000.06', pending: false }]);
  });

  it('leaves out from the start the units that an uncovered sale took', () => {
    const lines = years([sell('0.25', '2023-06-01'), buy('100', '1')]);
    expect(lines[0]).toMatchObject({ units: '0.75', value: '70741.16' });
  });

  it('is empty for a purchase dated after today', () => {
    expect(years([buy('100', '1', { date: date('2027-05-01') })])).toEqual([]);
  });

  it.each([
    ['of another currency', history({ '2025-01-03': '94321.55' }, 'USD')],
    ['that the coin does not have', { currency: 'EUR', coins: {} } satisfies PriceHistories],
    ['that are empty', history({})],
  ])('waits for nothing with closes %s', (_what, histories) => {
    const lines = years([buy('100', '1')], histories);
    expect(lines.map(({ value, pending }) => [value, pending])).toEqual([
      [null, false],
      [null, false],
    ]);
  });
});
