import {
  assertNever,
  type CalendarDate,
  type CoinId,
  compareDates,
  decimal,
  type ExchangeFileError,
  type ExchangeId,
  epochDay,
  err,
  importId,
  isPositive,
  type LeftOutRow,
  type Money,
  type Movement,
  ok,
  plus,
  type Result,
  readExchangeFile,
} from '@proofofcalm/core';
import { epochMs, todayIn } from '../../../lib/adapters/clock';
import type { ZipError } from '../../../lib/adapters/zip';
import { dateBounds } from './coins';
import { PAGE_MAX_PURCHASES } from './limits';
import { type PageRecord, type Purchase, PurchaseSchema } from './record';

// The record page's file read (docs/DOMAIN.md §3.11, the record page's file read), exported as
// `@proofofcalm/app/features/record/site/file`: the one module the island loads on "Read a file", so the exchange
// readers and the ZIP reader stay out of the page's first script. Nothing here leaves the device, and no text of the
// file reaches a result but through the core's readers, which hold none of a cell's free text.
export { readFileText, type ZipError } from '../../../lib/adapters/zip';

const DAY_MS = 86_400_000;

/** Why a row of the file is not a purchase on the page, in the order the page lists them. */
export type LeftOutGroup =
  | 'received'
  | 'sent'
  | 'sales'
  | 'cash'
  | 'within'
  | 'conversion'
  | 'cancelled'
  | 'unmatched'
  | 'unreadable'
  | 'other'
  | 'currency'
  | 'notListed';
export const LEFT_OUT_GROUPS: readonly LeftOutGroup[] = [
  'received',
  'sent',
  'sales',
  'cash',
  'within',
  'conversion',
  'cancelled',
  'unmatched',
  'unreadable',
  'other',
  'currency',
  'notListed',
];

/** A group's file lines, the header being line 1: ascending, each once. */
export type LeftOutItem = { readonly group: LeftOutGroup; readonly lines: readonly number[] };

export type PageFileError =
  | { readonly code: 'zip-unsupported' | 'not-recognised' | 'kraken-trades' | 'columns' | 'no-rows' }
  | { readonly code: 'too-many'; readonly count: number; readonly max: number };

/** Each refusal the page's island can show, by its template's code: the readers', the ZIP's, its own size check's and a
 * failed read's (a chunk that did not load, a storage quota). */
export type FileProblem = PageFileError['code'] | ZipError['code'] | 'too-large' | 'failed';

export type PageFileRead = {
  readonly exchange: ExchangeId;
  /** The record given with the added purchases after its own. */
  readonly record: PageRecord;
  readonly added: number;
  /** The file's purchases the record already holds, by id. */
  readonly already: number;
  readonly leftOut: readonly LeftOutItem[];
  /** The distinct file lines across the groups. */
  readonly leftOutRows: number;
  /** Trade Republic's buys of other assets (a fund, a share); 0 for Kraken. */
  readonly otherBuys: number;
  /** The added purchases' coins, each once, so the page loads their closes. */
  readonly coins: readonly CoinId[];
};

export type PageFileContext = {
  /** The tickers the page lists. */
  readonly listed: ReadonlySet<string>;
  readonly record: PageRecord;
  /** The device's zone, which dates each purchase. */
  readonly timeZone: string;
  readonly today: CalendarDate;
};

function pageError(error: ExchangeFileError): PageFileError {
  switch (error.code) {
    case 'zip': // a ZIP inside the ZIP, or one pasted as text
      return { code: 'zip-unsupported' };
    case 'not-recognised':
    case 'kraken-trades':
    case 'no-rows':
      return { code: error.code };
    case 'missing-columns':
    case 'unknown-columns': // no column name is passed on
      return { code: 'columns' };
    default:
      return assertNever(error);
  }
}

function groupOf(reason: LeftOutRow['reason']): LeftOutGroup {
  switch (reason) {
    case 'reward':
    case 'coin-deposit':
      return 'received';
    case 'coin-withdrawal':
      return 'sent';
    case 'cash':
    case 'benefit':
      return 'cash';
    case 'unpaired':
    case 'unpaired-sale':
      return 'unmatched';
    case 'within':
    case 'conversion':
    case 'cancelled':
    case 'unreadable':
    case 'other':
      return reason;
    default:
      return assertNever(reason);
  }
}

