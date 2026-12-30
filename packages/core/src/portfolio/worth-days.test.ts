import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, money, units } from '../../test/builders';
import { addDays } from '../dates/calendar';
import { decimal, type Price } from '../money/decimal';
import type { Entry } from '../schema/entry';
import type { CoinId } from '../schema/ids';
import type { PriceHistories, PriceHistory } from '../schema/prices';
import { heldRecord } from './held';
import type { LastCloses } from './worth';
import { since, type WorthDay, type WorthDays, worthDays } from './worth-days';

const FIFO = { lotScope: 'global', lotRule: 'fifo' } as const;
const SOL = { coin: 'SOL' as CoinId };

/** A purchase; `paid` null is a cost nobody knows. */
const buy = (paid: string | null, quantity: string, day: string, overrides: Partial<Entry> = {}) =>
  anEntry({
    kind: 'held',
    slot: null,
    date: date(day),
    amount: paid === null ? null : money(paid),
    units: units(quantity),
    ...overrides,
  });
const sell = (quantity: string, day: string, overrides: Partial<Entry> = {}) =>
  buy('500', quantity, day, { kind: 'sell', ...overrides });

/** One close a day from `from` on; null leaves its day out. */
const daily = (from: string, ...closes: readonly (string | null)[]): PriceHistory =>
  closes.flatMap(
    (close, index): PriceHistory => (close === null ? [] : [[addDays(date(from), index), decimal<Price>(close)]]),
  );
type Closes = { readonly [coin: string]: PriceHistory };
const histories = (coins: Closes): PriceHistories => ({ currency: 'EUR', coins });
/** The newest close of each coin. */
const newest = (coins: Closes): LastCloses => ({
  currency: 'EUR',
  coins: Object.fromEntries(
    Object.entries(coins).flatMap(([coin, history]) => history.slice(-1).map(([, close]) => [coin, close])),
  ),
});
const worth = (today: string, coins: Closes, entries: readonly Entry[], last = newest(coins)) =>
  worthDays(heldRecord(entries, FIFO, 'EUR'), histories(coins), last, 'EUR', date(today));
const rows = ({ days }: WorthDays) => days.map((day) => [day.date, day.value, day.against, day.difference]);
const column = ({ days }: WorthDays, name: 'value' | 'against' | 'difference') => days.map((day) => day[name]);
const movedOn = ({ days }: WorthDays) => days.filter((day) => day.moved).map((day) => day.date);

describe('worthDays, worked by hand (docs/DOMAIN.md §3.19)', () => {
  it('A: has a point for each day with a close and one for today, through a sale and a gap', () => {
    const btc = daily('2026-01-01', '100', '90.005', '101', null, '120', '80');
    const all = worth('2026-01-07', { BTC: btc }, [
      buy('100', '1', '2026-01-01'),
      buy('30.01', '0.3', '2026-01-03'),
      sell('0.65', '2026-01-05'),
    ]);
    expect(rows(all)).toEqual([
      ['2026-01-01', '100', '100', '0'],
      ['2026-01-02', '90', '100', '-10'],
      ['2026-01-03', '131.3', '130.01', '1.29'],
      ['2026-01-05', '78', '65.01', '12.99'],
      ['2026-01-06', '52', '65.01', '-13.01'],
      ['2026-01-07', '52', '65.01', '-13.01'],
    ]);
    expect(movedOn(all)).toEqual(['2026-01-01', '2026-01-03', '2026-01-05']);
    expect(all.steps).toEqual([
      { date: '2026-01-01', against: '100' },
      { date: '2026-01-03', against: '130.01' },
      { date: '2026-01-05', against: '65.01' },
    ]);
    expect(all.later).toEqual([]);
    expect(since(all.days)).toEqual({ side: 'less', from: '2026-01-06' });
  });

  it('B: leaves a coin out of both figures until its first close', () => {
    const coins = { BTC: daily('2026-01-01', '100', '110', '120', '90'), SOL: daily('2026-01-03', '4', '6') };
    const all = worth('2026-01-05', coins, [buy('100', '1', '2026-01-01'), buy('50', '10', '2026-01-02', SOL)]);
    expect(column(all, 'value')).toEqual(['100', '110', '160', '150', '150']);
    expect(column(all, 'against')).toEqual(['100', '100', '150', '150', '150']);
    expect(all.later).toEqual([{ coin: 'SOL', from: '2026-01-03' }]);
    expect(since(all.days)).toEqual({ side: 'equal', from: '2026-01-04' });
    // The units come into the figures with the first close, and the step stands there.
    expect(movedOn(all)).toEqual(['2026-01-01', '2026-01-03']);
    expect(all.steps).toEqual([
      { date: '2026-01-01', against: '100' },
      { date: '2026-01-03', against: '150' },
    ]);
  });

  it('C: is 0 against 0 while nothing is held, and needs no close for it', () => {
    const btc = daily('2026-01-01', '100', '110', null, '120', '130');
    const all = worth('2026-01-06', { BTC: btc }, [
      buy('100', '1', '2026-01-01'),
      sell('1', '2026-01-02'),
      buy('60', '0.5', '2026-01-04'),
    ]);
    expect(all.days.map((day) => day.date)).toEqual([1, 2, 3, 4, 5, 6].map((day) => `2026-01-0${day}`));
    expect(column(all, 'value')).toEqual(['100', '0', '0', '60', '65', '65']);
    expect(column(all, 'against')).toEqual(['100', '0', '0', '60', '60', '60']);
    expect(column(all, 'difference')).toEqual(['0', null, null, '0', '5', '5']);
    expect(since(all.days)).toEqual({ side: 'more', from: '2026-01-05' });
  });

  it('D: does not bring back what stood behind units a fee took', () => {
    const all = worth('2026-01-04', { BTC: daily('2026-01-01', '100', '110', '115') }, [
      buy('100', '1', '2026-01-01', { venue: 'Kraken' }),
      aMove({ date: date('2026-01-02'), units: units('1'), received: units('0') }),
      buy('60', '0.5', '2026-01-03', { venue: 'Kraken' }),
    ]);
    expect(column(all, 'against')).toEqual(['100', '0', '60', '60']);
  });

  it('E: leaves units nobody covered off from their purchase on, and passes their cost to a later one', () => {
    const all = worth('2026-01-04', { BTC: daily('2026-01-01', '100', '110', '115') }, [
      sell('2', '2025-12-30'),
      buy('50', '1', '2026-01-01'),
      buy('100', '3', '2026-01-03'),
    ]);
    expect(column(all, 'against')).toEqual(['0', '0', '150', '150']);
    expect(column(all, 'value')).toEqual(['0', '0', '230', '230']);
    expect(movedOn(all)).toEqual(['2026-01-03']);
  });

  it('G: has no point after the last close but today, and a step on the day of the purchase', () => {
    const all = worth('2026-01-10', { BTC: daily('2026-01-01', '100', '90') }, [
      buy('100', '1', '2026-01-01'),
      buy('45', '0.5', '2026-01-08'),
    ]);
    expect(all.days.map((day) => [day.date, day.value])).toEqual([
      ['2026-01-01', '100'],
      ['2026-01-02', '90'],
      ['2026-01-10', '135'],
    ]);
    expect(all.steps).toEqual([
      { date: '2026-01-01', against: '100' },
      { date: '2026-01-08', against: '145' },
    ]);
    expect(movedOn(all)).toEqual(['2026-01-01', '2026-01-10']);
  });
});

