// What is still held of every purchase and what was paid for it, and what each sale's units had cost (docs/DOMAIN.md
// §3.17, ADR-0072 items 9 and 12 to 14). The planner's figures are portfolio.ts's.
import type { CalendarDate, Instant } from '../dates/calendar';
import { afterFee, afterSale, type CostLeft, costLeft, stillIn, withMore } from '../money/cost-left';
import { type CurrencyCode, MINOR_UNITS } from '../money/currency';
import {
  compare,
  decimalPlaces,
  isPositive,
  type Money,
  min,
  minus,
  plus,
  round,
  sum,
  type Units,
} from '../money/decimal';
import { liveEntries } from '../plan/statuses';
import { defined } from '../result';
import type { Entry } from '../schema/entry';
import type { CoinId, EntityId } from '../schema/ids';
import { entryRole } from './effect';
import {
  compareEntries,
  type HoldingContext,
  heldLots,
  type LotMatch,
  matchingOrder,
  type Place,
  type SaleTake,
} from './lots';
import { matchUnits } from './matching';

/** Units that left a purchase. */
export type Leaving = {
  readonly kind: 'sale' | 'fee' | 'uncovered';
  /** The sale or the transfer; null for `uncovered`. */
  readonly by: EntityId | null;
  /** Its day; for `uncovered` the purchase's own. */
  readonly date: CalendarDate;
  readonly units: Units;
  /** A sale's part; null for a fee, for uncovered units and when nobody knows the cost. */
  readonly cost: Money | null;
};

export type HeldPurchase = {
  readonly id: EntityId;
  readonly coin: CoinId;
  readonly date: CalendarDate;
  readonly createdAt: Instant;
  /** Bought. */
  readonly units: Units;
  /** The amount plus the fee, in whole cents; null when nobody knows it. */
  readonly paid: Money | null;
  readonly heldUnits: Units;
  /** What stands behind `heldUnits`: 0 once none are left, null whenever `paid` is. */
  readonly invested: Money | null;
  readonly places: readonly Place[];
  /** In the order they left. */
  readonly gone: readonly Leaving[];
};

export type HeldSale = {
  readonly id: EntityId;
  readonly date: CalendarDate;
  readonly units: Units;
  /** The amount less the fee, in whole cents. */
  readonly received: Money;
  /** For the units it took, over the parts whose cost is known. */
  readonly paid: Money;
  /** Units it took whose cost nobody knows. */
  readonly uncosted: Units;
  /** Units no purchase held on its day covered. */
  readonly uncovered: Units;
  /** One for each purchase, in the order taken. */
  readonly parts: readonly { readonly purchase: EntityId; readonly units: Units; readonly paid: Money | null }[];
};

export type HeldOfCoin = {
  readonly coin: CoinId;
  /** In `compareEntries` order, those with nothing left too. */
  readonly purchases: readonly HeldPurchase[];
  readonly sales: readonly HeldSale[];
  readonly heldUnits: Units;
  /** Held, cost unknown: what `invested` leaves out. */
  readonly unknownUnits: Units;
  readonly invested: Money;
  /** Paid, and standing behind no units any more. */
  readonly outside: Money;
};

export type HeldRecord = {
  readonly coins: readonly HeldOfCoin[];
  readonly invested: Money;
  readonly outside: Money;
};

type Matching = Pick<HoldingContext, 'lotScope' | 'lotRule'>;

/** A purchase met so far; `cost` null when nobody knows it. */
type Purchase = { readonly entry: Entry; readonly paid: Money | null; cost: CostLeft | null; readonly gone: Leaving[] };

const NO_UNITS = '0' as Units;
const NO_FEE = '0' as Money;

// An entry can store finer amounts than the currency has. They are rounded here, before anything is worked out from
// them, so every figure adds up as it is read.

/** A purchase's cost with its fee, null when nobody knows it. */
function paidFor({ amount, fee }: Entry, digits: number): Money | null {
  return amount === null ? null : round(plus(amount, fee ?? NO_FEE), digits, 'half-even');
}

/** What a sale brought in, its fee taken off. */
function receivedFor({ amount, fee }: Entry, digits: number): Money {
  // The schema refuses a sale without an amount.
  return round(minus(amount as Money, fee ?? NO_FEE), digits, 'half-even');
}

/** The units taken from each purchase, one figure each, in the order first taken. */
function byPurchase(takes: readonly Pick<SaleTake, 'lot' | 'units'>[]): Map<EntityId, Units> {
  const units = new Map<EntityId, Units>();
  for (const take of takes) units.set(take.lot, plus(units.get(take.lot) ?? NO_UNITS, take.units));
  return units;
}

/** What a transfer's fee took from each purchase, and the purchases whose units arrived: its first units are the fee. */
function feeAndArrivals(takes: readonly SaleTake[], fee: Units) {
  let toPay = fee;
  const fees: SaleTake[] = [];
  const arrived: EntityId[] = [];
  for (const take of takes) {
    const units = min(take.units, toPay);
    toPay = minus(toPay, units);
    if (isPositive(units)) fees.push({ ...take, units });
    if (compare(take.units, units) > 0) arrived.push(take.lot);
  }
  return { fees: byPurchase(fees), arrived };
}

/** The lots of `heldLots`. It goes through every lot for each sale, so all units not covered go in as one sale's. */
function lotsHeld(match: LotMatch) {
  const units = match.unmatchedUnits;
  const uncovered = { id: '' as EntityId, units, uncosted: NO_UNITS, unmatched: units, takes: [] };
  return heldLots({ ...match, sales: [uncovered], moves: [] }).lots;
}

