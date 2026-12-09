// The JSON backup (docs/DOMAIN.md §3.13): export, read back and import as "Replace everything" or "Add
// missing entries only", as the prototype. Imported rows are stamped `updatedAt = now` (ADR-0019), or 1 ms
// after the row stored here when the clock is behind it, so that sync keeps them (ADR-0021); what a
// replace removes stays as a tombstone rather than vanishing; with no plan but live entries stored, a replace adds
// the missing entries instead. Add missing takes nothing from a file whose amounts are
// in another currency than this plan's, since an amount is never converted (§2.1).
import { MAX_ENTRIES } from '../constants';
import { type CalendarDate, dateParts, type Instant, stampAfter } from '../dates/calendar';
import { isRecord } from '../json';
import type { CurrencyCode } from '../money/currency';
import type { Percent } from '../money/decimal';
import { liveEntries } from '../plan/statuses';
import { err, ok, type Result } from '../result';
import { BACKUP_FORMAT, BACKUP_SCHEMA_VERSION, type BackupFile, BackupFileSchema } from '../schema/backup';
import type { Coin } from '../schema/coin';
import { ENTRY_SCHEMA_VERSION, type Entry, invalidEntryIds, writtenEntryVersion } from '../schema/entry';
import type { CoinId, CountryCode, EntityId } from '../schema/ids';
import { PLAN_SCHEMA_VERSION, type Plan, type Split } from '../schema/plan';
import { planV3, upgradePlan, writtenPlan } from '../schema/upgrade';
import type { TaxYearSpan } from './tax-year';

/** A file of the build before the acknowledgement, and of this one while nothing is recorded: its plan is v2. */
const PLAN_V2_SCHEMA_VERSION = 2;
/** A file whose entries hold no `held` entry: the previous build's, and this one's while none is recorded. */
const ENTRIES_V2_SCHEMA_VERSION = 3;
/** A file whose entries hold a `held` entry but no move: the previous build's, and this one's while no move is recorded. */
const ENTRIES_V3_SCHEMA_VERSION = 4;
/** A file with a move, its plan at v3: the previous build's, and this one's while no language but English is recorded. */
const MOVES_SCHEMA_VERSION = 5;
const EXTENSION = { backup: 'json', log: 'csv' } as const;

/** `<slug>-backup-YYYY-MM-DD.json`, `<slug>-log-YYYY-MM-DD.csv`; the shell passes the product's slug. */
export function exportFileName(slug: string, kind: keyof typeof EXTENSION, today: CalendarDate): string {
  return `${slug}-${kind}-${today}.${EXTENSION[kind]}`;
}

/** `<slug>-tax-year-2026-PT-YYYY-MM-DD.csv`; a year across two calendar years is `2026-27`. */
export function taxYearFileName(slug: string, span: TaxYearSpan, code: CountryCode, today: CalendarDate): string {
  const start = dateParts(span.from).year;
  const label = start === span.endingIn ? `${start}` : `${start}-${String(span.endingIn % 100).padStart(2, '0')}`;
  return `${slug}-tax-year-${label}-${code}-${today}.csv`;
}

/** Soft-deleted entries are never exported. The file as read back; `writtenBackup` gives the file as written. */
export function exportBackup(plan: Plan, entries: readonly Entry[], exportedAt: Instant): BackupFile {
  return {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt,
    plan,
    entries: liveEntries(entries),
  };
}

/**
 * The file as written, at the lowest version that holds it: 6 once the plan is acknowledged in another language than
 * English, else with the v3 plan 5 once an entry is a move, 4 once one is `held` (`writtenEntryVersion`), 3 once an
 * acknowledgement is recorded, else 2 with the v2 plan, so earlier builds import every file they can read.
 */
export function writtenBackup(file: BackupFile) {
  const plan = writtenPlan(file.plan);
  if (plan.schemaVersion === PLAN_SCHEMA_VERSION) return file;
  const versions = file.entries.map(writtenEntryVersion);
  if (versions.includes(ENTRY_SCHEMA_VERSION)) {
    return { ...file, schemaVersion: MOVES_SCHEMA_VERSION, plan: planV3(file.plan) };
  }
  if (versions.includes(3)) return { ...file, schemaVersion: ENTRIES_V3_SCHEMA_VERSION, plan: planV3(file.plan) };
  return plan.schemaVersion === 3
    ? { ...file, schemaVersion: ENTRIES_V2_SCHEMA_VERSION, plan: plan.payload }
    : { ...file, schemaVersion: PLAN_V2_SCHEMA_VERSION, plan: plan.payload };
}

