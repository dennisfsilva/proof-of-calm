import { describe, expect, it } from 'vitest';
import {
  aMove,
  anEntry,
  aPlan,
  asV2Plan,
  asV3Plan,
  BTC,
  date,
  ETH,
  id,
  instant,
  MainPlanV3Schema,
  money,
  month,
  PreviousBuildPlanSchema,
  previousBuildBackupGate,
  split,
  units,
} from '../../test/builders';
import twoCoins from '../../test/golden/two-coins.json';
import {
  ENTRY_NOTE_MAX_LENGTH,
  IMPORT_MAX_BYTES,
  MAX_ENTRIES,
  MAX_SLOTS,
  NOTE_MAX_LENGTH,
  VENUE_MAX_LENGTH,
} from '../constants';
import { importPrototype, type PrototypeImportInput } from '../import/prototype';
import type { Price } from '../money/decimal';
import { actionsNow, liveEntries } from '../plan/statuses';
import { planTotals } from '../plan/totals';
import { portfolio } from '../portfolio/portfolio';
import { BACKUP_FORMAT, type BackupFile } from '../schema/backup';
import type { Coin } from '../schema/coin';
import type { Entry } from '../schema/entry';
import type { CoinId, EntityId } from '../schema/ids';
import { type Plan, PlanSchema } from '../schema/plan';
import type { PriceSnapshot } from '../schema/prices';
import { applyImport, exportBackup, exportFileName, type ImportResult, readBackup, writtenBackup } from './backup';

const plan = aPlan();
const kept = anEntry();
const deleted = anEntry({ deletedAt: instant('2026-02-01T10:00:00Z') });
const exportedAt = instant('2026-10-16T10:00:00+01:00');
const now = instant('2026-10-17T08:00:00Z');
const at = instant('2026-10-22T09:00:00+01:00');
const roundTrip = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

describe('exportBackup (docs/DOMAIN.md §3.13)', () => {
  it('writes the plan and the entries that are not deleted, in the Proof of Calm format', () => {
    expect(exportBackup(plan, [kept, deleted], exportedAt)).toEqual({
      format: BACKUP_FORMAT,
      schemaVersion: 6,
      exportedAt,
      plan,
      entries: [kept],
    });
  });

  it('writes a plan acknowledged in another language than English as a version 6 file, which main answers newer-version', () => {
    const portuguese = aPlan({ riskAcknowledgedAt: at, riskWordingVersion: 1, riskLanguage: 'pt-PT' });
    for (const entries of [[kept], [kept, aMove()]]) {
      const exported = exportBackup(portuguese, entries, exportedAt);
      expect(writtenBackup(exported)).toStrictEqual(exported);
      expect(readBackup(roundTrip(writtenBackup(exported)))).toStrictEqual({ ok: true, value: exported });
      // Main (73d5deec) reads backups up to version 5 and answers newer-version above it.
      expect(writtenBackup(exported).schemaVersion).toBeGreaterThan(5);
    }
  });

  it('writes a plan with nothing recorded as a version 2 file with the v2 plan, which reads back exactly', () => {
    const exported = exportBackup(plan, [kept, deleted], exportedAt);
    const written = writtenBackup(exported);
    expect(written).toStrictEqual({ ...exported, schemaVersion: 2, plan: asV2Plan(plan) });
    expect(PreviousBuildPlanSchema.parse(written.plan)).toStrictEqual(written.plan);
    expect(readBackup(roundTrip(written))).toStrictEqual({ ok: true, value: exported });
  });

  it("writes a plan acknowledged in English as a version 3 file with main's v3 plan, which reads back exactly", () => {
    const acknowledged = aPlan({ riskAcknowledgedAt: at, riskWordingVersion: 1 });
    const exported = exportBackup(acknowledged, [kept], exportedAt);
    const written = writtenBackup(exported);
    expect(written).toStrictEqual({ ...exported, schemaVersion: 3, plan: asV3Plan(acknowledged) });
    expect(MainPlanV3Schema.parse(written.plan)).toStrictEqual(written.plan);
    expect(readBackup(roundTrip(written))).toStrictEqual({ ok: true, value: exported });
  });

  it('writes version 4 only with a held entry, whatever the plan records, and reads it back exactly', () => {
    const held = anEntry({ kind: 'held', slot: null, amount: null, units: units('0.5') });
    const acknowledged = aPlan({ riskAcknowledgedAt: at, riskWordingVersion: 1 });
    for (const withPlan of [plan, acknowledged]) {
      const exported = exportBackup(withPlan, [kept, held], exportedAt);
      expect(writtenBackup(exported)).toStrictEqual({ ...exported, schemaVersion: 4, plan: asV3Plan(withPlan) });
      expect(readBackup(roundTrip(writtenBackup(exported)))).toStrictEqual({ ok: true, value: exported });
    }
    // A deleted held entry is never exported, so it raises nothing.
    const gone = { ...held, deletedAt: instant('2026-02-01T10:00:00Z') };
    expect(writtenBackup(exportBackup(plan, [kept, gone], exportedAt)).schemaVersion).toBe(2);
  });

  it('writes v5 only with a move', () => {
    const move = aMove();
    const held = anEntry({ kind: 'held', slot: null, amount: null, units: units('0.5') });
    for (const entries of [
      [kept, move],
      [kept, held, move],
    ]) {
      const exported = exportBackup(plan, entries, exportedAt);
      expect(writtenBackup(exported)).toStrictEqual({ ...exported, schemaVersion: 5, plan: asV3Plan(plan) });
      expect(readBackup(roundTrip(writtenBackup(exported)))).toStrictEqual({ ok: true, value: exported });
    }
    // A deleted move is never exported, so it raises nothing; no other kind carries `to` or `received`.
    const gone = { ...move, deletedAt: instant('2026-02-01T10:00:00Z') };
    expect(writtenBackup(exportBackup(plan, [kept, held, gone], exportedAt)).schemaVersion).toBe(4);
    expect(writtenBackup(exportBackup(plan, [kept, gone], exportedAt)).schemaVersion).toBe(2);
    for (const entry of writtenBackup(exportBackup(plan, [kept, held], exportedAt)).entries) {
      expect(Object.keys(entry)).not.toContain('to');
      expect(Object.keys(entry)).not.toContain('received');
    }
  });

  it('the previous build answers newer-version to a v5 file', () => {
    const held = anEntry({ kind: 'held', slot: null, amount: null, units: units('0.5') });
    const withMove = writtenBackup(exportBackup(plan, [kept, aMove()], exportedAt));
    expect(previousBuildBackupGate(withMove)).toEqual({ code: 'newer-version', schemaVersion: 5 });
    // Every file without a move stays at a version that build reads.
    for (const entries of [[kept], [kept, held]]) {
      expect(previousBuildBackupGate(writtenBackup(exportBackup(plan, entries, exportedAt)))).toBeNull();
    }
  });

  it('names the files by kind and day', () => {
    expect(exportFileName('proof-of-calm', 'backup', date('2026-10-16'))).toBe('proof-of-calm-backup-2026-10-16.json');
    expect(exportFileName('proof-of-calm', 'log', date('2026-10-16'))).toBe('proof-of-calm-log-2026-10-16.csv');
  });
});

