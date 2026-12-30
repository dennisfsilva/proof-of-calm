import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, ETH, instant, money, units } from '../../test/builders';
import { addDays } from '../dates/calendar';
import { sum } from '../money/decimal';
import { cumulativeShares } from '../money/split';
import type { Entry } from '../schema/entry';
import { type HeldOfCoin, heldOfCoin, heldRecord } from './held';
import { DEFAULT_HOLDING_CONTEXT } from './lots';
import { purchaseStrip } from './stripes';

const DAY = date('2026-01-01');
const PER_VENUE = { lotScope: 'per-venue', lotRule: 'fifo' } as const;

/** A purchase; `paid` null is a cost nobody knows. */
const buy = (paid: string | null, quantity: string, venue = 'K') =>
  anEntry({ kind: 'held', slot: null, amount: paid === null ? null : money(paid), units: units(quantity), venue });
const sell = (quantity: string, venue = 'K') =>
  anEntry({ kind: 'sell', slot: null, amount: money('500'), units: units(quantity), venue });
/** With a fee stored beside the amount. */
const withFee = (entry: Entry, amount: string, fee: string): Entry => ({
  ...entry,
  kind: entry.kind === 'sell' ? 'sell' : 'extra',
  amount: money(amount),
  fee: money(fee),
});
const send = (sent: string, received: string, venue = 'K', to = 'W') =>
  aMove({ units: units(sent), received: units(received), venue, to });

/** One entry a day from 1 January 2026, in the order given. */
const daily = (...entries: Entry[]) => entries.map((entry, index) => ({ ...entry, date: addDays(DAY, index) }));
const held = (...entries: Entry[]) => heldOfCoin(daily(...entries), BTC.id, PER_VENUE, 'EUR');

/** What each sale paid, the units and the cost of every purchase still held, and what stands behind no units. */
const figures = ({ sales, purchases, outside }: HeldOfCoin) => ({
  sales: sales.map((sale) => sale.paid),
  held: purchases.filter((each) => each.heldUnits !== '0').map((each) => [each.heldUnits, each.invested]),
  outside,
});
const parts = ({ sales }: HeldOfCoin) => sales.map((sale) => sale.parts.map((part) => [part.units, part.paid]));
const gone = ({ purchases }: HeldOfCoin) =>
  purchases.map((purchase) => purchase.gone.map((each) => [each.kind, each.date, each.units, each.cost]));