export type BackupError =
  | { readonly code: 'not-recognised' }
  | { readonly code: 'newer-version'; readonly schemaVersion: number }
  | { readonly code: 'invalid-backup'; readonly issues: readonly string[] };

/** A parsed JSON file as a backup: anything without the format marker is not recognised. */
export function readBackup(json: unknown): Result<BackupFile, BackupError> {
  if (!isRecord(json) || json.format !== BACKUP_FORMAT) return err({ code: 'not-recognised' });
  const { schemaVersion } = json;
  if (typeof schemaVersion === 'number' && schemaVersion > BACKUP_SCHEMA_VERSION) {
    return err({ code: 'newer-version', schemaVersion });
  }
  // Versions 2 to 5 hold the same shape as 6 but for the plan's version (v2 in 2, v3 in 3 to 5), the `held` kind
  // (2 and 3) and the move (2 to 4); `upgradePlan` reads the plan.
  const earlier =
    typeof schemaVersion === 'number' &&
    schemaVersion >= PLAN_V2_SCHEMA_VERSION &&
    schemaVersion < BACKUP_SCHEMA_VERSION;
  const file = earlier ? { ...json, schemaVersion: BACKUP_SCHEMA_VERSION, plan: upgradePlan(json.plan) } : json;
  const parsed = BackupFileSchema.safeParse(file);
  if (parsed.success) return ok(parsed.data);
  const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  return err({ code: 'invalid-backup', issues });
}

export type ImportMode = 'replace' | 'add-missing';

/**
 * Why an import applied nothing: add-missing from a file whose amounts are in `file`, this plan's in `plan` (never
 * converted); `entries` live entries after it, over the `max` a plan holds, `file` of them the file's live ones; or
 * entries to store that `EntrySchema` refuses, by id, which a later load would set aside.
 */
export type ImportRefusal =
  | { readonly code: 'currency-mismatch'; readonly file: CurrencyCode; readonly plan: CurrencyCode }
  | { readonly code: 'too-many-entries'; readonly entries: number; readonly file: number; readonly max: number }
  | { readonly code: 'too-many-coins'; readonly coins: number; readonly max: number }
  | { readonly code: 'invalid-entries'; readonly ids: readonly EntityId[] };

/** The coin list's coin under each ticker, by its CoinGecko id: out of the plan, a ticker reads as this coin. */
export type CoinList = readonly Pick<Coin, 'id' | 'geckoId'>[];

/** Live entries of the file for a coin this plan holds under another CoinGecko id than the file's: not added. */
export type OtherCoin = { readonly coin: CoinId; readonly count: number };

/** The coins a plan holds (`PlanSchema`); a join past it refuses the import rather than joining in part. */
export const MAX_PLAN_COINS = 20;

export type ImportResult = {
  readonly plan: Plan;
  /** Every entry to store, replacing the store's list. */
  readonly entries: readonly Entry[];
  readonly added: number;
  /** Live entries of the file that are live here already (add-missing). */
  readonly skipped: number;
  /** Entries of the file deleted on this device (add-missing): the deletion wins, so they stay deleted. */
  readonly deleted: number;
  /**
   * Monthly buys of the file for a month that one of this device's own monthly buys (one the file does not hold live)
   * records, or that this plan skips (add-missing): not added.
   */
  readonly taken: number;
  /** Coins of the file this plan lacked whose ticker the coin list holds under another id, or not at all, joined at 0 %. */
  readonly joined: readonly Coin[];
  /** The file's live entries for a coin known here under another id, by coin (add-missing). */
  readonly other: readonly OtherCoin[];
  /**
   * Set when the import applied nothing: then the entries are this device's, every count is 0 and nothing is to be
   * written; the plan is this device's, or the file's when there is none.
   */
  readonly refused: ImportRefusal | null;
};

