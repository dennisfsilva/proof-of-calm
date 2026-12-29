import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, instant, money, restartIds, units } from '../../test/builders';
import { isPositive, minus } from '../money/decimal';
import type { LotRule, LotScope } from '../schema/country';
import type { Entry } from '../schema/entry';
import { feeUnmatched, type LotMatch, matchLots } from './lots';
import { matchUnits } from './matching';

// docs/DOMAIN.md §3.7: `matchLots` goes through every purchase for every sale and move, and is the reference;
// `matchUnits` must give the same result, whatever the kinds, dates, venues, scope and rule.

const DAYS = ['2025-01-10', '2025-06-10', '2025-11-10', '2026-03-10', '2026-08-10'];
const QUANTITIES = ['0.001', '0.004', '0.01', '0.025', '0.10'];
const PLACES = ['Kraken', 'Bitvavo', 'Ledger'] as const;
const SCOPES: LotScope[] = ['global', 'per-venue'];
const RULES: LotRule[] = ['fifo', 'lifo'];

type Shape = { day: string; quantity: string; venue: string | null; to: string; whole: boolean };

/** A valid move: `to` a venue other than its source, `received` all units sent or 0.001 fewer. */
const moveOf = ({ day, quantity, venue, to, whole }: Shape) =>
  aMove({
    coin: BTC.id,
    date: date(day),
    units: units(quantity),
    venue,
    to: to === venue ? PLACES[(PLACES.indexOf(to as (typeof PLACES)[number]) + 1) % PLACES.length] : to,
    received: whole || quantity === '0.001' ? units(quantity) : minus(units(quantity), units('0.001')),
  });

const drawn = fc.record({
  kind: fc.constantFrom('extra', 'held', 'sell', 'move'),
  day: fc.constantFrom(...DAYS),
  // Two moments, so that entries of one day are not always in the order of the array.
  createdAt: fc.constantFrom('2026-09-01T09:00:00+00:00', '2026-09-02T09:00:00+00:00'),
  quantity: fc.constantFrom(...QUANTITIES),
  cost: fc.constantFrom('100', '0', null),
  venue: fc.constantFrom(...PLACES, null, ''),
  to: fc.constantFrom(...PLACES),
  whole: fc.boolean(),
});
const record = fc.array(drawn, { maxLength: 14 }).map((rows) => {
  restartIds();
  return rows.map(({ kind, createdAt, cost, ...shape }): Entry => {
    if (kind === 'move') return { ...moveOf(shape), createdAt: instant(createdAt) };
    return anEntry({
      kind,
      slot: null,
      date: date(shape.day),
      units: units(shape.quantity),
      amount: kind === 'held' ? cost && money(cost) : money('100'),
      venue: shape.venue,
      createdAt: instant(createdAt),
    });
  });
});

const buy = (venue: string | null, quantity = '0.01', day = '2025-01-10') =>
  anEntry({ kind: 'extra', slot: null, date: date(day), units: units(quantity), venue });
const sale = (venue: string | null, quantity: string, day: string) =>
  anEntry({ kind: 'sell', slot: null, date: date(day), units: units(quantity), venue });
const at = (day: string, quantity: string, venue: string | null, to: string, whole: boolean) =>
  moveOf({ day, quantity, venue, to, whole });
// The edge cases of lots.property.test.ts: a move from a venue with nothing there, one larger than all units held, one
// that sends everything, two moves on one day, and a sale at the destination on the move's date.
const EDGES: Entry[][] = [
  [buy('Kraken'), at('2025-06-10', '0.01', 'Bitvavo', 'Ledger', false)],
  [buy('Kraken'), at('2025-06-10', '0.10', 'Kraken', 'Ledger', false)],
  [buy('Kraken'), buy('Ledger'), at('2025-06-10', '0.01', 'Kraken', 'Ledger', true)],
  [
    buy('Kraken', '0.025'),
    at('2025-06-10', '0.01', 'Kraken', 'Ledger', false),
    at('2025-06-10', '0.004', 'Kraken', 'Bitvavo', false),
  ],
  [
    buy('Kraken'),
    buy(null),
    sale('Ledger', '0.004', '2025-06-10'),
    at('2025-06-10', '0.01', 'Kraken', 'Ledger', false),
  ],
];

/** What can happen to a sale, a move or a purchase in a match. */
const OUTCOMES: { readonly [name: string]: (match: LotMatch) => boolean } = {
  'a sale finds too few units': ({ sales }) => sales.some((each) => isPositive(each.unmatched)),
  'a sale takes units with no known cost': ({ sales }) => sales.some((each) => isPositive(each.uncosted)),
  'a sale takes from two venues': ({ sales }) =>
    sales.some((each) => new Set(each.takes.map((take) => take.venue)).size > 1),
  'a move takes from two venues': ({ moves }) =>
    moves.some((each) => new Set(each.takes.map((take) => take.venue)).size > 1),
  'a fee comes from the destination': ({ moves }) => moves.some((each) => isPositive(each.atDestination)),
  'a fee no piece covers': ({ moves }) => moves.some((each) => isPositive(feeUnmatched(each))),
  'a purchase lies at two places': ({ lots }) => lots.some((lot) => lot.places.length > 1),
};

describe('matchUnits (docs/DOMAIN.md §3.7)', () => {
  it('gives the result of matchLots for any record, scope and rule', () => {
    fc.assert(
      fc.property(record, (entries) => {
        for (const scope of SCOPES)
          for (const rule of RULES)
            expect(matchUnits(entries, BTC.id, scope, rule)).toStrictEqual(matchLots(entries, BTC.id, scope, rule));
      }),
      { numRuns: 100, examples: EDGES.map((entries) => [entries]) },
    );
  });

  it('is drawn records in which every outcome of a match happens', () => {
    const matches = fc
      .sample(record, { numRuns: 200, seed: 20261229 })
      .map((entries) => matchLots(entries, BTC.id, 'per-venue'));
    for (const [name, happens] of Object.entries(OUTCOMES)) expect(matches.some(happens), name).toBe(true);
  });
});