/** The first purchase that holds units and whose cost is known. */
function firstKnown(purchases: Iterable<Purchase>) {
  for (const purchase of purchases) {
    const { cost } = purchase;
    if (cost !== null && cost.units > 0n) return { purchase, cost };
  }
  return undefined;
}

/** What is held of a coin's purchases and what was paid for it. */
export function heldOfCoin(
  entries: readonly Entry[],
  coin: CoinId,
  { lotScope, lotRule }: Matching,
  currency: CurrencyCode,
): HeldOfCoin {
  const own = liveEntries(entries)
    .filter((entry) => entry.coin === coin)
    .sort(matchingOrder);
  const digits = MINOR_UNITS[currency];
  const unitDigits = own.reduce(
    (most, { units, received }) => Math.max(most, decimalPlaces(units), decimalPlaces(received ?? units)),
    0,
  );
  const match = matchUnits(own, coin, lotScope, lotRule);
  const matchedSales = new Map(match.sales.map((sale) => [sale.id, sale]));
  const matchedMoves = new Map(match.moves.map((move) => [move.id, move]));

  // The matching order keeps the purchases among themselves in `compareEntries` order, the oldest first.
  const purchases = new Map<EntityId, Purchase>();
  const sales: HeldSale[] = [];
  let outside = '0' as Money;
  const purchaseOf = (id: EntityId) => defined(purchases.get(id), 'purchase');

  /** Takes the units of a move's fee, or those not covered (null), and passes on the cost of purchases left empty. */
  const takeUnits = (taken: ReadonlyMap<EntityId, Units>, move: Entry | null, arrived: readonly EntityId[]) => {
    const rests: Money[] = [];
    for (const [id, units] of taken) {
      const purchase = purchaseOf(id);
      const { date } = move ?? purchase.entry;
      purchase.gone.push({ kind: move ? 'fee' : 'uncovered', by: move?.id ?? null, date, units, cost: null });
      if (purchase.cost === null) continue;
      purchase.cost = afterFee(purchase.cost, units);
      if (purchase.cost.units === 0n) rests.push(stillIn(purchase.cost));
    }
    if (rests.length === 0) return;
    const heir = firstKnown(arrived.map(purchaseOf)) ?? firstKnown(purchases.values());
    if (heir === undefined) outside = sum([outside, ...rests]);
    else heir.purchase.cost = rests.reduce((cost, rest) => withMore(cost, rest), heir.cost);
  };

  for (const entry of own) {
    const { id, date, units } = entry;
    const role = entryRole(entry.kind);
    if (role === 'purchase') {
      const paid = paidFor(entry, digits);
      const cost = paid === null ? null : costLeft(paid, units, digits, unitDigits);
      purchases.set(id, { entry, paid, cost, gone: [] });
    } else if (role === 'move') {
      const { takes, fee } = defined(matchedMoves.get(id), 'move');
      const { fees, arrived } = feeAndArrivals(takes, fee);
      takeUnits(fees, entry, arrived);
    } else {
      const { takes, uncosted, unmatched } = defined(matchedSales.get(id), 'sale');
      const parts = [...byPurchase(takes)].map(([lot, units]) => {
        const purchase = purchaseOf(lot);
        let paid: Money | null = null;
        if (purchase.cost !== null) ({ cost: purchase.cost, part: paid } = afterSale(purchase.cost, units));
        purchase.gone.push({ kind: 'sale', by: id, date, units, cost: paid });
        return { purchase: lot, units, paid };
      });
      const received = receivedFor(entry, digits);
      const paid = sum(parts.flatMap((part) => part.paid ?? []));
      sales.push({ id, date, units, received, paid, uncosted, uncovered: unmatched, parts });
    }
  }

  const lots = lotsHeld(match);
  const uncovered = lots.map(({ id, remainingUnits }, index) => ({
    lot: id,
    units: minus(defined(match.lots[index], 'lot').remainingUnits, remainingUnits),
  }));
  takeUnits(byPurchase(uncovered.filter(({ units }) => isPositive(units))), null, []);

  const held = lots.map(({ id, date, createdAt, units, remainingUnits, places }): HeldPurchase => {
    const { paid, cost, gone } = purchaseOf(id);
    const invested = cost && (isPositive(remainingUnits) ? stillIn(cost) : ('0' as Money));
    return { id, coin, date, createdAt, units, paid, heldUnits: remainingUnits, invested, places, gone };
  });
  return {
    coin,
    purchases: held,
    sales,
    heldUnits: sum(held.map((each) => each.heldUnits)),
    unknownUnits: sum(held.filter((each) => each.paid === null).map((each) => each.heldUnits)),
    invested: sum(held.flatMap((each) => each.invested ?? [])),
    outside,
  };
}

/** Every coin of the record, in the order of their first purchase; a coin with none comes after them. */
export function heldRecord(entries: readonly Entry[], context: Matching, currency: CurrencyCode): HeldRecord {
  const live = liveEntries(entries).sort(compareEntries);
  const bought = live.filter((entry) => entryRole(entry.kind) === 'purchase');
  const coins = [...new Set([...bought, ...live].map((entry) => entry.coin))].map((coin) =>
    heldOfCoin(live, coin, context, currency),
  );
  return {
    coins,
    invested: sum(coins.map((each) => each.invested)),
    outside: sum(coins.map((each) => each.outside)),
  };
}