describe('worthDays, at its edges', () => {
  it('is one point for a purchase of today, and none without a price', () => {
    const entries = [buy('100', '1', '2026-01-05')];
    const btc = daily('2026-01-01', '100', '110');
    const day = { date: '2026-01-05', value: '110', against: '100', difference: '10', moved: true };
    expect(worth('2026-01-05', { BTC: btc }, entries)).toEqual({
      days: [day],
      steps: [{ date: '2026-01-05', against: '100' }],
      later: [],
    });
    expect(worth('2026-01-05', {}, entries)).toEqual({ days: [], steps: [], later: [] });
  });

  it('says that units came and went when a coin was bought and sold today alone', () => {
    const entries = [buy('100', '1', '2026-01-05'), sell('1', '2026-01-05')];
    const { days } = worth('2026-01-05', { BTC: daily('2026-01-01', '100') }, entries);
    expect(days).toEqual([{ date: '2026-01-05', value: '0', against: '0', difference: null, moved: true }]);
  });

  it('is one point of nothing for a record without a purchase', () => {
    const nothing = { date: '2026-01-05', value: '0', against: '0', difference: null, moved: false };
    expect(worth('2026-01-05', {}, []).days).toEqual([nothing]);
    expect(worth('2026-01-05', {}, [sell('1', '2026-01-02')]).days).toEqual([nothing]);
  });

  it('counts a purchase dated after today in the last point alone, as the headline does', () => {
    const all = worth('2026-01-03', { BTC: daily('2026-01-01', '100', '110') }, [
      buy('100', '1', '2026-01-01'),
      buy('50', '1', '2026-02-01'),
    ]);
    expect(column(all, 'value')).toEqual(['100', '110', '220']);
    expect(movedOn(all)).toEqual(['2026-01-01', '2026-01-03']);
    expect(all.steps.at(-1)).toEqual({ date: '2026-01-03', against: '150' });
  });

  it('names a coin without any close, and has no point on a day on which it alone is held', () => {
    const entries = [buy('50', '10', '2026-01-01', SOL), buy('100', '1', '2026-01-02')];
    const all = worth('2026-01-04', { BTC: daily('2026-01-01', '90', '100', '110') }, entries);
    expect(rows(all)).toEqual([
      ['2026-01-02', '100', '100', '0'],
      ['2026-01-03', '110', '100', '10'],
      ['2026-01-04', '110', '100', '10'],
    ]);
    expect(all.later).toEqual([{ coin: 'SOL', from: null }]);
    expect(movedOn(all)).toEqual(['2026-01-02']);
  });

  it('does not name a coin sold before its first close as having moved, but names it as left out', () => {
    const coins = { BTC: daily('2026-01-01', '100', '110', '120', '130'), SOL: daily('2026-01-04', '4') };
    const all = worth('2026-01-05', coins, [
      buy('100', '1', '2026-01-01'),
      buy('50', '10', '2026-01-01', SOL),
      sell('10', '2026-01-03', SOL),
    ]);
    expect(column(all, 'value')).toEqual(['100', '110', '120', '130', '130']);
    expect(all.later).toEqual([{ coin: 'SOL', from: '2026-01-04' }]);
    expect(movedOn(all)).toEqual(['2026-01-01']);
  });

  it('counts a coin that has only a last close from today on', () => {
    const btc = daily('2026-01-01', '100', '110');
    const last = newest({ BTC: btc, SOL: daily('2026-01-02', '6') });
    const entries = [buy('100', '1', '2026-01-01'), buy('50', '10', '2026-01-01', SOL)];
    const all = worth('2026-01-03', { BTC: btc }, entries, last);
    expect(column(all, 'value')).toEqual(['100', '110', '170']);
    expect(movedOn(all)).toEqual(['2026-01-01', '2026-01-03']);
    expect(all.steps.at(-1)).toEqual({ date: '2026-01-03', against: '150' });
  });

  it('leaves out a day on which one of the coins held has no close', () => {
    const coins = {
      BTC: daily('2026-01-01', '100', '110', '120'),
      SOL: daily('2026-01-01', '4', null, '6'),
    };
    const entries = [buy('100', '1', '2026-01-01'), buy('50', '10', '2026-01-01', SOL)];
    expect(worth('2026-01-04', coins, entries).days.map((day) => day.date)).toEqual([
      '2026-01-01',
      '2026-01-03',
      '2026-01-04',
    ]);
  });

  it('says that units came and went when both happened between two points', () => {
    const all = worth('2026-01-05', { BTC: daily('2026-01-01', '100', null, null, '110') }, [
      buy('100', '1', '2026-01-01'),
      buy('60', '0.5', '2026-01-02'),
      sell('0.5', '2026-01-03'),
    ]);
    expect(movedOn(all)).toEqual(['2026-01-01', '2026-01-04']);
  });

  it('counts units of unknown cost in the value and nowhere else', () => {
    const btc = daily('2026-01-01', '100', '110', '120');
    const all = worth('2026-01-04', { BTC: btc }, [buy(null, '1', '2026-01-01'), buy('100', '1', '2026-01-02')]);
    expect(rows(all)).toEqual([
      ['2026-01-01', '100', '0', null],
      ['2026-01-02', '220', '100', '10'],
      ['2026-01-03', '240', '100', '20'],
      ['2026-01-04', '240', '100', '20'],
    ]);
  });

  it('takes no close in another currency', () => {
    const btc = daily('2026-01-01', '100', '110');
    const record = heldRecord([buy('100', '1', '2026-01-01')], FIFO, 'EUR');
    const other = worthDays(
      record,
      { ...histories({ BTC: btc }), currency: 'USD' },
      newest({ BTC: btc }),
      'EUR',
      date('2026-01-03'),
    );
    expect(other.days.map((day) => day.date)).toEqual(['2026-01-03']);
    expect(other.later).toEqual([{ coin: BTC.id, from: null }]);
  });

  it('rounds half a cent to the even one, whatever the decimals of the units and the close', () => {
    const btc = daily('2026-01-01', '0.125', '0.135', '45886.1', '7');
    const all = worth('2026-01-05', { BTC: btc }, [buy('0', '1.00', '2026-01-01')]);
    expect(column(all, 'value')).toEqual(['0.12', '0.14', '45886.1', '7', '7']);
  });
});

describe('since (docs/DOMAIN.md §3.19)', () => {
  const run = (...differences: readonly (string | null)[]) =>
    since(
      differences.map(
        (difference, index): WorthDay => ({
          date: addDays(date('2026-01-01'), index),
          value: money('1'),
          against: money('1'),
          difference: difference === null ? null : money(difference),
          moved: false,
        }),
      ),
    );

  it('is null without a day and when the last has no difference', () => {
    expect(run()).toBeNull();
    expect(run('1', null)).toBeNull();
  });

  it.each([
    ['more', ['0.01', '3']],
    ['less', ['-0.01', '-3']],
    ['equal', ['0', '0']],
  ] as const)('says since the first day when it was always %s', (side, differences) => {
    expect(run(...differences)).toEqual({ side, from: null });
  });

  it('ends its run at another sign, at equal and at a day without a difference', () => {
    expect(run('-1', '1', '2')).toEqual({ side: 'more', from: '2026-01-02' });
    expect(run('1', '0', '1')).toEqual({ side: 'more', from: '2026-01-03' });
    expect(run('1', '0')).toEqual({ side: 'equal', from: '2026-01-02' });
    expect(run('1', null, '1', '2')).toEqual({ side: 'more', from: '2026-01-03' });
  });
});