/** Nothing applied: this device's plan and entries as they are. */
function refuse(current: Parameters<typeof applyImport>[0], filePlan: Plan, refused: ImportRefusal): ImportResult {
  return {
    plan: current.plan ?? filePlan,
    entries: current.entries,
    added: 0,
    skipped: 0,
    deleted: 0,
    taken: 0,
    joined: [],
    other: [],
    refused,
  };
}

/**
 * Add missing over a plan (docs/DOMAIN.md §3.13): a ticker reads as the plan's coin under it, else as the list's.
 * A coin the file's plan holds and this one lacks joins at 0 % when the list does not hold its ticker under its id
 * (with a list only) and every live entry here under it is one of the file's live ones; a live entry of this
 * device's own reads as the list's coin, so then this device knows the ticker by the list's id. A coin both sides
 * know under different ids is the file's other coin, and its entries stay out.
 */
function identities(
  here: Plan,
  hereLive: readonly Entry[],
  filePlan: Plan,
  fileLive: readonly Entry[],
  list: CoinList | undefined,
) {
  const listed = (coin: CoinId) => list?.find((own) => own.id === coin)?.geckoId;
  const theirIds = new Set(fileLive.map((entry) => entry.id));
  const own = new Set(hereLive.filter((entry) => !theirIds.has(entry.id)).map((entry) => entry.coin));
  const joined: Coin[] = [];
  const other: OtherCoin[] = [];
  for (const coin of new Set(fileLive.map((entry) => entry.coin))) {
    const theirs = filePlan.coins.find((one) => one.id === coin);
    const ours = here.coins.find((one) => one.id === coin);
    const fileId = theirs?.geckoId ?? listed(coin);
    const hereId = ours?.geckoId ?? (own.has(coin) ? listed(coin) : undefined);
    const unread = ours === undefined && !own.has(coin);
    if (unread && theirs !== undefined && list !== undefined && listed(coin) !== theirs.geckoId) {
      joined.push(theirs);
    } else if (hereId !== undefined && fileId !== undefined && fileId !== hereId) {
      other.push({ coin, count: fileLive.filter((entry) => entry.coin === coin).length });
    }
  }
  return { joined, other };
}

/** This plan with the joined coins appended at 0 %, stamped after the plan as stored; itself when none joined. */
function joinedTo(plan: Plan, joined: readonly Coin[], updatedAt: Instant): Plan {
  if (joined.length === 0) return plan;
  const zero: Split = Object.fromEntries(joined.map((coin) => [coin.id, '0' as Percent]));
  return { ...plan, coins: [...plan.coins, ...joined], split: { ...plan.split, ...zero }, updatedAt };
}
/** Every entry to store reads as an entry, or the import is refused rather than set aside on the next load. */
function checked(current: Parameters<typeof applyImport>[0], filePlan: Plan, result: ImportResult): ImportResult {
  const ids = invalidEntryIds(result.entries);
  return ids.length === 0 ? result : refuse(current, filePlan, { code: 'invalid-entries', ids });
}

/** More live entries than a plan holds would leave an export that `readBackup` refuses: the person's only restore file. */
const overCap = (entries: number, file: number): ImportRefusal | null =>
  entries > MAX_ENTRIES ? { code: 'too-many-entries', entries, file, max: MAX_ENTRIES } : null;

