import { describe, expect, it } from 'vitest';
import { units } from '../../test/builders';
import { OpenPieces, type Piece } from './open-pieces';

const piece = (lot: number, order = 0, venue: string | null = 'Kraken'): Piece => ({
  lot,
  order,
  venue,
  since: null,
  units: units('1'),
});
const holding = (...pieces: Piece[]) => {
  const open = new OpenPieces();
  for (const each of pieces) open.add(each);
  return open;
};
/** The lot and order of every piece at `venues`, taken one by one from one end. */
const drain = (open: OpenPieces, venues: readonly (string | null)[], from: 'oldest' | 'newest') => {
  const taken: [number, number][] = [];
  for (let next = open.first(venues, from); next !== undefined; next = open.first(venues, from)) {
    taken.push([next.lot, next.order]);
    open.removeFirst(next, from);
  }
  return taken;
};

describe('OpenPieces (docs/DOMAIN.md §3.7)', () => {
  it('keeps a venue in the order of its purchases, wherever a piece is added', () => {
    const added = [piece(2), piece(6), piece(4), piece(0), piece(8), piece(4, 1), piece(3)];
    const sorted = [
      [0, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [4, 1],
      [6, 0],
      [8, 0],
    ];
    expect(drain(holding(...added), ['Kraken'], 'oldest')).toEqual(sorted);
    expect(drain(holding(...added), ['Kraken'], 'newest')).toEqual(sorted.toReversed());
  });

  it('gives the oldest or the newest piece among the venues asked for, and no other venue’s', () => {
    const open = holding(piece(0, 0, null), piece(1, 0, 'Ledger'), piece(2), piece(2, 1, 'Ledger'), piece(3, 0, null));
    expect(open.first(['Kraken', 'Ledger'], 'oldest')).toMatchObject({ lot: 1, order: 0 });
    expect(open.first(['Ledger', 'Kraken'], 'newest')).toMatchObject({ lot: 2, order: 1 });
    expect(open.first([null], 'newest')).toMatchObject({ lot: 3, venue: null });
    expect(open.first(['Bitvavo'], 'oldest')).toBeUndefined();
    expect(open.first([], 'oldest')).toBeUndefined();
  });

  it('forgets a venue whose last piece goes, and knows it again when units arrive', () => {
    const only = piece(1, 0, 'Ledger');
    const open = holding(piece(0), only);
    expect(open.venues()).toEqual(['Kraken', 'Ledger']);
    open.removeFirst(only, 'newest');
    expect(open.venues()).toEqual(['Kraken']);
    expect(open.first(['Ledger'], 'oldest')).toBeUndefined();
    open.add(only);
    expect(open.first(['Ledger'], 'oldest')).toBe(only);
  });

  it('looks at one piece to add at the end, and by halves to add before it', () => {
    const open = new OpenPieces();
    for (let lot = 0; lot < 1024; lot += 1) open.add(piece(2 * lot));
    expect(open.looks).toBe(1023);
    open.add(piece(501));
    expect(open.looks - 1023).toBeLessThanOrEqual(11);
    const before = open.looks;
    open.first(['Kraken', 'Ledger'], 'oldest');
    expect(open.looks - before).toBe(1);
  });
});