describe('readBackup (docs/DOMAIN.md §3.13)', () => {
  const file = exportBackup(plan, [kept], exportedAt);

  it('reads its own export back', () => {
    expect(readBackup(roundTrip(file))).toEqual({ ok: true, value: file });
  });

  it('reads a v3 backup of an acknowledged plan, as main wrote it, as acknowledged in en', () => {
    const acknowledged = aPlan({ riskAcknowledgedAt: at, riskWordingVersion: 2 });
    const exported = exportBackup(acknowledged, [kept], exportedAt);
    const mainWrote = { ...exported, schemaVersion: 3, plan: asV3Plan(acknowledged) };
    expect(readBackup(roundTrip(mainWrote))).toStrictEqual({ ok: true, value: exported });
    expect(exported.plan.riskLanguage).toBe('en');
  });

  it('imports a v2 file of the previous build as v3, with no acknowledgement', () => {
    const previous = { ...file, schemaVersion: 2, plan: asV2Plan(plan) };
    expect(readBackup(roundTrip(previous))).toEqual({ ok: true, value: file });
    expect(file.plan).toMatchObject({ riskAcknowledgedAt: null, riskWordingVersion: 0 });
    // A v2 file holding a v2 plan that does not read is still reported by place and code.
    const damaged = { ...previous, plan: { ...asV2Plan(plan), split: split({ BTC: '70', ETH: '20' }) } };
    expect(readBackup(roundTrip(damaged))).toEqual({
      ok: false,
      error: { code: 'invalid-backup', issues: ['plan.split: split-sum'] },
    });
  });

  it('does not recognise anything else', () => {
    for (const other of [null, 'text', 42, [], { version: 4, purchases: [] }, { format: 'other-app' }]) {
      expect(readBackup(other)).toEqual({ ok: false, error: { code: 'not-recognised' } });
    }
  });

  it('says when the file comes from a newer version of the app', () => {
    expect(readBackup({ ...(roundTrip(file) as object), schemaVersion: 7 })).toEqual({
      ok: false,
      error: { code: 'newer-version', schemaVersion: 7 },
    });
  });

  it('reads v2 to v5 files, their plans at v2 or v3', () => {
    const acknowledged = aPlan({ riskAcknowledgedAt: at, riskWordingVersion: 1 });
    const v3 = exportBackup(acknowledged, [kept], exportedAt);
    for (const version of [3, 4, 5]) {
      const mainWrote = {
        ...(roundTrip(v3) as object),
        schemaVersion: version,
        plan: roundTrip(asV3Plan(acknowledged)),
      };
      expect(readBackup(mainWrote)).toStrictEqual({ ok: true, value: v3 });
    }
    const v2 = { ...(roundTrip(file) as object), schemaVersion: 2, plan: roundTrip(asV2Plan(plan)) };
    expect(readBackup(v2)).toStrictEqual({ ok: true, value: file });
  });

  it('lists what is wrong with a damaged backup, by code and place', () => {
    const damaged = { ...file, plan: { ...plan, split: split({ BTC: '70', ETH: '20' }) } };
    const result = readBackup(roundTrip(damaged));
    expect(result).toEqual({ ok: false, error: { code: 'invalid-backup', issues: ['plan.split: split-sum'] } });
  });

  it('refuses a file that holds the same entry twice, which no export writes', () => {
    const twice = { ...file, entries: [kept, kept] };
    const result = readBackup(roundTrip(twice));
    expect(result).toEqual({ ok: false, error: { code: 'invalid-backup', issues: ['entries: duplicate-id'] } });
  });
});

