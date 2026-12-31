import type { CalendarDate, CoinId, EntityId, Entry, Instant } from '@proofofcalm/core';
import { type SampleName, type SampleRow, sampleRows } from './rows';

// Purchases outside a plan: a sample has none.
const KINDS = { buy: 'extra', sell: 'sell', move: 'move' } as const;

/** The ids are counted, so that a sample has the same ones in every build. */
function entryOf(row: SampleRow, index: number): Entry {
  const { kind, date, coin, amount, units, place, to, received } = row;
  const at = `${date}T12:00:00+00:00` as Instant;
  return {
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}` as EntityId,
    kind: KINDS[kind],
    date,
    coin: coin as CoinId,
    amount,
    units,
    fee: null,
    note: '',
    slot: null,
    venue: place,
    // The schema refuses these two on every other kind, undefined included.
    ...(kind === 'move' && { to, received }),
    source: 'manual',
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
  };
}

/** The sample as the store holds a record, without what is dated after `until`. */
export const sampleEntries = (name: SampleName, until: CalendarDate): readonly Entry[] =>
  sampleRows(name)
    .map(entryOf)
    .filter(({ date }) => date <= until);
