// The record page's record file (docs/DOMAIN.md §3.13): the purchases typed or read on the page, written as today's
// backup so the app restores them. The plan is an ended EUR plan whose starting amount is the first day's purchases
// and whose buying ended on the last purchase's day.
import { type CalendarDate, compareDates, dateParts, type Instant, maxDate, minDate } from '../dates/calendar';
import { importId } from '../import/exchange/import-id';
import { MINOR_UNITS } from '../money/currency';
import { type Money, minus, type Percent, round, sum, type Units } from '../money/decimal';
import { splitLargestRemainder } from '../money/split';
import { err, ok, type Result } from '../result';
import type { Coin } from '../schema/coin';
import { type Entry, EntrySchema } from '../schema/entry';
import type { EntityId } from '../schema/ids';
import type { Plan } from '../schema/plan';
import { exportBackup, MAX_PLAN_COINS, writtenBackup } from './backup';

/**
 * One purchase on the page: `paid` holds the fee, which a file's purchase also names apart; `units` is null on a day
 * without a reference close; `venue` names the exchange a file's purchase came from, null for one typed.
 */
export type PagePurchase = Pick<Entry, 'id' | 'coin' | 'date' | 'fee' | 'venue'> & {
  readonly paid: Money;
  readonly units: Units | null;
  readonly estimated: boolean;
};

/** The country the page dates for, with the version of its rules the page showed. */
export type PageCountry = {
  readonly code: Plan['country'];
  readonly ruleVersion: Plan['countryRuleVersion'];
  readonly holdingRule: Plan['holdingRule'];
};

export type PageBackupError = { readonly code: 'no-purchases' | 'unknown-coin' };

/** The written file and the purchases left out of it: those without units, and any no entry can hold. */
export type PageBackup = { readonly file: ReturnType<typeof writtenBackup>; readonly leftOut: number };

const CURRENCY = 'EUR';
const PERCENT_DECIMALS = 4;
const LAST_BUY_DAY = 28;

/** The purchase as an `extra` entry, or null when it has no units or no entry can hold it. */
function asEntry(purchase: PagePurchase, now: Instant): Entry | null {
  if (purchase.units === null) return null;
  const entry: Entry = {
    id: purchase.id,
    kind: 'extra',
    date: purchase.date,
    coin: purchase.coin,
    amount: purchase.fee === null ? purchase.paid : minus(purchase.paid, purchase.fee),
    units: purchase.units,
    fee: purchase.fee,
    note: '',
    slot: null,
    venue: purchase.venue,
    source: purchase.estimated ? 'one-tap' : purchase.venue === null ? 'manual' : 'import-csv',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  return EntrySchema.safeParse(entry).success ? entry : null;
}

/** The entries the file holds: each purchase an entry can hold, the first under an id. */
function heldEntries(purchases: readonly PagePurchase[], now: Instant): Entry[] {
  const ids = new Set<EntityId>();
  return purchases.flatMap((purchase) => {
    const entry = asEntry(purchase, now);
    if (entry === null || ids.has(entry.id)) return [];
    ids.add(entry.id);
    return [entry];
  });
}

function endedPlan(entries: readonly Entry[], coins: readonly Coin[], country: PageCountry, now: Instant): Plan {
  const dates = entries.map((entry) => entry.date) as [CalendarDate, ...CalendarDate[]];
  const firstBuy = minDate(...dates);
  // Buying ended on the latest purchase the file holds; lastBuy equals it, so Today lists no month after it as due.
  const endedBuyingOn = maxDate(...dates);
  const byDate = [...entries].sort((a, b) => compareDates(a.date, b.date));
  const ids = [...new Set(byDate.map((entry) => entry.coin))].slice(0, MAX_PLAN_COINS);
  const planCoins = ids.map((id) => coins.find((each) => each.id === id) as Coin);
  const shares = splitLargestRemainder(
    '100' as Money,
    ids.map(() => '1' as Money),
    PERCENT_DECIMALS,
  );
  const lumps = entries.filter((entry) => entry.date === firstBuy).map((entry) => entry.amount as Money);
  return {
    id: importId(`poc-page-1|plan|${now}`),
    schemaVersion: 4,
    country: country.code,
    countryRuleVersion: country.ruleVersion,
    payCurrency: CURRENCY,
    displayCurrency: CURRENCY,
    coins: planCoins,
    split: Object.fromEntries(ids.map((id, index) => [id, shares[index] as string as Percent])),
    monthlyAmount: '0' as Money,
    startingAmount: round(sum(lumps), MINOR_UNITS[CURRENCY], 'up'),
    firstBuy,
    buyDay: Math.min(dateParts(firstBuy).day, LAST_BUY_DAY),
    lastBuy: endedBuyingOn,
    holdingRule: country.holdingRule,
    sellWindow: null,
    references: {},
    expectations: {},
    pauses: [],
    skips: [],
    endedBuyingOn,
    sellChecks: { part1: false, part2: false, part3: false },
    why: '',
    templateId: null,
    riskAcknowledgedAt: null,
    riskWordingVersion: 0,
    riskLanguage: null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * The page's purchases as a backup the app restores (docs/DOMAIN.md §3.13): each one with units is an entry, its amount
 * `paid` less the fee, `one-tap` when estimated, `import-csv` with its venue when read from a file, else `manual`. The
 * first day's purchases are `lump`, the starting amount their sum, and the rest `extra`; the plan holds the first 20
 * coins bought, split equally, and the others live in entries only.
 */
export function pageBackup(input: {
  readonly purchases: readonly PagePurchase[];
  readonly country: PageCountry;
  readonly coins: readonly Coin[];
  readonly now: Instant;
}): Result<PageBackup, PageBackupError> {
  const { purchases, country, coins, now } = input;
  const extras = heldEntries(purchases, now);
  if (extras.length === 0) return err({ code: 'no-purchases' });
  if (extras.some((entry) => !coins.some((each) => each.id === entry.coin))) return err({ code: 'unknown-coin' });
  const plan = endedPlan(extras, coins, country, now);
  const entries = extras.map((entry): Entry => (entry.date === plan.firstBuy ? { ...entry, kind: 'lump' } : entry));
  const file = writtenBackup(exportBackup(plan, entries, now));
  return ok({ file, leftOut: purchases.length - entries.length });
}
