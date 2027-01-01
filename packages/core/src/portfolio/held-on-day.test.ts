import { describe, expect, it } from 'vitest';
import { aMove, anEntry, date, ETH, money, units } from '../../test/builders';
import type { Entry } from '../schema/entry';
import { heldRecord } from './held';
import { heldOnDay } from './held-on-day';

// docs/DOMAIN.md §3.17. That it equals the record cut after the day, on any record: held.property.test.ts.
const PER_VENUE = { lotScope: 'per-venue', lotRule: 'fifo' } as const;

const on = (day: string, quantity: string, overrides: Partial<Entry> = {}) =>
  anEntry({
    kind: 'extra',
    slot: null,
    date: date(day),
    amount: money('100'),
    units: units(quantity),
    venue: 'K',
    ...overrides,
  });
const sell = (day: string, quantity: string) => on(day, quantity, { kind: 'sell' });
const send = (day: string, sent: string, received: string) =>
  aMove({ date: date(day), units: units(sent), received: units(received), venue: 'K', to: 'W' });

const one = [on('2026-01-10', '1')];
const soldWhole = [...one, sell('2026-02-10', '1')];
const inThreeParts = [on('2026-01-10', '0.3'), ...['02', '03', '04'].map((month) => sell(`2026-${month}-10`, '0.1'))];
/** The fee of 0.1 is the whole of the first purchase. */
const feeTakesTheLast = [on('2026-01-10', '0.1'), on('2026-01-11', '1'), send('2026-02-10', '1.1', '1')];
/** The sale finds 1 of its 2 units; the other comes off the purchase made after it. */
const uncovered = [on('2026-01-10', '1'), sell('2026-02-10', '2'), on('2026-03-10', '1'), on('2026-03-11', '1')];
/** The sale finds nothing; its 0.5 come off the 1.1 bought after it, and 0.6 stay. */
const uncoveredInPart = [sell('2025-09-10', '0.5'), on('2026-01-10', '1.1')];
const twoCoins = [...soldWhole, on('2026-01-20', '5', { coin: ETH.id })];

describe('heldOnDay (docs/DOMAIN.md §3.17)', () => {
  it.each<[string, readonly Entry[], string, number, number]>([
    ['no purchase', [], '2026-01-10', 0, 0],
    ['the day before the first', one, '2026-01-09', 0, 0],
    ['the day of one', one, '2026-01-10', 1, 1],
    ['the day before it is sold whole', soldWhole, '2026-02-09', 1, 1],
    ['the day it is sold whole', soldWhole, '2026-02-10', 1, 0],
    ['the day after it is sold whole', soldWhole, '2026-02-11', 1, 0],
    ['bought and sold whole on one day', [...one, sell('2026-01-10', '1')], '2026-01-10', 1, 0],
    ['a part sold', inThreeParts, '2026-03-10', 1, 1],
    ['the last of three parts sold, exactly', inThreeParts, '2026-04-10', 1, 0],
    ['the day before a fee takes the last units', feeTakesTheLast, '2026-02-09', 2, 2],
    ['the day a fee takes the last units', feeTakesTheLast, '2026-02-10', 2, 1],
    ['units nobody covered, off from the day of their purchase', uncovered, '2026-03-10', 2, 0],
    ['the purchase after it, which they do not reach', uncovered, '2026-03-11', 3, 1],
    ['units nobody covered, only a part of their purchase', uncoveredInPart, '2026-01-10', 1, 1],
    ['two coins together, before one is sold', twoCoins, '2026-02-09', 2, 2],
    ['two coins together, after one is sold', twoCoins, '2026-02-10', 2, 1],
  ])('%s', (_, entries, day, bought, held) => {
    const purchases = heldRecord(entries, PER_VENUE, 'EUR').coins.flatMap((coin) => coin.purchases);
    expect(heldOnDay(purchases, date(day))).toEqual({ bought, held });
  });
});
