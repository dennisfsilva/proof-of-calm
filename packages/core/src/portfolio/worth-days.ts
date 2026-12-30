// What the record was worth on each day, beside what had been paid for it (docs/DOMAIN.md §3.19). What left a purchase,
// and when, comes from held.ts; today's figures are worth.ts's.
import { type CalendarDate, epochDay, fromEpochDay, minDate } from '../dates/calendar';
import { type CurrencyCode, MINOR_UNITS } from '../money/currency';
import { compare, decimalPlaces, isPositive, type Money } from '../money/decimal';
import { fromSteps, roundHalfEven, toSteps } from '../money/steps';
import { defined } from '../result';
import type { CoinId } from '../schema/ids';
import type { PriceHistories, PriceHistory } from '../schema/prices';
import type { HeldOfCoin, HeldRecord } from './held';
import { type LastCloses, type RecordWorth, recordWorth } from './worth';

export type WorthDay = {
  readonly date: CalendarDate;
  /** Every unit held that day of the coins that count. */
  readonly value: Money;
  /** What was paid for the coins that count. */
  readonly against: Money;
  /** As in `recordWorth`: of the units of known cost; null when none are held. */
  readonly difference: Money | null;
  /** Units came or went since the point before, a coin's first close bringing in those bought before it. */
  readonly moved: boolean;
};

export type WorthDays = {
  /** The oldest first. The last is `today`'s and is the headline. */
  readonly days: readonly WorthDay[];
  /** The days on which `against` changes, on their own day even without a close. Begins with the first point. */
  readonly steps: readonly { readonly date: CalendarDate; readonly against: Money }[];
  /** Coins held before their first close, left out until then; `from` null without any close. */
  readonly later: readonly { readonly coin: CoinId; readonly from: CalendarDate | null }[];
};

/** What one day changes in a coin, in whole steps. */
type Change = {
  /** Held, whatever they cost. */
  units: bigint;
  /** Held, of known cost. */
  known: bigint;
  /** Of known cost, taken off because a sale or a fee found no purchase for them. */
  uncovered: bigint;
  /** Paid, less the cost of what was sold. */
  cost: bigint;
  /** Units came or went, even when as many did both. */
  moved: boolean;
};

/** A coin on its way through the days: its `Change` is the state at the end of the day reached. */
type Walk = Change & {
  readonly coin: CoinId;
  readonly changes: ReadonlyMap<CalendarDate, Change>;
  readonly history: PriceHistory;
  /** The first close not yet reached. */
  next: number;
  /** The day of its first close, from which on it counts. */
  readonly from: CalendarDate | null;
  /** It was held on a day before that. */
  late: boolean;
  /** `units` times a close, both in steps, in steps of the currency: divided by this. */
  readonly under: bigint;
  readonly closeDigits: number;
};

const countsOn = ({ from }: Walk, date: CalendarDate) => from !== null && from <= date;

const nothing = (): Change => ({ units: 0n, known: 0n, uncovered: 0n, cost: 0n, moved: false });

const mostPlaces = (values: Iterable<Parameters<typeof decimalPlaces>[0]>, atLeast: number) => {
  let most = atLeast;
  for (const value of values) most = Math.max(most, decimalPlaces(value));
  return most;
};

/** Each day's change in what is held of a coin and what was paid for it. */
function changesOf({ purchases }: HeldOfCoin, digits: number, unitDigits: number): ReadonlyMap<CalendarDate, Change> {
  const changes = new Map<CalendarDate, Change>();
  const on = (date: CalendarDate) => {
    const change = changes.get(date) ?? nothing();
    changes.set(date, change);
    return change;
  };
  for (const { date, units, paid, gone } of purchases) {
    const known = paid !== null;
    let came = toSteps(units, unitDigits);
    for (const leaving of gone) {
      const left = toSteps(leaving.units, unitDigits);
      const change = on(leaving.date);
      if (leaving.kind === 'uncovered') {
        came -= left;
        if (known) change.uncovered += left;
        continue;
      }
      change.units -= left;
      if (known) change.known -= left;
      if (leaving.cost !== null) change.cost -= toSteps(leaving.cost, digits);
      change.moved = true;
    }
    const change = on(date);
    change.units += came;
    if (paid !== null) {
      change.known += came;
      change.cost += toSteps(paid, digits);
    }
    change.moved ||= came > 0n;
  }
  return changes;
}

function walkOf(held: HeldOfCoin, history: PriceHistory, digits: number): Walk {
  const amounts = held.purchases.flatMap(({ units, gone }) => [units, ...gone.map((leaving) => leaving.units)]);
  const unitDigits = mostPlaces(amounts, 0);
  const closeDigits = mostPlaces(
    history.map(([, close]) => close),
    digits,
  );
  return {
    ...nothing(),
    coin: held.coin,
    changes: changesOf(held, digits, unitDigits),
    history,
    next: 0,
    from: history[0]?.[0] ?? null,
    late: false,
    under: 10n ** BigInt(unitDigits + closeDigits - digits),
    closeDigits,
  };
}