describe('heldOfCoin (docs/DOMAIN.md §3.17)', () => {
  it('leaves the cost with the units a network fee did not take', () => {
    const entries = [buy('100', '1'), sell('0.5'), send('0.5', '0.4'), sell('0.4', 'W')];
    expect(figures(held(...entries.slice(0, 3)))).toEqual({ sales: ['50'], held: [['0.4', '50']], outside: '0' });
    const all = held(...entries);
    expect(figures(all)).toEqual({ sales: ['50', '50'], held: [], outside: '0' });
    expect(all.purchases[0]).toMatchObject({ paid: '100', heldUnits: '0', invested: '0', places: [] });
    expect(gone(all)).toEqual([
      [
        ['sale', '2026-01-02', '0.5', '50'],
        ['fee', '2026-01-03', '0.1', null],
        ['sale', '2026-01-04', '0.4', '50'],
      ],
    ]);
    expect(all.purchases[0]?.gone.map((each) => each.by)).toEqual(entries.slice(1).map((entry) => entry.id));
  });

  it('splits a purchase as the tax-year file does when there is no fee', () => {
    const { sales } = figures(held(buy('100', '1'), sell('0.5'), sell('0.5')));
    expect(sales).toEqual(['50', '50']);
    expect(sales).toEqual(cumulativeShares(money('100'), [units('0.5'), units('0.5')], 2));
  });

  it('gives units sold without a purchase no cost, and takes them off the oldest left at the end', () => {
    const all = held(buy('100', '1'), sell('2'), buy('600', '3'));
    expect(figures(all)).toEqual({ sales: ['100'], held: [['2', '600']], outside: '0' });
    expect(all.sales[0]).toMatchObject({ units: '2', uncovered: '1', uncosted: '0' });
  });

  it('passes on what two fees leave behind to the one purchase that arrives, a tie rounded to the even cent', () => {
    const all = held(
      buy('200.01', '2'),
      buy('200.01', '2', 'W'),
      buy('10.00', '1'),
      sell('1'),
      sell('1', 'W'),
      send('2', '1', 'K', 'X'),
      send('2', '1', 'W', 'Y'),
    );
    expect(figures(all)).toEqual({ sales: ['100', '100'], held: [['1', '210.02']], outside: '0' });
  });

  it('adds up to the cent when a cent is sold in three parts', () => {
    expect(figures(held(buy('0.01', '3'), sell('1'), sell('1'), sell('1'))).sales).toEqual(['0', '0.01', '0']);
  });

  it('passes the cost of a purchase whose last units a fee took to the next one that arrives', () => {
    const all = held(buy('30', '0.1'), buy('100', '1'), send('1.1', '1'));
    expect(figures(all)).toEqual({ sales: [], held: [['1', '130']], outside: '0' });
    // What was paid for it does not change: the page of a purchase says it.
    expect(all.purchases.map((each) => each.paid)).toEqual(['30', '100']);
  });

  it('passes over a purchase of unknown cost that arrives before it', () => {
    const all = held(buy('30', '0.1'), buy(null, '1'), buy('100', '1'), send('2.1', '2'));
    expect(figures(all).held).toEqual([
      ['1', null],
      ['1', '130'],
    ]);
    expect(all.unknownUnits).toBe('1');
  });

  it('passes it to the oldest one held of known cost when none arrives', () => {
    const all = held(buy('30', '0.1'), buy(null, '1'), buy('100', '1', 'O'), send('1.1', '1'));
    expect(figures(all)).toEqual({
      sales: [],
      held: [
        ['1', null],
        ['1', '130'],
      ],
      outside: '0',
    });
  });

  it('prefers the purchase that arrives to an older one that stays', () => {
    const all = held(buy('70', '1', 'O'), buy('30', '0.1'), buy('100', '1'), send('1.1', '1'));
    expect(figures(all).held).toEqual([
      ['1', '70'],
      ['1', '130'],
    ]);
  });

  it('passes over a purchase the fee only took from, though it is still held elsewhere', () => {
    const all = held(buy('100', '2'), send('1', '1'), buy('30', '0.1'), buy('50', '1'), send('2.1', '1', 'K', 'X'));
    expect(figures(all).held).toEqual([
      ['1', '100'],
      ['1', '80'],
    ]);
  });

  it('names it outside when no purchase held has a known cost, and no later one fetches it back', () => {
    const all = held(buy('30', '0.1'), buy(null, '1'), send('1.1', '1'), buy('50', '1'));
    expect(all).toMatchObject({ outside: '30', invested: '50' });
  });

  it('adds up what stands outside from two transfers', () => {
    const first = [buy('30', '0.1'), buy(null, '1'), send('1.1', '1')];
    const second = [buy('20', '0.1', 'O'), buy(null, '1', 'O'), send('1.1', '1', 'O')];
    expect(held(...first, ...second)).toMatchObject({ outside: '50', invested: '0' });
  });

  it('adds what arrives between two sales to what is still there', () => {
    const all = held(buy('100', '1', 'W'), buy('60', '3'), sell('1'), send('1.5', '0.5', 'W', 'X'), sell('1'));
    expect(figures(all)).toEqual({ sales: ['20', '70'], held: [['1', '70']], outside: '0' });
  });

  it('gives one part for what a sale takes from two places of one purchase', () => {
    const all = held(buy('100', '3'), send('1', '1'), sell('2.5'));
    expect(parts(all)).toEqual([[['2.5', '83.33']]]);
    expect(figures(all).held).toEqual([['0.5', '16.67']]);
  });

  it('gives one part for each purchase, also when a sale comes back to the first', () => {
    const all = held(buy('100', '3'), buy('90', '1'), send('2', '2'), sell('3'));
    expect(parts(all)).toEqual([
      [
        ['2', '66.67'],
        ['1', '90'],
      ],
    ]);
    expect(figures(all).held).toEqual([['1', '33.33']]);
  });

  it('takes a cost of 0 as known', () => {
    const all = held(buy('0', '1'), buy('100', '1'), sell('1.5'));
    expect(parts(all)).toEqual([
      [
        ['1', '0'],
        ['0.5', '50'],
      ],
    ]);
    expect(figures(all).held).toEqual([['0.5', '50']]);
  });

  it('passes on what was paid as it is shown, when more was stored', () => {
    const all = held(buy('9.999', '1', 'W'), buy('1.01', '3'), sell('2'), send('1.5', '0.5', 'W', 'X'), sell('0.5'));
    expect(figures(all)).toEqual({ sales: ['0.67', '5.17'], held: [['0.5', '5.17']], outside: '0' });
  });

  it('splits what was paid as it is shown, when more was stored', () => {
    const all = held(buy('10.005', '3'), sell('1'), sell('1'), sell('1'));
    expect(figures(all).sales).toEqual(['3.33', '3.34', '3.33']);
  });

  it.each([
    { amount: '49.9963', fee: '0.13', paid: '50.13', why: 'to the cent' },
    { amount: '10.005', fee: '0', paid: '10', why: 'half a cent down to the even one' },
    { amount: '10.015', fee: '0', paid: '10.02', why: 'half a cent up to the even one' },
    { amount: '1.004', fee: '0.004', paid: '1.01', why: 'once, after the fee is added' },
  ])('rounds what was paid $why: $amount and a fee of $fee are $paid', ({ amount, fee, paid }) => {
    const all = held(withFee(buy(null, '1'), amount, fee));
    expect(all.purchases[0]).toMatchObject({ paid, invested: paid });
  });

  it.each([
    { amount: '49.9963', fee: '0.13', received: '49.87', why: 'to the cent' },
    { amount: '10.005', fee: '0', received: '10', why: 'half a cent down to the even one' },
    { amount: '10.015', fee: '0', received: '10.02', why: 'half a cent up to the even one' },
    { amount: '1.004', fee: '0.006', received: '1', why: 'once, after the fee is taken off' },
  ])('rounds what a sale brought in $why: $amount less $fee is $received', ({ amount, fee, received }) => {
    expect(held(buy('100', '1'), withFee(sell('1'), amount, fee)).sales[0]?.received).toBe(received);
  });

  it('keeps a cost that rounds to 0 as known', () => {
    const all = held(buy('0.005', '1'));
    expect(all.purchases[0]).toMatchObject({ paid: '0', invested: '0' });
    expect(all).toMatchObject({ heldUnits: '1', unknownUnits: '0' });
  });

  it('lets a sale take a purchase of its day, whichever was written first', () => {
    const bought = { ...buy('100', '1'), createdAt: instant('2026-01-01T12:00:00+00:00') };
    const sold = { ...sell('0.4'), createdAt: instant('2026-01-01T08:00:00+00:00') };
    for (const entries of [
      [bought, sold],
      [sold, bought],
    ])
      expect(figures(heldOfCoin(entries, BTC.id, PER_VENUE, 'EUR'))).toEqual({
        sales: ['40'],
        held: [['0.6', '60']],
        outside: '0',
      });
  });

  it('says of a sale which units have no known cost', () => {
    const all = held(buy(null, '1'), buy('100', '1'), sell('1.5'));
    expect(parts(all)).toEqual([
      [
        ['1', null],
        ['0.5', '50'],
      ],
    ]);
    expect(all.sales[0]).toMatchObject({ paid: '50', uncosted: '1', uncovered: '0' });
    expect(figures(all).held).toEqual([['0.5', '50']]);
    // Nobody knows what was paid for it, so nobody knows it of what is left, not even when nothing is.
    expect(all.purchases[0]).toMatchObject({ paid: null, heldUnits: '0', invested: null });
    expect(gone(all)[0]).toEqual([['sale', '2026-01-03', '1', null]]);
  });

  it('keeps a purchase whole at two places after two fees', () => {
    const all = held(buy('100', '1'), send('0.9', '0.8'), send('0.2', '0.1', 'K', 'O'));
    expect(figures(all)).toEqual({ sales: [], held: [['0.8', '100']], outside: '0' });
    expect(all.purchases[0]?.places.map((place) => [place.venue, place.units])).toEqual([
      ['W', '0.7'],
      ['O', '0.1'],
    ]);
    expect(gone(all)).toEqual([
      [
        ['fee', '2026-01-02', '0.1', null],
        ['fee', '2026-01-03', '0.1', null],
      ],
    ]);
  });

  it('counts the fee stored beside an amount: paid with it, received without it', () => {
    const all = held(withFee(buy(null, '1'), '99', '1'), withFee(sell('0.5'), '80', '0.75'));
    expect(all.purchases[0]?.paid).toBe('100');
    expect(figures(all)).toEqual({ sales: ['50'], held: [['0.5', '50']], outside: '0' });
    expect(all.sales[0]?.received).toBe('79.25');
  });

  it('passes on the cost of a purchase that uncovered units empty at the end', () => {
    const all = held(sell('1'), buy('100', '1'), buy('60', '1'));
    expect(figures(all)).toEqual({ sales: ['0'], held: [['1', '160']], outside: '0' });
    expect(gone(all)).toEqual([[['uncovered', '2026-01-02', '1', null]], []]);
    expect(all.purchases[0]?.gone[0]?.by).toBeNull();
  });

  it('names that cost outside when nothing is held', () => {
    expect(held(sell('1'), buy('100', '1'))).toMatchObject({ outside: '100', invested: '0', heldUnits: '0' });
  });

  it('passes on what one fee leaves of two purchases to the same one', () => {
    const all = held(buy('30', '0.1'), buy('20', '0.1'), buy('100', '1'), send('1.2', '1'));
    expect(figures(all)).toEqual({ sales: [], held: [['1', '150']], outside: '0' });
  });

  it('rounds each cost that arrives and not their sum', () => {
    const all = held(buy('10.005', '0.1'), buy('10.005', '0.1'), buy('100', '3'), send('3.2', '3'), sell('1', 'W'));
    expect(figures(all)).toEqual({ sales: ['40'], held: [['2', '80']], outside: '0' });
  });

  it('names outside what one fee leaves of two purchases when the third has no known cost', () => {
    const all = held(buy('30', '0.1'), buy('20', '0.1'), buy(null, '1'), send('1.2', '1'));
    expect(all).toMatchObject({ outside: '50', invested: '0', unknownUnits: '1' });
  });

  it('passes a cost on to a purchase that cost 0', () => {
    expect(figures(held(buy('30', '0.1'), buy('0', '1'), send('1.1', '1'))).held).toEqual([['1', '30']]);
  });

  it('takes a fee paid at the destination like any other', () => {
    const all = held(buy('80', '0.5', 'W'), send('0.05', '0.04'));
    expect(figures(all).held).toEqual([['0.49', '80']]);
    expect(gone(all)).toEqual([[['fee', '2026-01-02', '0.01', null]]]);
  });

  it('matches by the scope and the rule it is given', () => {
    const entries = daily(buy('10', '1'), buy('20', '1', 'W'), buy('30', '1'), sell('1', 'W'));
    const paid = (context: Parameters<typeof heldOfCoin>[2]) =>
      heldOfCoin(entries, BTC.id, context, 'EUR').sales[0]?.paid;
    expect(paid(DEFAULT_HOLDING_CONTEXT)).toBe('10');
    expect(paid(PER_VENUE)).toBe('20');
    expect(paid({ lotScope: 'global', lotRule: 'lifo' })).toBe('30');
  });

  it('gives the strip its purchases as they are', () => {
    const { purchases } = held(buy('100', '1'), buy('100', '1'), buy('50', '1'), sell('1.5'));
    expect(purchases.map((each) => each.heldUnits)).toEqual(['0', '0.5', '1']);
    const { stripes } = purchaseStrip(purchases, date('2026-12-29'));
    expect(stripes.map((stripe) => stripe.share)).toEqual(['0.5', '0.5']);
    expect(sum(stripes.map((stripe) => stripe.share))).toBe('1');
  });
});