describe('applyImport (docs/DOMAIN.md §3.13, ADR-0019)', () => {
  const mine = anEntry({ amount: money('1') });
  const gone = anEntry({ deletedAt: instant('2026-03-01T10:00:00Z') });
  const theirs = anEntry({ amount: money('2'), slot: month('2026-02') });
  const file: BackupFile = exportBackup(aPlan({ why: 'from the backup' }), [theirs, mine], exportedAt);

  it('replaces everything, stamping the imported rows and keeping tombstones for what it removes', () => {
    const result = applyImport({ plan, entries: [mine, gone, kept] }, file, 'replace', now);
    expect(result.plan).toEqual({ ...file.plan, updatedAt: now });
    expect(result.entries).toEqual([
      { ...theirs, updatedAt: now },
      { ...mine, updatedAt: now },
      { ...gone, updatedAt: now },
      { ...kept, deletedAt: now, updatedAt: now },
    ]);
    expect([result.added, result.skipped, result.taken]).toEqual([2, 0, 0]);
  });

  it('restamps the tombstones a replace keeps and leaves their deletedAt, so an undo of that delete refuses', () => {
    const result = applyImport({ plan, entries: [gone] }, file, 'replace', now);
    const tombstone = result.entries.find((entry) => entry.id === gone.id);
    expect(tombstone).toEqual({ ...gone, deletedAt: gone.deletedAt, updatedAt: now });
  });

  it('stamps every row it writes later than the row as stored, whatever this clock says (ADR-0021)', () => {
    // Another tab deleted `ahead` and wrote `written` after this device's clock stepped back.
    const earlier = instant('2026-02-15T10:00:00Z');
    const ahead = anEntry({ deletedAt: instant('2026-03-01T10:00:00Z'), updatedAt: instant('2026-03-01T10:00:00Z') });
    const written = { ...mine, updatedAt: instant('2026-03-01T12:00:00+01:00') };
    const live = anEntry({ updatedAt: instant('2026-03-02T00:00:00Z') });
    const stored = aPlan({ updatedAt: instant('2026-03-01T09:00:00Z') });
    const result = applyImport({ plan: stored, entries: [written, ahead, live, gone] }, file, 'replace', earlier);
    expect(result.plan.updatedAt).toBe('2026-03-01T09:00:00.001Z');
    const stamps = Object.fromEntries(result.entries.map((entry) => [entry.id, [entry.updatedAt, entry.deletedAt]]));
    expect(stamps).toEqual({
      [theirs.id]: [earlier, null],
      [mine.id]: [instant('2026-03-01T11:00:00.001Z'), null],
      [ahead.id]: [instant('2026-03-01T10:00:00.001Z'), ahead.deletedAt],
      // Deleted on this clock, written after the row as stored.
      [live.id]: [instant('2026-03-02T00:00:00.001Z'), earlier],
      [gone.id]: [instant('2026-03-01T10:00:00.001Z'), gone.deletedAt],
    });
  });

  it('does not add a monthly buy for a month recorded or skipped here, and counts it as taken', () => {
    const skip = { id: id(), slot: month('2026-03'), note: '', createdAt: now };
    const here = aPlan({ skips: [skip] });
    const recorded = anEntry({ slot: month('2026-02') });
    const january = anEntry({ slot: month('2026-01') });
    const february = anEntry({ slot: month('2026-02'), coin: ETH.id });
    const march = anEntry({ slot: month('2026-03') });
    const extra = anEntry({ kind: 'extra', slot: null });
    const backup = exportBackup(plan, [january, february, march, extra], exportedAt);
    const result = applyImport({ plan: here, entries: [recorded] }, backup, 'add-missing', now);
    expect(result.entries).toEqual([recorded, { ...january, updatedAt: now }, { ...extra, updatedAt: now }]);
    expect([result.added, result.skipped, result.deleted, result.taken]).toEqual([2, 0, 0, 2]);
  });

  it('adds every coin of a month that is open here, and checks the id before the month', () => {
    const btc = anEntry({ slot: month('2026-05'), coin: BTC.id });
    const eth = anEntry({ slot: month('2026-05'), coin: ETH.id });
    const backup = exportBackup(plan, [btc, eth], exportedAt);
    const open = applyImport({ plan, entries: [] }, backup, 'add-missing', now);
    expect([open.added, open.taken]).toEqual([2, 0]);
    // The file's own BTC row stored here records May for the file alone: the file's ETH for May is added.
    const ownRow = applyImport({ plan, entries: [btc] }, backup, 'add-missing', now);
    expect([ownRow.added, ownRow.skipped, ownRow.taken]).toEqual([1, 1, 0]);
    // A monthly buy of this device's own for May, one the file does not hold, takes May: none of the file's is added.
    const mine = anEntry({ slot: month('2026-05'), coin: BTC.id });
    const taken = applyImport({ plan, entries: [mine] }, backup, 'add-missing', now);
    expect(taken.entries).toEqual([mine]);
    expect([taken.added, taken.skipped, taken.taken]).toEqual([0, 0, 2]);
  });

  // A buy both sides hold takes no month: no stored row says which side moved it (DOMAIN §3.13).
  const monthOf = (entries: readonly Entry[], slot: string) =>
    liveEntries(entries).filter((entry) => entry.kind === 'dca' && entry.slot === slot);

  it('a monthly buy of the file moved here to another month takes no month: the file’s buys for it are added beside it', () => {
    const x = anEntry({ slot: month('2026-05'), coin: BTC.id });
    const y = anEntry({ slot: month('2026-06'), coin: BTC.id });
    const z = anEntry({ slot: month('2026-06'), coin: ETH.id });
    const moved = { ...x, slot: month('2026-06') };
    const file = exportBackup(plan, [x, y, z], exportedAt);
    const result = applyImport({ plan, entries: [moved] }, file, 'add-missing', now);
    expect(monthOf(result.entries, '2026-06')).toEqual([moved, { ...y, updatedAt: now }, { ...z, updatedAt: now }]);
    expect([result.added, result.skipped, result.taken]).toEqual([2, 1, 0]);
  });

  it('a monthly buy moved in the file after a shorter export: the whole file’s buys for the month it left are added', () => {
    const x = anEntry({ slot: month('2026-05'), coin: BTC.id });
    const b = anEntry({ slot: month('2026-05'), coin: BTC.id });
    const e = anEntry({ slot: month('2026-05'), coin: ETH.id });
    const shorter = applyImport({ plan, entries: [] }, exportBackup(plan, [x], exportedAt), 'add-missing', now);
    const whole = exportBackup(plan, [{ ...x, slot: month('2026-06') }, b, e], exportedAt);
    const result = applyImport(shorter, whole, 'add-missing', now);
    expect([result.added, result.skipped, result.taken]).toEqual([2, 1, 0]);
    // X stays at the month the shorter export brought (Add missing never rewrites a row); the ids are one import's.
    expect(monthOf(result.entries, '2026-05').map((entry) => entry.id)).toEqual([x.id, b.id, e.id]);
    const once = applyImport({ plan, entries: [] }, whole, 'add-missing', now);
    const ids = (entries: readonly Entry[]) =>
      liveEntries(entries)
        .map((entry) => entry.id)
        .sort();
    expect(ids(result.entries)).toEqual(ids(once.entries));
  });

  it('a buy held here as a monthly buy and in the file as an extra takes no month', () => {
    const x = anEntry({ slot: month('2026-05'), coin: BTC.id, source: 'import-csv' });
    const y = anEntry({ slot: month('2026-05'), coin: BTC.id });
    const e = anEntry({ slot: month('2026-05'), coin: ETH.id });
    const file = exportBackup(plan, [{ ...x, kind: 'extra', slot: null }, y, e], exportedAt);
    const result = applyImport({ plan, entries: [x] }, file, 'add-missing', now);
    expect([result.added, result.skipped, result.taken]).toEqual([2, 1, 0]);
  });

  it('a shorter export with one coin’s monthly buy for a month, then the whole file, stores the other coin’s monthly buy for it', () => {
    const btc = anEntry({ slot: month('2026-05'), coin: BTC.id });
    const eth = anEntry({ slot: month('2026-05'), coin: ETH.id });
    const shorter = applyImport({ plan, entries: [] }, exportBackup(plan, [btc], exportedAt), 'add-missing', now);
    const whole = exportBackup(plan, [btc, eth], exportedAt);
    const result = applyImport(shorter, whole, 'add-missing', now);
    expect([result.added, result.skipped, result.taken]).toEqual([1, 1, 0]);
    expect(result.entries).toEqual([...shorter.entries, { ...eth, updatedAt: now }]);
    expect(result.entries).toEqual(applyImport({ plan, entries: [] }, whole, 'add-missing', now).entries);
  });

  it('a skip the shorter export brought to a device with no plan takes the whole file’s buy for that month: counted as taken', () => {
    // The person later undid the May skip and logged May: the whole file holds that buy and no skip. The skip the
    // shorter export brought is this device's own record by id, and Add missing never changes the plan's skips.
    const may = { id: id(), slot: month('2026-05'), note: '', createdAt: exportedAt };
    const shorter = exportBackup(aPlan({ skips: [may] }), [], exportedAt);
    const buy = anEntry({ slot: month('2026-05') });
    const whole = exportBackup(aPlan(), [buy], exportedAt);
    const once = applyImport({ plan: null, entries: [] }, whole, 'add-missing', now);
    expect([once.added, once.skipped, once.taken]).toEqual([1, 0, 0]);
    const first = applyImport({ plan: null, entries: [] }, shorter, 'add-missing', now);
    const two = applyImport(first, whole, 'add-missing', now);
    expect([two.added, two.skipped, two.taken]).toEqual([0, 0, 1]);
    expect(liveEntries(two.entries)).toEqual([]);
    expect(two.plan.skips).toEqual([may]);
  });

  it('adds only the entries it does not have, by id, and keeps the plan', () => {
    const result = applyImport({ plan, entries: [mine, gone] }, file, 'add-missing', now);
    expect(result.plan).toBe(plan);
    expect(result.entries).toEqual([mine, gone, { ...theirs, updatedAt: now }]);
    expect([result.added, result.skipped, result.deleted]).toEqual([1, 1, 0]);
  });

  it('keeps an entry deleted on this device deleted, and counts it apart from those already here', () => {
    const entries = [anEntry(), anEntry(), anEntry()];
    const backup = exportBackup(plan, entries, exportedAt);
    const [first, ...rest] = entries;
    if (first === undefined) throw new Error('three entries');
    const device = [{ ...first, deletedAt: now }, ...rest];
    const result = applyImport({ plan, entries: device }, backup, 'add-missing', now);
    expect([result.added, result.skipped, result.deleted]).toEqual([0, entries.length - 1, 1]);
    expect(result.entries).toEqual(device);
  });

  it('adds only the live entries of the file: add-missing never deletes, so a tombstone in it is ignored', () => {
    const tombstone = anEntry({ deletedAt: instant('2026-03-01T10:00:00Z') });
    const read = readBackup(roundTrip({ ...file, entries: [tombstone, theirs] }));
    if (!read.ok) throw new Error('a file with a tombstone is read');
    const result = applyImport({ plan, entries: [] }, read.value, 'add-missing', now);
    expect(result.entries).toEqual([{ ...theirs, updatedAt: now }]);
    expect([result.added, result.skipped, result.deleted]).toEqual([1, 0, 0]);
  });

  it('counts nothing as deleted here when it replaces everything', () => {
    const result = applyImport({ plan, entries: [mine, gone] }, file, 'replace', now);
    expect(result.deleted).toBe(0);
  });

  it('adds nothing from a file whose amounts are in another currency, keeps the plan and names both', () => {
    const usd = exportBackup(aPlan({ payCurrency: 'USD' }), [theirs], exportedAt);
    const result = applyImport({ plan, entries: [mine, gone] }, usd, 'add-missing', now);
    expect(result.refused).toEqual({ code: 'currency-mismatch', file: 'USD', plan: 'EUR' });
    expect(result.plan).toBe(plan);
    expect(result.entries).toEqual([mine, gone]);
    expect([result.added, result.skipped, result.deleted, result.taken]).toEqual([0, 0, 0, 0]);
  });

  it('adds as before when the currencies match, and takes the file’s plan and currency on a replace or with none', () => {
    expect(applyImport({ plan, entries: [mine] }, file, 'add-missing', now).refused).toBeNull();
    const usd = exportBackup(aPlan({ payCurrency: 'USD' }), [theirs], exportedAt);
    const replaced = applyImport({ plan, entries: [mine] }, usd, 'replace', now);
    expect([replaced.refused, replaced.plan.payCurrency, replaced.added]).toEqual([null, 'USD', 1]);
    const taken = applyImport({ plan: null, entries: [] }, usd, 'add-missing', now);
    expect([taken.refused, taken.plan.payCurrency, taken.added]).toEqual([null, 'USD', 1]);
  });

  it('refuses an import whose merged entries do not all read as entries, naming them, and applies nothing', () => {
    // A file read by readBackup holds valid entries; a caller that builds one by hand may not.
    const malformed = { ...theirs, units: units('0') };
    const damaged: BackupFile = { ...file, entries: [malformed, mine] };
    for (const mode of ['replace', 'add-missing'] as const) {
      const result = applyImport({ plan, entries: [gone] }, damaged, mode, now);
      expect(result).toEqual({
        plan,
        entries: [gone],
        added: 0,
        skipped: 0,
        deleted: 0,
        taken: 0,
        joined: [],
        other: [],
        refused: { code: 'invalid-entries', ids: [theirs.id] },
      });
    }
  });

  it('takes the plan from the file when there is none yet', () => {
    expect(applyImport({ plan: null, entries: [] }, file, 'add-missing', now).plan).toEqual({
      ...file.plan,
      updatedAt: now,
    });
  });

  it('with no plan but live entries stored (the plan row set aside, ADR-0019), a replace keeps them and adds the missing', () => {
    // Recorded after the backup was exported, so the file does not hold it.
    const later = anEntry({ slot: month('2026-04') });
    const result = applyImport({ plan: null, entries: [mine, later, gone] }, file, 'replace', now);
    expect(result.plan).toEqual({ ...file.plan, updatedAt: now });
    expect(result.entries).toEqual([mine, later, gone, { ...theirs, updatedAt: now }]);
    expect([result.added, result.skipped, result.deleted, result.taken]).toEqual([1, 1, 0, 0]);
  });

  it('with no plan and only tombstones stored, a replace takes the file’s entries and keeps the tombstones', () => {
    const result = applyImport({ plan: null, entries: [gone] }, file, 'replace', now);
    expect(result.entries).toEqual([
      { ...theirs, updatedAt: now },
      { ...mine, updatedAt: now },
      { ...gone, updatedAt: now },
    ]);
    expect([result.added, result.skipped, result.deleted, result.taken]).toEqual([2, 0, 0, 0]);
  });

  it('with no plan but live entries stored, the file’s plan keeps no skip for a month an entry stored here records', () => {
    // The skip is from when the file was exported; the entry recorded on this device since wins (§3.13).
    const march = { id: id(), slot: month('2026-03'), note: '', createdAt: exportedAt };
    const april = { id: id(), slot: month('2026-04'), note: '', createdAt: exportedAt };
    const backup = exportBackup(aPlan({ skips: [march, april] }), [anEntry({ slot: month('2026-01') })], exportedAt);
    const recorded = anEntry({ slot: month('2026-03') });
    for (const mode of ['replace', 'add-missing'] as const) {
      const result = applyImport({ plan: null, entries: [recorded] }, backup, mode, now);
      expect(result.plan?.skips).toEqual([april]);
      expect(result.entries[0]).toEqual(recorded);
    }
  });

  it('with no plan but live entries stored, a file paying in another currency keeps them live (ADR-0053, 2026-11-26)', () => {
    // No plan is left to compare with, and an entry carries no currency: the kept entries read in the file's plan's.
    const dollars = exportBackup(aPlan({ payCurrency: 'USD' }), [theirs], exportedAt);
    for (const mode of ['replace', 'add-missing'] as const) {
      const result = applyImport({ plan: null, entries: [mine] }, dollars, mode, now);
      expect(result.refused).toBeNull();
      expect(result.plan).toEqual({ ...dollars.plan, updatedAt: now });
      expect(result.entries).toEqual([mine, { ...theirs, updatedAt: now }]);
    }
  });

  it('on Replace with a DCA plan page’s backup, stores its HYPE as the page read it: hyperliquid (docs/DOMAIN.md §7)', () => {
    // A page that lists no coins, as the earlier DCA plan page wrote it; the reader gives it the page's own HYPE.
    const purchase = { id: 'phype', kind: 'extra', date: '2026-02-01', coin: 'HYPE', eur: 10, units: 0.5 };
    const input = { planId: id(), country: 'PT', countryRuleVersion: 2, ids: [id()], now, today: date('2026-10-17') };
    const read = importPrototype({ settings: {}, purchases: [purchase] }, input);
    if (!read.ok) throw new Error(JSON.stringify(read.error));
    const backup = exportBackup(read.value.plan, read.value.entries, exportedAt);
    const result = applyImport({ plan, entries: [mine] }, backup, 'replace', now);
    expect(result.plan.coins.find((coin) => coin.id === 'HYPE')).toEqual({
      id: 'HYPE',
      name: 'Hyperliquid',
      geckoId: 'hyperliquid',
      decimals: 3,
    });
    expect(result.entries.find((entry) => entry.id === 'phype')?.coin).toBe('HYPE');
  });
});

