// Which purchases every sale and move took (docs/DOMAIN.md §3.7): what `matchLots` gives, in work that grows with the
// number of entries and not with its square.
import type { CalendarDate } from '../dates/calendar';
import { isPositive, min, minus, plus, sum, type Units } from '../money/decimal';
import { liveEntries } from '../plan/statuses';
import { defined } from '../result';
import type { LotRule, LotScope } from '../schema/country';
import type { Entry } from '../schema/entry';
import type { CoinId } from '../schema/ids';
import { entryRole, unitsIn, unitsOut } from './effect';
import {
  feeUnmatched,
  type LotMatch,
  type MoveMatch,
  matchingOrder,
  type SaleMatch,
  type SaleTake,
  venueGroup,
} from './lots';
import { OpenPieces, type Piece } from './open-pieces';

/** A purchase, its units not gone yet, and every place they have been at in order, the empty ones too. */
type Purchase = { readonly entry: Entry; left: Units; readonly places: Map<string, Piece> };

/** The result of `matchLots(entries, coin, scope, rule)`, field for field. A test hands in `open` to read its `looks`. */
export function matchUnits(
  entries: readonly Entry[],
  coin: CoinId,
  scope: LotScope,
  rule: LotRule = 'fifo',
  open: OpenPieces = new OpenPieces(),
): LotMatch {
  const from = rule === 'lifo' ? 'newest' : 'oldest';
  // The matching order keeps the purchases among themselves in `compareEntries` order, and so the sales and the moves:
  // one walk numbers the purchases and lists all three as the result does.
  const purchases: Purchase[] = [];
  const sales: SaleMatch[] = [];
  const moves: MoveMatch[] = [];

  /** Adds units to the purchase's place at `venue` since `since`; a place left empty before keeps its order. */
  const arrive = (lot: number, venue: string | null, since: CalendarDate | null, units: Units) => {
    const { places } = defined(purchases[lot], 'purchase');
    const key = `${since} ${venue}`;
    const place = places.get(key);
    if (place === undefined) {
      const piece = { lot, order: places.size, venue, since, units };
      places.set(key, piece);
      open.add(piece);
      return;
    }
    const wasEmpty = !isPositive(place.units);
    place.units = plus(place.units, units);
    if (wasEmpty) open.add(place);
  };

  /** Takes the units of a sale or a move from the pieces open now. */
  const take = (entry: Entry, move: boolean): Omit<MoveMatch, 'id' | 'units' | 'fee'> & { uncosted: Units } => {
    let toMatch = entry.units;
    // The units that leave the coin come first: all of a sale's, a move's fee; a move's other units change place.
    let leaving = unitsOut(entry);
    let uncosted = '0' as Units;
    const takes: SaleTake[] = [];
    /** Takes from the pieces at `venues`, first to last, until nothing is `wanted` or none is left. */
    const takeFrom = (venues: readonly (string | null)[], wanted: () => Units) => {
      while (isPositive(wanted())) {
        const piece = open.first(venues, from);
        if (piece === undefined) return;
        const purchase = defined(purchases[piece.lot], 'purchase');
        const taken = min(piece.units, wanted());
        const gone = min(taken, leaving);
        const kept = minus(taken, gone);
        piece.units = minus(piece.units, taken);
        if (!isPositive(piece.units)) open.removeFirst(piece, from);
        purchase.left = minus(purchase.left, gone);
        toMatch = minus(toMatch, taken);
        leaving = minus(leaving, gone);
        takes.push({ lot: purchase.entry.id, units: taken, venue: piece.venue, since: piece.since });
        if (purchase.entry.amount === null) uncosted = plus(uncosted, taken);
        if (isPositive(kept)) arrive(piece.lot, defined(entry.to, 'destination'), entry.date, kept);
      }
    };

    const groupScope = move ? 'per-venue' : scope;
    const ours = (venue: string | null) => venueGroup(venue, groupScope) === venueGroup(entry.venue, groupScope);
    // Never the destination's, so no piece this move brings there is taken again.
    const venues = open.venues().filter((venue) => !move || venue !== entry.to);
    takeFrom(venues.filter(ours), () => toMatch);
    takeFrom(
      venues.filter((venue) => !ours(venue)),
      () => toMatch,
    );
    const unpaid = leaving;
    // The fee those pieces left unpaid comes from the destination's own (ADR-0055); then no unit has arrived there.
    if (move) takeFrom([defined(entry.to, 'destination')], () => leaving);
    return { uncosted, unmatched: toMatch, takes, atDestination: minus(unpaid, leaving) };
  };

  const own = liveEntries(entries).filter((entry) => entry.coin === coin);
  for (const entry of own.sort(matchingOrder)) {
    const role = entryRole(entry.kind);
    if (role === 'purchase') {
      const units = unitsIn(entry);
      purchases.push({ entry, left: units, places: new Map() });
      arrive(purchases.length - 1, entry.venue, null, units);
      continue;
    }
    const { uncosted, atDestination, ...match } = take(entry, role === 'move');
    const { id, units } = entry;
    if (role === 'move') moves.push({ id, units, fee: unitsOut(entry), atDestination, ...match });
    else sales.push({ id, units, uncosted, ...match });
  }

  const lots = purchases.map(({ entry, left, places }) => ({
    id: entry.id,
    coin: entry.coin,
    date: entry.date,
    createdAt: entry.createdAt,
    venue: entry.venue,
    units: entry.units,
    cost: entry.amount,
    fee: entry.fee,
    remainingUnits: left,
    places: [...places.values()]
      .filter((place) => isPositive(place.units))
      .map(({ venue, since, units }) => ({ venue, since, units })),
  }));
  const unmatchedUnits = sum([...sales.map((sale) => sale.unmatched), ...moves.map(feeUnmatched)]);
  return { lots, sales, moves, unmatchedUnits };
}
