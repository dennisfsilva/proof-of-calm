// What the units still held are worth against what was paid for them, and what a purchase was worth at the end of each
// full year (docs/DOMAIN.md §3.18). What is held and what was paid come from held.ts; the planner's figures are
// portfolio.ts's.
import { fullYears } from '../dates/age';
import type { CalendarDate } from '../dates/calendar';
import { closeDated } from '../market/snapshot';
import { type CurrencyCode, MINOR_UNITS } from '../money/currency';
import {
  isPositive,
  isZero,
  type Money,
  minus,
  type Percent,
  type Price,
  percentage,
  round,
  sum,
  type Units,
  valueAt,
} from '../money/decimal';
import { quotientSignificant } from '../money/significant';
import type { CoinId } from '../schema/ids';
import type { PriceHistories } from '../schema/prices';
import type { HeldOfCoin, HeldPurchase, HeldRecord } from './held';

/** One close for each coin that has one, in the record's currency. */
export type LastCloses = {
  readonly currency: CurrencyCode;
  readonly coins: Readonly<Partial<Record<CoinId, Price>>>;
};

/** `value` counts every unit held; `difference` and `percent` only those whose cost is known. */
export type Worth = {
  /** Null without a price, 0 when no units are held. */
  readonly value: Money | null;
  /** Of the units whose cost is known; with `unknownValue` it adds up to `value`. Null when `value` is. */
  readonly knownValue: Money | null;
  /** Of the units whose cost nobody knows: `value` less `knownValue`. */
  readonly unknownValue: Money | null;
  /** The value of the units of known cost less what was paid for them; null when there are none or no price. */
  readonly difference: Money | null;
  /** Of what was paid, four places; null when nothing was paid. */
  readonly percent: Percent | null;
};

export type CoinWorth = Worth & {
  readonly coin: CoinId;
  readonly units: Units;
  /** Held, cost unknown: `value` counts them; `invested`, `average` and `difference` leave them out. */
  readonly unknownUnits: Units;
  readonly invested: Money;
  /** Null when no unit of known cost is held. */
  readonly average: Price | null;
  readonly price: Price | null;
};

export type RecordWorth = Worth & {
  /** In the order of `heldRecord`, those with nothing left too. */
  readonly coins: readonly CoinWorth[];
  /** Coins held without a price: `value`, `difference` and `against` leave them out, and the screen names them. */
  readonly missing: readonly CoinId[];
  /** What was paid for the units that `value` counts; the record's `invested` when `missing` is empty. */
  readonly against: Money;
};

export type PurchaseYear = {
  readonly years: number;
  readonly date: CalendarDate;
  /** Still held of it at the end of that day. */
  readonly units: Units;
  /** At that day's own close; null when there is none. */
  readonly value: Money | null;
  /** The day is later than the coin's newest close, so its close may still come. */
  readonly pending: boolean;
};

/** An average's significant figures, and the fewest places it has. */
const AVERAGE_DIGITS = 10;

const ZERO = '0' as Money;

function priceOfCoin(closes: LastCloses, coin: CoinId, currency: CurrencyCode): Price | null {
  return closes.currency === currency ? (closes.coins[coin] ?? null) : null;
}

/** To the currency's minor unit, half to even. */
function roundedValue(units: Units, price: Price, currency: CurrencyCode): Money {
  return round(valueAt(units, price), MINOR_UNITS[currency], 'half-even');
}

function percentOfPaid(difference: Money | null, paid: Money): Percent | null {
  return difference !== null && isPositive(paid) ? percentage(difference, paid) : null;
}

type Holding = { readonly units: Units; readonly known: Units; readonly invested: Money };

function worthOf({ units, known, invested }: Holding, price: Price | null, currency: CurrencyCode): Worth {
  const nothing = { difference: null, percent: null };
  if (isZero(units)) return { value: ZERO, knownValue: ZERO, unknownValue: ZERO, ...nothing };
  if (price === null) return { value: null, knownValue: null, unknownValue: null, ...nothing };
  const value = roundedValue(units, price, currency);
  const knownValue = roundedValue(known, price, currency);
  const difference = isZero(known) ? null : minus(knownValue, invested);
  return {
    value,
    knownValue,
    // Never rounded by itself: the two could then miss `value` by a cent.
    unknownValue: minus(value, knownValue),
    difference,
    percent: percentOfPaid(difference, invested),
  };
}

function coinWorth(held: HeldOfCoin, closes: LastCloses, currency: CurrencyCode): CoinWorth {
  const { coin, heldUnits: units, unknownUnits, invested } = held;
  const known = minus(units, unknownUnits);
  const price = priceOfCoin(closes, coin, currency);
  return {
    coin,
    units,
    unknownUnits,
    invested,
    average: isZero(known)
      ? null
      : quotientSignificant<Price>(invested, known, AVERAGE_DIGITS, AVERAGE_DIGITS, 'half-even'),
    price,
    ...worthOf({ units, known, invested }, price, currency),
  };
}

/** Each coin and the record in all, whose figures are the sums of the coins' as they are shown. */
export function recordWorth(record: HeldRecord, closes: LastCloses, currency: CurrencyCode): RecordWorth {
  const coins = record.coins.map((held) => coinWorth(held, closes, currency));
  const held = coins.filter(({ units }) => isPositive(units));
  const priced = held.filter(({ value }) => value !== null);
  const differences = coins.flatMap(({ difference }) => difference ?? []);
  const difference = differences.length > 0 ? sum(differences) : null;
  const against = sum(priced.map(({ invested }) => invested));
  const total = (part: 'value' | 'knownValue' | 'unknownValue') =>
    held.length > 0 && priced.length === 0 ? null : sum(coins.flatMap((coin) => coin[part] ?? []));
  return {
    coins,
    missing: held.filter(({ value }) => value === null).map(({ coin }) => coin),
    against,
    value: total('value'),
    knownValue: total('knownValue'),
    unknownValue: total('unknownValue'),
    difference,
    percent: percentOfPaid(difference, against),
  };
}

export function purchaseWorth(purchase: HeldPurchase, closes: LastCloses, currency: CurrencyCode): Worth {
  const { coin, heldUnits: units, invested } = purchase;
  const holding =
    invested === null ? { units, known: '0' as Units, invested: ZERO } : { units, known: units, invested };
  return worthOf(holding, priceOfCoin(closes, coin, currency), currency);
}

/** A purchase's completed years, the first first; none from the one at whose end nothing was left. */
export function purchaseYears(
  purchase: HeldPurchase,
  histories: PriceHistories,
  currency: CurrencyCode,
  today: CalendarDate,
): readonly PurchaseYear[] {
  const history = (histories.currency === currency && histories.coins[purchase.coin]) || [];
  const newest = history.at(-1)?.[0];
  return fullYears(purchase.date, today)
    .map(({ years, date }): PurchaseYear => {
      const gone = purchase.gone.filter((leaving) => leaving.date <= date);
      const units = minus(purchase.units, sum(gone.map((leaving) => leaving.units)));
      const close = closeDated(history, date);
      const value = close === null ? null : roundedValue(units, close, currency);
      return { years, date, units, value, pending: newest !== undefined && newest < date };
    })
    .filter(({ units }) => isPositive(units));
}