// A starting amount belongs to its own plan: added into another, it is an extra buy (docs/DOMAIN.md §3.13).
describe('applyImport, add-missing and the file’s starting amount (docs/DOMAIN.md §3.13)', () => {
  const today = date('2026-12-09');
  const device = aPlan({
    startingAmount: money('1000'),
    monthlyAmount: money('100'),
    firstBuy: date('2026-12-20'),
    buyDay: 20,
    lastBuy: date('2027-12-20'),
  });
  const older = aPlan({
    startingAmount: money('500'),
    monthlyAmount: money('0'),
    firstBuy: date('2021-04-10'),
    buyDay: 10,
    lastBuy: date('2022-01-10'),
    endedBuyingOn: date('2022-01-10'),
  });
  const start = anEntry({ kind: 'lump', date: date('2021-04-10'), amount: money('500'), slot: null });
  const later = anEntry({ kind: 'extra', date: date('2022-01-10'), amount: money('100'), slot: null });
  const due = (result: { readonly plan: Plan; readonly entries: readonly Entry[] }) =>
    actionsNow(result.plan, result.entries, today).map((action) => [action.kind, action.due, action.plannedAmount]);

  it('add-missing from another plan’s backup adds its starting amount as extra buys, so the device’s starting amount stays due', () => {
    const before = { plan: device, entries: [] };
    const result = applyImport(before, exportBackup(older, [start, later], exportedAt), 'add-missing', now);
    expect(result.plan).toBe(device);
    expect(result.entries).toEqual([
      { ...start, kind: 'extra', updatedAt: now },
      { ...later, updatedAt: now },
    ]);
    expect(result.added).toBe(2);
    expect(due(result)).toEqual(due(before));
    expect(due(result)).toEqual([
      ['lump', '2026-12-20', '1000'],
      ['dca', '2026-12-20', '100'],
    ]);
    expect(planTotals(result.plan, result.entries, today).investedSoFar).toBe(
      planTotals(device, [], today).investedSoFar,
    );
  });

  it('add-missing from the same plan keeps its lumps', () => {
    const backup = exportBackup(device, [{ ...start, date: device.firstBuy }], exportedAt);
    const result = applyImport({ plan: device, entries: [] }, backup, 'add-missing', now);
    expect(result.entries.map((entry) => entry.kind)).toEqual(['lump']);
    expect(due(result)).toEqual([['dca', '2026-12-20', '100']]);
  });

  it('restoring onto an empty device keeps the file’s lumps', () => {
    const backup = exportBackup(older, [start, later], exportedAt);
    const result = applyImport({ plan: null, entries: [] }, backup, 'add-missing', now);
    expect(result.entries.map((entry) => entry.kind)).toEqual(['lump', 'extra']);
  });
});