describe('heldRecord (docs/DOMAIN.md §3.17)', () => {
  it('adds up its coins, in the order of their first purchase', () => {
    const ether = (entry: Entry) => ({ ...entry, coin: ETH.id });
    const entries = daily(
      sell('1'),
      ether(buy('40', '2')),
      buy('100', '1'),
      ether(sell('0.5')),
      { ...buy('7', '1'), deletedAt: instant('2026-02-01T09:00:00+00:00') },
      buy(null, '3'),
    );
    const record = heldRecord(entries, PER_VENUE, 'EUR');
    expect(record.coins.map((each) => each.coin)).toEqual([ETH.id, BTC.id]);
    expect(record.coins).toEqual([ETH, BTC].map(({ id }) => heldOfCoin(entries, id, PER_VENUE, 'EUR')));
    expect(record).toMatchObject({ invested: '30', outside: '100' });
  });

  it('keeps the sales of a coin without a purchase, after the others', () => {
    const entries = daily(sell('1'), { ...buy('40', '2'), coin: ETH.id });
    const { coins } = heldRecord(entries, PER_VENUE, 'EUR');
    expect(coins.map((each) => [each.coin, each.sales.length])).toEqual([
      [ETH.id, 0],
      [BTC.id, 1],
    ]);
  });

  it('is empty without entries, or with deleted ones only', () => {
    const deleted = { ...buy('7', '1'), deletedAt: instant('2026-02-01T09:00:00+00:00') };
    expect(heldRecord([deleted], PER_VENUE, 'EUR').coins).toEqual([]);
    expect(heldRecord([], DEFAULT_HOLDING_CONTEXT, 'EUR')).toEqual({ coins: [], invested: '0', outside: '0' });
  });
});
