// The pieces of a coin that still hold units, by venue (docs/DOMAIN.md §3.7), so a sale or a transfer finds the first
// one it takes from without going through every purchase.
import type { CalendarDate } from '../dates/calendar';
import type { Units } from '../money/decimal';
import { defined } from '../result';

/**
 * Units of one purchase at one place. `lot` is the purchase's place in `compareEntries` order, `order` the place's in
 * its purchase.
 */
export type Piece = {
  readonly lot: number;
  readonly order: number;
  readonly venue: string | null;
  readonly since: CalendarDate | null;
  units: Units;
};

/** The end of the order a piece is taken from: the oldest first, or the newest under `lifo`. */
export type End = 'oldest' | 'newest';

const compare = (a: Piece, b: Piece) => a.lot - b.lot || a.order - b.order;

export class OpenPieces {
  /** Each venue's pieces, sorted by `compare`; a venue with none has no list. */
  readonly #lists = new Map<string | null, Piece[]>();
  #looks = 0;

  /** How many pieces it has looked at so far: the measure of its work. */
  get looks(): number {
    return this.#looks;
  }

  add(piece: Piece): void {
    const list = this.#lists.get(piece.venue);
    if (list === undefined) {
      this.#lists.set(piece.venue, [piece]);
      return;
    }
    // Most pieces belong at the end, so the last one is compared first; only then is the place searched by halves.
    let [low, high, middle] = [0, list.length, list.length - 1];
    while (low < high) {
      this.#looks += 1;
      if (compare(defined(list[middle], 'piece'), piece) < 0) low = middle + 1;
      else high = middle;
      middle = Math.floor((low + high) / 2);
    }
    list.splice(low, 0, piece);
  }

  /** The first piece among `venues`, counted from one end. */
  first(venues: readonly (string | null)[], from: End): Piece | undefined {
    let first: Piece | undefined;
    for (const venue of venues) {
      const piece = this.#lists.get(venue)?.at(from === 'oldest' ? 0 : -1);
      if (piece === undefined) continue;
      this.#looks += 1;
      if (first === undefined || compare(piece, first) < 0 === (from === 'oldest')) first = piece;
    }
    return first;
  }

  /** Removes the piece `first` gave from the same end, once it is empty. */
  removeFirst(piece: Piece, from: End): void {
    const list = defined(this.#lists.get(piece.venue), 'venue');
    if (from === 'oldest') list.shift();
    else list.pop();
    if (list.length === 0) this.#lists.delete(piece.venue);
  }

  /** The venues with a piece. */
  venues(): readonly (string | null)[] {
    return [...this.#lists.keys()];
  }
}