// A ticker reads as the plan's coin under it and, out of the plan, as the coin list's (docs/DOMAIN.md §3.11).
describe('applyImport, a coin’s identity (docs/DOMAIN.md §3.11, §3.13)', () => {
  const LIT = 'LIT' as CoinId;
  const litentry: Coin = { id: LIT, name: 'Litentry', geckoId: 'litentry', decimals: 4, color: '#2f6f5e' };
  const lighter: Coin = { id: LIT, name: 'Lighter', geckoId: 'lighter', decimals: 2 };
  const list = [BTC, { id: LIT, geckoId: 'lighter' }];
  const btcOnly = aPlan({ coins: [BTC], split: split({ BTC: '100' }) });
  const withLit = (coin: Coin) => aPlan({ coins: [BTC, coin], split: split({ BTC: '60', LIT: '40' }) });
  const lit = () => anEntry({ coin: LIT, kind: 'extra', slot: null });
  const btc = () => anEntry({ kind: 'extra', slot: null });
  const counts = (result: ImportResult) => [result.added, result.skipped, result.deleted, result.taken];
  const others = (result: ImportResult) => result.other.reduce((sum, { count }) => sum + count, 0);
  const snapshot = {
    at: now,
    prices: { BTC: { EUR: '50000' as Price }, LIT: { EUR: '1.25' as Price } },
    geckoIds: { BTC: 'bitcoin', LIT: 'lighter' },
  } as PriceSnapshot;
  const position = (result: Pick<ImportResult, 'plan' | 'entries'>) =>
    portfolio(result.plan, result.entries, snapshot).positions.find((held) => held.coin === LIT);

  it('Add missing joins the file’s Litentry at 0 % into a plan without LIT, so its units are never valued at Lighter’s price', () => {
    const file = exportBackup(withLit(litentry), [lit()], exportedAt);
    const result = applyImport({ plan: btcOnly, entries: [] }, file, 'add-missing', now, list);
    expect([position(result)?.price, position(result)?.value]).toEqual([null, null]);
    expect(result.plan.coins).toEqual([BTC, litentry]);
    expect(result.plan.split).toEqual(split({ BTC: '100', LIT: '0' }));
    expect(result.joined).toEqual([litentry]);
    expect(PlanSchema.safeParse(result.plan).success).toBe(true);
  });

  it('adds a coin out of the plan under the list’s id as before, and prices it', () => {
    const file = exportBackup(withLit(lighter), [lit()], exportedAt);
    const result = applyImport({ plan: btcOnly, entries: [] }, file, 'add-missing', now, list);
    expect([result.plan, result.joined, result.other, result.added]).toEqual([btcOnly, [], [], 1]);
    expect(position(result)?.price).toBe('1.25');
  });

  it('leaves out the file’s Litentry over this plan’s Lighter as other, adds the rest, and counts every live entry once', () => {
    const file = exportBackup(withLit(litentry), [lit(), btc(), lit()], exportedAt);
    const kept = btc();
    const result = applyImport({ plan: withLit(lighter), entries: [kept] }, file, 'add-missing', now, list);
    expect(result.other).toEqual([{ coin: LIT, count: 2 }]);
    expect(result.entries.map((entry) => entry.coin)).toEqual([BTC.id, BTC.id]);
    expect(counts(result)).toEqual([1, 0, 0, 0]);
    expect(result.joined).toEqual([]);
  });

  it('leaves out entries outside the file’s plan, read as the list’s Lighter, from a plan whose LIT is Litentry', () => {
    const file = exportBackup(btcOnly, [lit(), btc()], exportedAt);
    const result = applyImport({ plan: withLit(litentry), entries: [] }, file, 'add-missing', now, list);
    expect([result.other, counts(result), others(result)]).toEqual([[{ coin: LIT, count: 1 }], [1, 0, 0, 0], 1]);
  });

  it('adds a coin known on one side only, as before: off the list and out of the file’s plan, or in neither plan', () => {
    const zzz: Coin = { id: 'ZZZ' as CoinId, name: 'Zeta', geckoId: 'zeta-coin', decimals: 2 };
    const here = aPlan({ coins: [BTC, zzz], split: split({ BTC: '50', ZZZ: '50' }) });
    const entries = [anEntry({ coin: zzz.id }), lit()];
    const result = applyImport(
      { plan: here, entries: [] },
      exportBackup(btcOnly, entries, exportedAt),
      'add-missing',
      now,
      list,
    );
    expect([result.plan, result.joined, result.other, result.added]).toEqual([here, [], [], 2]);
  });

  it('joins a coin off the list, ZZZ, with its name, id, decimals and colour at 0 %', () => {
    const zzz: Coin = { id: 'ZZZ' as CoinId, name: 'Zeta', geckoId: 'zeta-coin', decimals: 2, color: '#123456' };
    const there = aPlan({ coins: [BTC, zzz], split: split({ BTC: '50', ZZZ: '50' }) });
    const file = exportBackup(there, [anEntry({ coin: zzz.id, kind: 'extra', slot: null })], exportedAt);
    const result = applyImport({ plan: withLit(lighter), entries: [] }, file, 'add-missing', now, list);
    expect(result.plan.coins).toEqual([BTC, lighter, zzz]);
    expect(result.plan.split).toEqual(split({ BTC: '60', LIT: '40', ZZZ: '0' }));
    expect([result.joined, result.added, result.plan.updatedAt]).toEqual([[zzz], 1, now]);
    expect(PlanSchema.safeParse(result.plan).success).toBe(true);
  });

  it('joins on a re-import whose entries are all here already, stamped after the plan as stored', () => {
    const entry = lit();
    const stored = { ...btcOnly, updatedAt: instant('2026-10-18T00:00:00Z') };
    const file = exportBackup(withLit(litentry), [entry], exportedAt);
    const result = applyImport({ plan: stored, entries: [entry] }, file, 'add-missing', now, list);
    expect([result.joined, counts(result)]).toEqual([[litentry], [0, 1, 0, 0]]);
    expect(result.plan.updatedAt).toBe('2026-10-18T00:00:00.001Z');
    expect(result.entries).toEqual([entry]);
  });

  it('Add missing does not join the file’s Litentry while this device holds its own LIT entry out of the plan, which keeps Lighter’s price', () => {
    const mine = lit();
    const current = { plan: btcOnly, entries: [mine] };
    const before = position(current);
    const file = exportBackup(withLit(litentry), [lit()], at);
    const result = applyImport(current, file, 'add-missing', now, list);
    expect([before?.price, before?.value]).toEqual(['1.25', '0.00125']);
    expect([result.joined, result.other, result.plan]).toEqual([[], [{ coin: LIT, count: 1 }], btcOnly]);
    expect([position(result)?.price, position(result)?.value]).toEqual(['1.25', '0.00125']);
    expect([result.entries, counts(result)]).toEqual([[mine], [0, 0, 0, 0]]);
  });

  it('still joins on a re-import when this device’s only LIT entries are the file’s own, beside one deleted here', () => {
    const [entry, gone] = [lit(), { ...lit(), deletedAt: now }];
    const file = exportBackup(withLit(litentry), [entry, lit()], exportedAt);
    const result = applyImport({ plan: btcOnly, entries: [entry, gone] }, file, 'add-missing', now, list);
    expect([result.joined, result.other, counts(result)]).toEqual([[litentry], [], [1, 1, 0, 0]]);
  });

  it('joins nothing when this device holds the file’s own LIT entry and one of its own, and leaves the file’s LIT out', () => {
    const [entry, mine] = [lit(), lit()];
    const file = exportBackup(withLit(litentry), [entry, lit(), btc()], exportedAt);
    const result = applyImport({ plan: btcOnly, entries: [entry, mine] }, file, 'add-missing', now, list);
    expect([result.joined, result.other, result.plan]).toEqual([[], [{ coin: LIT, count: 2 }], btcOnly]);
    expect([result.entries.length, counts(result)]).toEqual([3, [1, 0, 0, 0]]);
  });

  it('adds the file’s LIT entries as before when its plan holds LIT under the list’s id and this device holds its own', () => {
    const mine = lit();
    const file = exportBackup(withLit(lighter), [lit()], exportedAt);
    const result = applyImport({ plan: btcOnly, entries: [mine] }, file, 'add-missing', now, list);
    expect([result.joined, result.other, counts(result)]).toEqual([[], [], [1, 0, 0, 0]]);
  });

  it('adds the file’s entries of a coin off the list as before, read by no id, beside this device’s own entry under that ticker', () => {
    const zzz: Coin = { id: 'ZZZ' as CoinId, name: 'Zeta', geckoId: 'zeta-coin', decimals: 2 };
    const there = aPlan({ coins: [BTC, zzz], split: split({ BTC: '50', ZZZ: '50' }) });
    const mine = anEntry({ coin: zzz.id, kind: 'extra', slot: null });
    const file = exportBackup(there, [anEntry({ coin: zzz.id, kind: 'extra', slot: null })], exportedAt);
    const result = applyImport({ plan: btcOnly, entries: [mine] }, file, 'add-missing', now, list);
    expect([result.plan, result.joined, result.other, counts(result)]).toEqual([btcOnly, [], [], [1, 0, 0, 0]]);
    expect(result.entries.map((entry) => entry.coin)).toEqual([zzz.id, zzz.id]);
  });

  it('refuses a join past 20 coins and applies nothing', () => {
    const many = Array.from({ length: 19 }, (_, at): Coin => ({ ...ETH, id: `C${at}` as CoinId, geckoId: `c${at}` }));
    const full = aPlan({ coins: [BTC, ...many], split: split({ BTC: '100' }) });
    const mine = btc();
    const file = exportBackup(withLit(litentry), [lit(), btc()], exportedAt);
    const result = applyImport({ plan: full, entries: [mine] }, file, 'add-missing', now, list);
    expect(result.refused).toEqual({ code: 'too-many-coins', coins: 21, max: 20 });
    expect([result.plan, result.entries, result.joined, counts(result)]).toEqual([full, [mine], [], [0, 0, 0, 0]]);
  });

  it('joins nothing with no list, and still leaves out a coin both plans hold under different ids', () => {
    const file = exportBackup(withLit(litentry), [lit(), btc()], exportedAt);
    const plain = applyImport({ plan: btcOnly, entries: [] }, file, 'add-missing', now);
    expect([plain.plan, plain.joined, plain.added]).toEqual([btcOnly, [], 2]);
    const both = applyImport({ plan: withLit(lighter), entries: [] }, file, 'add-missing', now);
    expect([both.other, both.added]).toEqual([[{ coin: LIT, count: 1 }], 1]);
  });

  it('replaces everything as before: the file’s plan and entries, nothing joined or left out', () => {
    const file = exportBackup(withLit(litentry), [lit(), btc()], exportedAt);
    const result = applyImport({ plan: withLit(lighter), entries: [] }, file, 'replace', now, list);
    expect(result.plan).toEqual({ ...file.plan, updatedAt: now });
    expect([result.joined, result.other, result.added]).toEqual([[], [], 2]);
  });

  // A DCA plan page purchase keeps its `p…` id (§7), so main's earlier Add missing, which stored the page's LIT out of
  // the plan, is found by id on a re-import of the same page file.
  describe('a DCA plan page file read again', () => {
    const fresh = (n: number) => `00000000-0000-4000-8000-${String(700_000 + n).padStart(12, '0')}` as EntityId;
    const pageCoin = { id: 'LIT', name: 'Litentry', gecko: 'litentry', dec: 4, color: '#2f6f5e' };
    const buy = (pid: string) => ({ id: pid, kind: 'extra', date: '2026-03-10', coin: 'LIT', eur: 50, units: 100 });
    /** The page file with `coin` and `buys` added, read with fresh ids from `from` on, as each read draws its own. */
    const pageOf = (coin: typeof pageCoin, buys: readonly ReturnType<typeof buy>[], from = 0) => {
      const json = {
        ...twoCoins.state,
        settings: { ...twoCoins.state.settings, coins: [...twoCoins.state.settings.coins, coin] },
        purchases: [...twoCoins.state.purchases, ...buys],
      };
      const input: PrototypeImportInput = {
        planId: fresh(999),
        country: 'PT' as PrototypeImportInput['country'],
        countryRuleVersion: 2,
        ids: Array.from({ length: 40 }, (_, n) => fresh(from + n)),
        now,
        today: date('2026-10-17'),
      };
      const read = importPrototype(json, input);
      if (!read.ok) throw new Error('the page file reads');
      return exportBackup(read.value.plan, read.value.entries, now);
    };
    const page = (...pids: string[]) => pageOf(pageCoin, pids.map(buy));
    const here = aPlan({ coins: [BTC, ETH], split: split({ BTC: '70', ETH: '30' }) });
    /** What main's Add missing stored of the page's LIT: out of the plan, under the purchase's `p…` id. */
    const byMain = (pid: string) => ({ ...lit(), id: pid as EntityId });
    const pricedLit = (result: Pick<ImportResult, 'plan' | 'entries'>) => position(result)?.price;

    it('re-importing the same page file joins Litentry over main’s earlier entries, which keep their p ids', () => {
      const earlier = { plan: here, entries: [byMain('p9002')] };
      expect(pricedLit(earlier)).toBe('1.25');
      const result = applyImport(earlier, page('p9002', 'p9003'), 'add-missing', now, list);
      expect(result.joined.map((coin) => [coin.id, coin.geckoId])).toEqual([['LIT', 'litentry']]);
      expect(result.entries.filter((entry) => entry.coin === LIT).map((entry) => entry.id)).toEqual(['p9002', 'p9003']);
      expect(pricedLit(result)).toBeNull();
    });

    it('a shorter page export than the entries stored here leaves LIT out as other, and the whole file repairs it', () => {
      const stored = { plan: here, entries: [byMain('p9002'), byMain('p9003')] };
      const shorter = applyImport(stored, page('p9002'), 'add-missing', now, list);
      expect([shorter.joined, shorter.other, shorter.plan]).toEqual([[], [{ coin: LIT, count: 1 }], here]);
      expect(pricedLit(shorter)).toBe('1.25');
      const whole = applyImport(stored, page('p9002', 'p9003'), 'add-missing', now, list);
      expect([whole.joined.map((coin) => coin.geckoId), pricedLit(whole)]).toEqual([['litentry'], null]);
    });

    it('adds a purchase of a coin off the list again on a re-import when the reader regenerated its id', () => {
      const zeta = { id: 'ZZZ', name: 'Zeta', gecko: 'zeta-coin', dec: 2, color: '#123456' };
      const buys = [{ ...buy('X-1'), coin: 'ZZZ' }];
      const first = applyImport({ plan: here, entries: [] }, pageOf(zeta, buys), 'add-missing', now, list);
      expect(first.joined.map((coin) => [coin.id, coin.geckoId])).toEqual([['ZZZ', 'zeta-coin']]);
      const again = applyImport(first, pageOf(zeta, buys, 100), 'add-missing', now, list);
      expect([again.other, again.joined]).toEqual([[], []]);
      const zzz = liveEntries(again.entries).filter((entry) => entry.coin === 'ZZZ');
      expect([zzz.length, new Set(zzz.map((entry) => entry.id)).size, again.added]).toEqual([2, 2, 1]);
    });
  });
});