/** Takes the coin to the end of `date`, and gives that day's own close in steps, else null. */
function advance(walk: Walk, date: CalendarDate): bigint | null {
  const change = walk.changes.get(date);
  if (change !== undefined) {
    walk.units += change.units;
    walk.known += change.known;
    walk.uncovered += change.uncovered;
    walk.cost += change.cost;
    walk.moved ||= change.moved;
    // A fee or a sale left nothing to pass the cost on to. Units nobody covered leave only at the end, so while just
    // they are missing, a later purchase may still take the cost over: it stays here and `known` hides it.
    if (walk.known + walk.uncovered === 0n) walk.cost = 0n;
  }
  let close = walk.history[walk.next];
  while (close !== undefined && close[0] < date) {
    walk.next += 1;
    close = walk.history[walk.next];
  }
  if (!countsOn(walk, date)) {
    // Its units come in all at once, with the first close.
    walk.moved = walk.units > 0n;
    walk.late ||= walk.moved;
  }
  return close?.[0] === date ? toSteps(close[1], walk.closeDigits) : null;
}

type Totals = { value: bigint; against: bigint; difference: bigint | null; moved: boolean };

/** The coins that count at the end of `date`, added up; `isPoint` is false when a close is missing for the day. */
function dayOf(walks: readonly Walk[], date: CalendarDate): Totals & { readonly isPoint: boolean } {
  const totals: Totals = { value: 0n, against: 0n, difference: null, moved: false };
  let [held, waiting, missing] = [false, false, false];
  for (const walk of walks) {
    const close = advance(walk, date);
    if (!countsOn(walk, date)) {
      waiting ||= walk.units > 0n;
      continue;
    }
    totals.moved ||= walk.moved;
    const against = walk.known > 0n ? walk.cost : 0n;
    totals.against += against;
    if (walk.units === 0n) continue;
    held = true;
    if (close === null) {
      missing = true;
      continue;
    }
    const value = roundHalfEven(walk.units * close, walk.under);
    totals.value += value;
    if (walk.known === 0n) continue;
    const known = walk.known === walk.units ? value : roundHalfEven(walk.known * close, walk.under);
    totals.difference = (totals.difference ?? 0n) + known - against;
  }
  return { ...totals, isPoint: !missing && (held || !waiting) };
}

/** Whether units came or went between the last point walked to and `today`'s, in the coins that count today. */
function movedToday(walks: readonly Walk[], { coins }: RecordWorth, today: CalendarDate): boolean {
  return walks.some((walk, index) => {
    const { units, value } = defined(coins[index], 'coin');
    if (value === null) return false;
    if (walk.from === null || walk.from >= today) return isPositive(units);
    return walk.moved || [...walk.changes].some(([date, change]) => date >= today && change.moved);
  });
}

/** Each day's worth from the first purchase to `today`, whose point is `recordWorth`'s (docs/DOMAIN.md §3.19). */
export function worthDays(
  record: HeldRecord,
  histories: PriceHistories,
  closes: LastCloses,
  currency: CurrencyCode,
  today: CalendarDate,
): WorthDays {
  const digits = MINOR_UNITS[currency];
  const historyOf = (coin: CoinId) => (histories.currency === currency && histories.coins[coin]) || [];
  const walks = record.coins.map((held) => walkOf(held, historyOf(held.coin), digits));
  const first = minDate(today, ...record.coins.flatMap(({ purchases }) => purchases[0]?.date ?? []));

  const days: WorthDay[] = [];
  const steps: { date: CalendarDate; against: Money }[] = [];
  const step = (date: CalendarDate, against: Money) => {
    if (steps.at(-1)?.against !== against) steps.push({ date, against });
  };
  const end = epochDay(today);
  for (let day = epochDay(first); day < end; day += 1) {
    const date = fromEpochDay(day);
    const { value, against, difference, moved, isPoint } = dayOf(walks, date);
    if (!isPoint && days.length === 0) continue;
    const paid = fromSteps(against, digits);
    step(date, paid);
    if (!isPoint) continue;
    days.push({
      date,
      value: fromSteps(value, digits),
      against: paid,
      difference: difference === null ? null : fromSteps(difference, digits),
      moved,
    });
    for (const walk of walks) if (countsOn(walk, date)) walk.moved = false;
  }

  const now = recordWorth(record, closes, currency);
  if (now.value !== null) {
    const { value, against, difference } = now;
    step(today, against);
    days.push({ date: today, value, against, difference, moved: movedToday(walks, now, today) });
  }
  const later = walks.filter((walk) => walk.late).map(({ coin, from }) => ({ coin, from }));
  return { days, steps, later };
}

export type Since = {
  readonly side: 'more' | 'less' | 'equal';
  /** Null: since the first day. */
  readonly from: CalendarDate | null;
};

const SIDES = { '-1': 'less', 0: 'equal', 1: 'more' } as const;

function sideOf(day: WorthDay | undefined): Since['side'] | null {
  if (day === undefined || day.difference === null) return null;
  return SIDES[compare(day.difference, '0' as Money)];
}

/** How long the record has been worth more, less or the same as what was paid; null when today has no difference. */
export function since(days: readonly WorthDay[]): Since | null {
  const side = sideOf(days.at(-1));
  if (side === null) return null;
  const before = days.findLastIndex((day) => sideOf(day) !== side);
  return { side, from: before === -1 ? null : defined(days[before + 1], 'day').date };
}