export function applyImport(
  current: { readonly plan: Plan | null; readonly entries: readonly Entry[] },
  file: BackupFile,
  mode: ImportMode,
  now: Instant,
  list?: CoinList,
): ImportResult {
  // A row written over one stored here is stamped after it (and after its deletedAt), even when this clock is behind.
  const stored = new Map(current.entries.map((entry) => [entry.id, entry]));
  const after = (id: Entry['id']): Instant => {
    const row = stored.get(id);
    return row === undefined ? now : stampAfter(now, row.updatedAt, ...(row.deletedAt === null ? [] : [row.deletedAt]));
  };
  const stamp = (entry: Entry): Entry => ({ ...entry, updatedAt: after(entry.id) });
  const filePlan = { ...file.plan, updatedAt: current.plan === null ? now : stampAfter(now, current.plan.updatedAt) };
  // With no plan shown while live entries are stored (its row set aside, ADR-0019), a replace would tombstone every
  // entry the file lacks, and a later add could not bring one back: it adds the missing ones instead.
  if (mode === 'replace' && (current.plan !== null || liveEntries(current.entries).length === 0)) {
    const live = liveEntries(file.entries).length;
    const tooMany = overCap(live, live);
    if (tooMany !== null) return refuse(current, filePlan, tooMany);
    const incoming = new Set(file.entries.map((entry) => entry.id));
    const removed = current.entries
      .filter((entry) => !incoming.has(entry.id))
      // A tombstone kept is written again too, so that an undo of its delete in another tab refuses; a row
      // tombstoned here is deleted `now`, so a delete another tab wrote over it on a snapshot this one has not
      // read yet is not taken for that delete either.
      .map((entry) => ({ ...entry, deletedAt: entry.deletedAt ?? now, updatedAt: after(entry.id) }));
    return checked(current, filePlan, {
      plan: filePlan,
      entries: [...file.entries.map(stamp), ...removed],
      added: incoming.size,
      skipped: 0,
      deleted: 0,
      taken: 0,
      joined: [],
      other: [],
      refused: null,
    });
  }
  if (current.plan !== null && current.plan.payCurrency !== file.plan.payCurrency) {
    const refused = { code: 'currency-mismatch', file: file.plan.payCurrency, plan: current.plan.payCurrency } as const;
    return refuse(current, filePlan, refused);
  }
  // A row brought back here would carry `updatedAt = now` and win over the tombstone in sync. It only
  // adds: the file's own tombstones are ignored, as storing one stamped now would delete it elsewhere.
  const { joined, other } =
    current.plan === null
      ? { joined: [], other: [] }
      : identities(current.plan, liveEntries(current.entries), file.plan, liveEntries(file.entries), list);
  const coins = (current.plan?.coins.length ?? 0) + joined.length;
  if (coins > MAX_PLAN_COINS) return refuse(current, filePlan, { code: 'too-many-coins', coins, max: MAX_PLAN_COINS });
  const out = new Set(other.map(({ coin }) => coin));
  const fileLive = liveEntries(file.entries).filter((entry) => !out.has(entry.coin));
  const present = new Set(current.entries.map((entry) => entry.id));
  const tombstoned = new Set(current.entries.filter((entry) => entry.deletedAt !== null).map((entry) => entry.id));
  const missing = fileLive.filter((entry) => !present.has(entry.id));
  const deleted = fileLive.filter((entry) => tombstoned.has(entry.id)).length;
  // A month that one of this device's own monthly buys (one the file does not hold live) records, or that this plan
  // skips, stays as it is: the file's monthly buys for it would record it twice, or both record and skip it. A monthly
  // buy the file holds live is the file's own record, at whichever month either side has it (no stored row says which
  // side moved it), so it takes no month (DOMAIN §3.13).
  const monthly = liveEntries(current.entries).filter((entry) => entry.kind === 'dca');
  const skipped = (current.plan?.skips ?? []).map((skip) => skip.slot);
  const months = new Set<string | null>([...monthly.map((entry) => entry.slot), ...skipped]);
  const theirs = new Set(liveEntries(file.entries).map((entry) => entry.id));
  const own = new Set([...monthly.filter((entry) => !theirs.has(entry.id)).map((entry) => entry.slot), ...skipped]);
  // A starting amount belongs to its own plan: another plan's, added here, is an extra buy, so this plan's own starting
  // amount stays due and the plan's totals do not count it (DOMAIN §3.13).
  const foreign = current.plan !== null && current.plan.id !== file.plan.id;
  const added = missing
    .filter((entry) => entry.kind !== 'dca' || !own.has(entry.slot))
    .map((entry): Entry => (foreign && entry.kind === 'lump' ? { ...entry, kind: 'extra' } : entry));
  const tooMany = overCap(liveEntries(current.entries).length + added.length, liveEntries(file.entries).length);
  if (tooMany !== null) return refuse(current, filePlan, tooMany);
  // With no plan here, the file's skips date from its export: a month an entry kept here records stays recorded.
  const skips = filePlan.skips.filter((skip) => !months.has(skip.slot));
  return checked(current, filePlan, {
    plan: current.plan === null ? { ...filePlan, skips } : joinedTo(current.plan, joined, filePlan.updatedAt),
    entries: [...current.entries, ...added.map(stamp)],
    added: added.length,
    skipped: fileLive.length - missing.length - deleted,
    deleted,
    taken: missing.length - added.length,
    joined,
    other,
    refused: null,
  });
}