// A plan holds at most MAX_ENTRIES live entries (docs/DOMAIN.md §9), so that its next export reads back.
// Run 42724435278 timed out a test here at the 5 s default: the core suite takes 46.5 s on CI against
// 3.4 s here (x14), and that test ~0.46 s here under the full suite with coverage (now split; the
// heaviest of this block ~0.36 s).
describe('applyImport, the entry cap (docs/DOMAIN.md §3.13)', { timeout: 30_000 }, () => {
  const extras = (count: number): Entry[] =>
    Array.from({ length: count }, () => anEntry({ kind: 'extra', slot: null }));
  const backup = (entries: Entry[]): BackupFile => ({ ...exportBackup(plan, [], exportedAt), entries });
  const reExport = (result: ImportResult) => readBackup(roundTrip(exportBackup(result.plan, result.entries, now)));
  const mine = extras(6_000);
  const theirs = backup(extras(6_000));

  it('refuses an add that would leave more than 10,000 live entries, and changes nothing', () => {
    const result = applyImport({ plan, entries: mine }, theirs, 'add-missing', now);
    expect(result.refused).toEqual({ code: 'too-many-entries', entries: 12_000, file: 6_000, max: MAX_ENTRIES });
    expect(result.plan).toBe(plan);
    expect(result.entries).toBe(mine);
    expect([result.added, result.skipped, result.deleted, result.taken]).toEqual([0, 0, 0, 0]);
    // The rollback read: the rows as they stay still export to a file that reads back.
    expect(reExport(result).ok).toBe(true);
  });

  it('refuses any import of a file with more live entries than a plan holds, as a DCA plan page file can be', () => {
    // readBackup refuses such a file; the prototype import builds its backup with exportBackup, unread.
    const many = exportBackup(plan, extras(MAX_ENTRIES + 1), exportedAt);
    for (const current of [
      { plan, entries: mine },
      { plan: null, entries: [] },
    ]) {
      for (const mode of ['replace', 'add-missing'] as const) {
        const result = applyImport(current, many, mode, now);
        // Add missing keeps the entries here as well; a replace takes the file's alone.
        const entries = 10_001 + (mode === 'replace' ? 0 : current.entries.length);
        expect(result.refused).toEqual({ code: 'too-many-entries', entries, file: 10_001, max: 10_000 });
        expect([result.entries, result.added]).toEqual([current.entries, 0]);
      }
    }
  });

  it('counts only live entries on an add: tombstones here and the file’s tombstones do not count', () => {
    const gone = extras(3).map((entry) => ({ ...entry, deletedAt: now }));
    const added = applyImport(
      { plan, entries: [...mine, ...gone] },
      backup([...gone, ...extras(4_000)]),
      'add-missing',
      now,
    );
    expect([added.refused, added.added]).toEqual([null, 4_000]);
  });

  it('counts only live entries on a replace: what it removes does not count, at the cap', () => {
    // A full file over one entry here: counting the removed entry's tombstone would make 10,001 and refuse.
    const replaced = applyImport({ plan, entries: extras(1) }, backup(extras(MAX_ENTRIES)), 'replace', now);
    expect([replaced.refused, replaced.added, replaced.entries.length]).toEqual([null, 10_000, 10_001]);
  });

  it.each([
    [9_999, null],
    [10_000, null],
    [10_001, 'too-many-entries'],
  ])(
    'with %i live entries after an add refuses with %s; what it leaves exports a file that reads back',
    (total, code) => {
      const result = applyImport({ plan, entries: mine }, backup(extras(total - mine.length)), 'add-missing', now);
      expect(result.refused?.code ?? null).toBe(code);
      expect(liveEntries(result.entries).length).toBe(code === null ? total : mine.length);
      // The forward read: the next export of what the import leaves is a backup that readBackup takes.
      expect(reExport(result).ok).toBe(true);
    },
  );

  it('round-trips a plan at exactly 10,000 live entries, its tombstones left out, through readBackup', () => {
    const full = [...extras(MAX_ENTRIES), ...extras(2).map((entry) => ({ ...entry, deletedAt: now }))];
    const read = readBackup(roundTrip(exportBackup(plan, full, now)));
    expect(read.ok && read.value.entries.length).toBe(MAX_ENTRIES);
  });
});