/** A movement's purchase on the page, or the group it is left out in. */
function purchaseOf(movement: Movement, exchange: ExchangeId, context: PageFileContext): Purchase | LeftOutGroup {
  switch (movement.role) {
    case 'sale':
      return 'sales';
    case 'receipt':
      return 'received';
    case 'purchase':
      break;
    default:
      return assertNever(movement.role);
  }
  if (movement.currency !== 'EUR' || movement.amount === null) return 'currency';
  if (!context.listed.has(movement.coin)) return 'notListed';
  // The app's entry takes an amount, paid less the fee, above 0 (`EntrySchema`), so the record file could not hold it;
  // a Kraken euro leg of 0, or below the coin fee's share, gives one. The readers already cut units to 10 decimals.
  if (!isPositive(movement.amount)) return 'unreadable';
  const { min, max } = dateBounds(context.today);
  // Every zone is less than a day from UTC, so an instant this far outside the bounds is outside them in any zone;
  // checked first, because the readers accept years Intl names no calendar date for (0999, or 10000 east of UTC).
  const at = epochMs(movement.at);
  if (at < (epochDay(min) - 1) * DAY_MS || at >= (epochDay(max) + 2) * DAY_MS) return 'unreadable';
  const date = todayIn(at, context.timeZone);
  if (compareDates(date, min) < 0 || compareDates(date, max) > 0) return 'unreadable';
  const parsed = PurchaseSchema.safeParse({
    // The app's exchange import stores the same buy under the same id (docs/DOMAIN.md §3.11, the file read).
    id: importId(movement.key),
    coin: movement.coin,
    paid: plus(movement.amount, movement.fee ?? decimal<Money>('0')),
    date,
    units: movement.units,
    estimated: false,
    krakenOnly: false,
    fromUsd: false,
    from: exchange,
    ...(movement.fee !== null && isPositive(movement.fee) ? { fee: movement.fee } : {}),
  });
  return parsed.success ? parsed.data : 'unreadable';
}

/**
 * Reads an exchange's export into the page's record: its euro purchases of listed coins dated up to today, each paid
 * with its fee and the fee kept apart, and every other row in its group. A purchase whose id the record holds is
 * `already` there; a file that would take the record past `PAGE_MAX_PURCHASES` is refused whole. The record given is
 * never changed.
 */
export function readPageFile(text: string, context: PageFileContext): Result<PageFileRead, PageFileError> {
  const read = readExchangeFile(text);
  if (!read.ok) return err(pageError(read.error));
  const file = read.value;
  const ids = new Set(context.record.purchases.map((each) => each.id));
  const lines = new Map<LeftOutGroup, number[]>();
  const leave = (group: LeftOutGroup, rows: readonly number[]) =>
    lines.set(group, [...(lines.get(group) ?? []), ...rows]);
  const added: Purchase[] = [];
  let already = 0;
  for (const movement of file.movements) {
    const purchase = purchaseOf(movement, file.exchange, context);
    if (typeof purchase === 'string') leave(purchase, movement.lines);
    else if (ids.has(purchase.id)) already += 1;
    else {
      ids.add(purchase.id);
      added.push(purchase);
    }
  }
  for (const row of file.leftOut) leave(groupOf(row.reason), row.lines);
  const count = context.record.purchases.length + added.length;
  if (count > PAGE_MAX_PURCHASES) return err({ code: 'too-many', count, max: PAGE_MAX_PURCHASES });
  const leftOut = LEFT_OUT_GROUPS.flatMap((group) => {
    const rows = lines.get(group);
    return rows === undefined ? [] : [{ group, lines: [...new Set(rows)].toSorted((a, b) => a - b) }];
  });
  return ok({
    exchange: file.exchange,
    record: { ...context.record, purchases: [...context.record.purchases, ...added] },
    added: added.length,
    already,
    leftOut,
    leftOutRows: new Set(leftOut.flatMap((item) => item.lines)).size,
    otherBuys: file.otherBuys ?? 0,
    coins: [...new Set(added.map((each) => each.coin))],
  });
}
