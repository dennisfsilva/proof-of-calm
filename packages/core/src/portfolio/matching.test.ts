import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, ETH, instant, units } from '../../test/builders';
import { addDays } from '../dates/calendar';
import type { LotRule, LotScope } from '../schema/country';
import type { Entry } from '../schema/entry';
import { matchUnits } from './matching';
import { OpenPieces } from './open-pieces';

const buy = (day: string, quantity: string, venue: string | null) =>
  anEntry({ kind: 'extra', slot: null, date: date(day), units: units(quantity), venue });
const sell = (day: string, quantity: string, venue: string | null) =>
  anEntry({ kind: 'sell', slot: null, date: date(day), units: units(quantity), venue });
const move = (day: string, sent: string, received: string, venue: string, to: string) =>
  aMove({ date: date(day), units: units(sent), received: units(received), venue, to });

const taken = (takes: readonly { units: string; venue: string | null; since: string | null }[]) =>
  takes.map((take) => [take.units, take.venue, take.since]);

describe('matchUnits (docs/DOMAIN.md §3.7)', () => {
  it('counts the live entries of its coin only', () => {
    const entries = [
      buy('2026-01-01', '1', 'Kraken'),
      { ...buy('2026-01-02', '1', 'Kraken'), coin: ETH.id },
      { ...sell('2026-01-03', '1', 'Kraken'), deletedAt: instant('2026-01-04T09:00:00+00:00') },
    ];
    const { lots, sales } = matchUnits(entries, BTC.id, 'global');
    expect(lots.map((lot) => lot.remainingUnits)).toEqual(['1']);
    expect(sales).toEqual([]);
  });

  it('keeps one place, in its order, for two moves of one day to it, emptied by a move in between', () => {
    const entries = [
      buy('2026-01-01', '1', 'Kraken'),
      move('2026-02-01', '0.2', '0.2', 'Kraken', 'Ledger'),
      move('2026-02-01', '0.2', '0.2', 'Ledger', 'Bitvavo'),
      move('2026-02-01', '0.3', '0.3', 'Kraken', 'Ledger'),
      sell('2026-03-01', '0.1', 'Ledger'),
    ];
    const { lots, sales } = matchUnits(entries, BTC.id, 'per-venue');
    expect(taken(sales[0]?.takes ?? [])).toEqual([['0.1', 'Ledger', '2026-02-01']]);
    // Ledger was reached before Bitvavo, so it stays before it.
    expect(lots[0]?.places).toEqual([
      { venue: 'Kraken', since: null, units: '0.5' },
      { venue: 'Ledger', since: '2026-02-01', units: '0.2' },
      { venue: 'Bitvavo', since: '2026-02-01', units: '0.2' },
    ]);
  });

  it('takes the fee a move’s source cannot pay from its destination, and nothing else from there', () => {
    const entries = [buy('2026-01-01', '0.5', 'Ledger'), move('2026-02-01', '0.05', '0.04', 'Kraken', 'Ledger')];
    const { lots, moves, unmatchedUnits } = matchUnits(entries, BTC.id, 'per-venue');
    expect(moves[0]).toMatchObject({ fee: '0.01', atDestination: '0.01', unmatched: '0.04' });
    expect(taken(moves[0]?.takes ?? [])).toEqual([['0.01', 'Ledger', null]]);
    expect(lots[0]?.remainingUnits).toBe('0.49');
    expect(unmatchedUnits).toBe('0');
  });

  it('takes that fee from the newer place of a purchase first under lifo', () => {
    const entries = [
      buy('2026-01-01', '1', 'Kraken'),
      move('2026-02-01', '0.4', '0.4', 'Kraken', 'Ledger'),
      move('2026-03-01', '0.6', '0.6', 'Kraken', 'Ledger'),
      move('2026-04-01', '0.8', '0.1', 'Bitvavo', 'Ledger'),
    ];
    const feeTakes = (rule: LotRule) => taken(matchUnits(entries, BTC.id, 'global', rule).moves[2]?.takes ?? []);
    expect(feeTakes('lifo')).toEqual([
      ['0.6', 'Ledger', '2026-03-01'],
      ['0.1', 'Ledger', '2026-02-01'],
    ]);
    expect(feeTakes('fifo')).toEqual([
      ['0.4', 'Ledger', '2026-02-01'],
      ['0.3', 'Ledger', '2026-03-01'],
    ]);
  });
});

describe('the work of matchUnits', () => {
  const COUNT = 10_000;
  /** Entries spread over 2015 to 2026. */
  const spread = (entryOn: (day: string, index: number) => Entry) =>
    Array.from({ length: COUNT }, (_, index) =>
      entryOn(addDays(date('2015-01-01'), Math.floor((index * 4380) / COUNT)), index),
    );
  const mixed = spread((day, index) => {
    if (index % 10 === 8) return sell(day, '0.004', 'Kraken');
    if (index % 10 === 9) return move(day, '0.004', '0.0039', 'Kraken', 'Ledger');
    return buy(day, '0.001', 'Kraken');
  });
  const unnamed = spread((day, index) =>
    index % 5 === 4 ? move(day, '0.004', '0.0039', 'Kraken', 'Ledger') : buy(day, '0.001', null),
  );

  // Counted, not timed, so the figure is the same on every machine. Going through every purchase for each sale and
  // move looks at millions.
  it.each<[string, Entry[], LotScope, LotRule]>([
    ['purchases, sales and moves', mixed, 'per-venue', 'fifo'],
    ['the same in one queue, the latest first', mixed, 'global', 'lifo'],
    ['purchases with no venue, and moves', unnamed, 'per-venue', 'fifo'],
  ])('looks at fewer than 40 pieces an entry: %s', (_, entries, scope, rule) => {
    const open = new OpenPieces();
    expect(matchUnits(entries, BTC.id, scope, rule, open).lots.length).toBeGreaterThan(COUNT / 2);
    expect(open.looks).toBeGreaterThan(COUNT);
    expect(open.looks).toBeLessThan(40 * COUNT);
  });
});