// Settings reads no file over IMPORT_MAX_BYTES (docs/DOMAIN.md §9), so the cap stays above any file an export writes.
describe('IMPORT_MAX_BYTES (docs/DOMAIN.md §9)', () => {
  const weight = (note: string, venue: string | null, skipNote: string) => {
    const skips = Array.from({ length: MAX_SLOTS }, () => ({
      id: id(),
      slot: month('2026-01'),
      note: skipNote,
      createdAt: now,
    }));
    const entries = Array.from({ length: MAX_ENTRIES }, () => anEntry({ note, venue }));
    // As Settings writes it: the file as written, two-space indented, with a final line break, in UTF-8.
    const text = `${JSON.stringify(writtenBackup(exportBackup(aPlan({ skips }), entries, exportedAt)), null, 2)}\n`;
    return new TextEncoder().encode(text).length;
  };

  it('is above the heaviest export of a full plan, every note and venue at its longest and escaped to six bytes', () => {
    // Measured 2026-10-27: about 4.1 MB with no notes, 9.5 MB with every note in plain letters, 36.8 MB escaped.
    expect(weight('', null, '')).toBeLessThan(4_200_000);
    expect(
      weight('n'.repeat(ENTRY_NOTE_MAX_LENGTH), 'v'.repeat(VENUE_MAX_LENGTH), 's'.repeat(NOTE_MAX_LENGTH)),
    ).toBeLessThan(10_000_000);
    const control = '\u0001';
    const heaviest = weight(
      control.repeat(ENTRY_NOTE_MAX_LENGTH),
      control.repeat(VENUE_MAX_LENGTH),
      control.repeat(NOTE_MAX_LENGTH),
    );
    expect(heaviest).toBeLessThan(IMPORT_MAX_BYTES);
    expect(heaviest).toBeGreaterThan(IMPORT_MAX_BYTES * 0.7);
  });
});
