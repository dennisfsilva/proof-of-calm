// @vitest-environment node
// The IndexedDB adapter of ADR-0019 against fake-indexeddb: a fresh IDBFactory per test is a fresh browser
// profile. Raw reads and writes go through idb directly, as a corrupted or older database would look.
import 'fake-indexeddb/auto';
import {
  acknowledge,
  acknowledgementDue,
  backupNeeded,
  CalendarDateSchema,
  type CoinId,
  CoinIdSchema,
  CurrencyCodeSchema,
  compareWrites,
  DEFAULT_PREFS,
  type EntityId,
  type Entry,
  type Instant,
  InstantSchema,
  importPrototype,
  type Money,
  type Percent,
  PercentSchema,
  type Plan,
  type Prefs,
  PrefsSchema,
  type Price,
  type PriceHistory,
  PriceSchema,
  type PriceSnapshot,
} from '@proofofcalm/core';
import {
  aMove,
  anEntry,
  aPlan,
  asV2Plan,
  asV3Plan,
  date,
  instant,
  MainPlanV3Schema,
  PreviousBuildPlanSchema,
  split,
} from '@proofofcalm/core/testing';
import { forceCloseDatabase, IDBFactory } from 'fake-indexeddb';
import { openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as z from 'zod/mini';
import twoCoins from '../../../../core/test/golden/two-coins.json';
import { RISK_WORDING_LANGUAGES } from '../brand';
import type { CachedHistory, PricesState } from '../ports';
import { localOnly } from '../store/channel';
import { createDomainStore } from '../store/domain';
import { DATABASE_NAME, LOCAL_DEVICE_ID, STORE_NAMES, type StoreName } from './idb/database';
import { ROW_SCHEMA_VERSIONS, readEntryRow } from './idb/rows';
import { PREVIOUS_BUILD } from './idb/rows.testing';
import { type IdbPlanStore, type IdbPlanStoreOptions, idbPlanStore, PREFS_KEY, prefsRecord } from './idb-store';
import { EMPTY_SNAPSHOT } from './memory-store';

// Every entry row a read parses goes through readEntryRow: a preferences write that reads none counts 0 calls
// (the call a whole-snapshot read made 10,000 times at the cap, which updatePrefs removes).
vi.mock('./idb/rows', async (original) => {
  const rows = await original<typeof import('./idb/rows')>();
  return { ...rows, readEntryRow: vi.fn(rows.readEntryRow) };
});

const NOW = instant('2026-10-17T09:00:00.000Z');
const clock = { now: () => NOW };
const prices: PricesState = {
  snapshot: {
    at: instant('2026-10-17T08:55:00.000Z'),
    prices: { BTC: { EUR: '60000.12' as Price, USD: '70000' as Price } } as PriceSnapshot['prices'],
    change24h: { BTC: '-1.25' as Percent } as PriceSnapshot['change24h'] & object,
  },
  currency: 'EUR',
  fetchedAt: instant('2026-10-17T08:55:02.000Z'),
  stale: false,
  source: 'live',
};
const prefs = { ...DEFAULT_PREFS, theme: 'dark' as const, dismissedBanners: ['backup-needed:2026-10-01'] };

/** The row versions of the build before coins held: plans at v3, entries at v2 (rows.ts). */
const ENTRIES_V2_BUILD = { plans: 3, entries: 2 } as const;
/** The row versions of the build before the risk acknowledgement: plans and entries at v2 (rows.ts). */
const PLANS_V2_BUILD = { plans: 2, entries: 2 } as const;

type PlanStamp = { id: EntityId; updatedAt: Instant; deletedAt: Instant | null; deviceId: EntityId };

const opened: IdbPlanStore[] = [];
function open(options: Partial<IdbPlanStoreOptions> = {}): IdbPlanStore {
  const store = idbPlanStore({ clock, ...options });
  opened.push(store);
  return store;
}

async function raw(store: StoreName): Promise<unknown[]> {
  const db = await openDB(DATABASE_NAME);
  try {
    return await db.getAll(store);
  } finally {
    db.close();
  }
}

/** Every store's keys and values as stored, to compare a database before and after. */
async function dump(): Promise<Record<string, { keys: unknown[]; values: unknown[] }>> {
  const db = await openDB(DATABASE_NAME);
  try {
    const stores: Record<string, { keys: unknown[]; values: unknown[] }> = {};
    for (const name of STORE_NAMES) stores[name] = { keys: await db.getAllKeys(name), values: await db.getAll(name) };
    return stores;
  } finally {
    db.close();
  }
}

async function put(store: StoreName, value: unknown, key?: string): Promise<void> {
  const db = await openDB(DATABASE_NAME);
  try {
    await db.put(store, value, key);
  } finally {
    db.close();
  }
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});

afterEach(async () => {
  await Promise.all(opened.splice(0).map((store) => store.close()));
});

describe('idb plan store: load and write (ADR-0019)', () => {
  it('loads an empty snapshot from a new database', async () => {
    expect(await open().load()).toEqual(EMPTY_SNAPSHOT);
  });

  it('keeps a full snapshot across a write, a load and a reopen', async () => {
    const plan = aPlan();
    const entries = [anEntry(), anEntry({ deletedAt: NOW, updatedAt: NOW }), anEntry({ kind: 'extra', slot: null })];
    const store = open();
    await store.write({ plan, entries, prefs, prices });
    const expected = { ...EMPTY_SNAPSHOT, plan, entries, prefs, prices };
    expect(await store.load()).toStrictEqual(expected);
    await store.close();
    expect(await open().load()).toStrictEqual(expected);
  });

  it('writes nothing for an empty change', async () => {
    const store = open();
    await store.load();
    await store.write({});
    await store.write({ entries: [] });
    expect(await raw('meta')).toEqual([]);
  });

  it('stamps changedAt on the stored prefs row alone, keeping the preferences another tab wrote', async () => {
    const store = open();
    await store.write({ prefs });
    await open().write({ prefs: { ...prefs, theme: 'light' } });
    const entry = anEntry();
    await store.write({ entries: [entry], changedAt: NOW });
    expect(await store.load()).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      entries: [entry],
      prefs: { ...prefs, theme: 'light', changedAt: NOW },
    });
  });

  it('keeps the stored changedAt when a tab that loaded before an entries write writes a preference', async () => {
    const exported = instant('2026-10-17T08:00:00.000Z');
    const backedUp = { ...prefs, lastBackupAt: exported };
    const store = open();
    await store.write({ plan: aPlan(), prefs: backedUp, changedAt: exported });
    const a = createDomainStore(store, localOnly, { now: () => NOW });
    const b = createDomainStore(store, localOnly, { now: () => NOW });
    await Promise.all([a.hydrate(), b.hydrate()]);
    await b.write({ entries: [anEntry()] });
    await a.write((snapshot) => ({ prefs: { ...snapshot.prefs, logShowAll: true } }));
    const loaded = await store.load();
    expect(loaded.prefs).toStrictEqual({ ...backedUp, logShowAll: true, changedAt: NOW });
    expect(backupNeeded(loaded.entries, loaded.prefs, false)).toBe(true);
  });

  it('writes a preference over a stored changedAt that does not read as the default, not as the change', async () => {
    await open().load(); // creates the database
    await put('prefs', { ...prefs, changedAt: 'yesterday' }, 'device');
    await open().write({ prefs: { ...prefs, logShowAll: true, changedAt: NOW } });
    expect(await open().load()).toStrictEqual({ ...EMPTY_SNAPSHOT, prefs: { ...prefs, logShowAll: true } });
  });

  // The Lighthouse seed (apps/web/lighthouse/seed.ts) puts this record from outside the store, under PREFS_KEY.
  it('reads forward the prefs record prefsRecord builds for a database with none, as the Lighthouse seed puts it', async () => {
    await open().load(); // creates the database, as the app does before the seed writes
    await put('prefs', prefsRecord(undefined, { ...DEFAULT_PREFS, reviewedAt: NOW }, NOW), PREFS_KEY);
    const loaded = await open().load();
    expect(loaded).toStrictEqual({ ...EMPTY_SNAPSHOT, prefs: { ...DEFAULT_PREFS, reviewedAt: NOW, changedAt: NOW } });
  });

  it('stamps changedAt on the default preferences when no prefs row is stored yet', async () => {
    const store = open();
    await store.write({ plan: aPlan(), changedAt: NOW });
    const loaded = await store.load();
    expect(loaded.prefs).toStrictEqual({ ...DEFAULT_PREFS, changedAt: NOW });
    expect(loaded.quarantined).toBe(0);
  });

  it('replaces entries by id and keeps soft-deleted ones as tombstones', async () => {
    const store = open();
    const [first, second] = [anEntry(), anEntry()];
    await store.write({ entries: [second, first] });
    const edited = { ...first, note: 'edited', updatedAt: NOW };
    const deleted = { ...second, deletedAt: NOW, updatedAt: NOW };
    await store.write({ entries: [deleted, edited] });
    expect((await store.load()).entries).toStrictEqual([edited, deleted]);
    expect(await raw('entries')).toEqual([
      expect.objectContaining({ id: first.id, payload: edited, deletedAt: null }),
      expect.objectContaining({ id: second.id, payload: deleted, deletedAt: NOW, updatedAt: NOW }),
    ]);
  });

  it('writes rows in the sync shape, stamped with the device and the live plan', async () => {
    const store = open();
    const early = anEntry();
    await store.write({ entries: [early] });
    const plan = aPlan();
    const entry = anEntry();
    await store.write({ plan, entries: [entry] });
    // A plan with nothing recorded is written at v2, the lowest version that holds it (docs/DOMAIN.md §2.1).
    expect(await raw('plans')).toStrictEqual([
      {
        id: plan.id,
        payload: asV2Plan(plan),
        updatedAt: plan.updatedAt,
        deletedAt: null,
        deviceId: LOCAL_DEVICE_ID,
        schemaVersion: 2,
        encVersion: 0,
      },
    ]);
    expect(await raw('entries')).toStrictEqual([
      {
        id: early.id,
        payload: early,
        updatedAt: early.updatedAt,
        deletedAt: null,
        deviceId: LOCAL_DEVICE_ID,
        schemaVersion: 2,
        encVersion: 0,
        planId: null,
      },
      {
        id: entry.id,
        payload: entry,
        updatedAt: entry.updatedAt,
        deletedAt: null,
        deviceId: LOCAL_DEVICE_ID,
        schemaVersion: 2,
        encVersion: 0,
        planId: plan.id,
      },
    ]);
    const db = await openDB(DATABASE_NAME);
    expect(await db.getAllKeysFromIndex('entries', 'planId', plan.id)).toEqual([entry.id]);
    db.close();
  });

  it('keeps one live plan: another plan tombstones the old one, null removes it', async () => {
    const store = open();
    const [first, second] = [aPlan(), aPlan()];
    await store.write({ plan: first });
    await store.write({ plan: second, entries: [anEntry()] });
    expect((await store.load()).plan).toStrictEqual(second);
    expect(await raw('plans')).toEqual([
      expect.objectContaining({ id: first.id, payload: asV2Plan(first), deletedAt: NOW, updatedAt: NOW }),
      expect.objectContaining({ id: second.id, payload: asV2Plan(second), deletedAt: null }),
    ]);
    const entry = anEntry();
    await store.write({ entries: [entry] });
    expect(await raw('entries')).toContainEqual(expect.objectContaining({ id: entry.id, planId: second.id }));
    await store.write({ plan: null });
    expect((await store.load()).plan).toBeNull();
    expect(await raw('plans')).toEqual([
      expect.objectContaining({ id: first.id, deletedAt: NOW }),
      expect.objectContaining({ id: second.id, deletedAt: NOW }),
    ]);
  });

  it('writes no outbox copy for a plan or entry, however often it is written', async () => {
    const store = open();
    const plan = aPlan();
    const entry = anEntry();
    for (const note of ['one', 'two', 'three']) {
      await store.write({ plan: { ...plan, why: note }, entries: [{ ...entry, note }] });
      // No copy before M3's sync (ADR-0019 Readings, 2026-11-24).
      expect(await raw('outbox')).toStrictEqual([]);
    }
    await store.write({ prefs, prices });
    expect(await raw('outbox')).toStrictEqual([]);
    expect(await raw('plans')).toStrictEqual([
      expect.objectContaining({ payload: asV2Plan({ ...plan, why: 'three' }) }),
    ]);
    expect(await raw('entries')).toStrictEqual([expect.objectContaining({ payload: { ...entry, note: 'three' } })]);
  });

  it('stamps a plan written again over its own tombstone after the tombstone, in its row', async () => {
    let now = NOW;
    const store = open({ clock: { now: () => now } });
    const [first, second] = [aPlan({ updatedAt: instant('2026-10-01T08:00:00.000Z') }), aPlan()];
    await store.write({ plan: first });
    await store.write({ plan: second });
    const tombstone = (await raw('plans')).find((row) => (row as { id: string }).id === first.id) as {
      updatedAt: Instant;
      deviceId: EntityId;
    };
    now = instant('2026-10-17T09:00:05.000Z');
    await store.write({ plan: first }); // an undo, or a switch back to the earlier plan
    expect((await store.load()).plan).toStrictEqual(first);
    const revived = (await raw('plans')).find((candidate) => (candidate as { id: string }).id === first.id) as {
      updatedAt: Instant;
      deviceId: EntityId;
      deletedAt: Instant | null;
      payload: unknown;
    };
    expect(revived.deletedAt).toBeNull();
    expect(revived.payload).toStrictEqual(asV2Plan(first));
    expect(compareWrites(revived, tombstone)).toBe(1);
  });

  it("keeps the entity's own stamp when it is already after the tombstone", async () => {
    const store = open();
    const first = aPlan({ updatedAt: instant('2026-10-01T08:00:00.000Z') });
    await store.write({ plan: first });
    await store.write({ plan: aPlan() });
    const edited = { ...first, why: 'back to the first plan', updatedAt: instant('2026-10-17T09:30:00.000Z') };
    await store.write({ plan: edited });
    expect(await raw('plans')).toContainEqual(
      expect.objectContaining({ id: first.id, updatedAt: edited.updatedAt, deletedAt: null }),
    );
  });

  it('stamps a tombstone after the live row when the row was stamped after the clock', async () => {
    // A stamp from a device whose clock runs ahead, or this clock went back: the replace must still win.
    for (const next of [aPlan(), null]) {
      globalThis.indexedDB = new IDBFactory();
      const store = open();
      const ahead = aPlan({ updatedAt: instant('2026-10-17T09:10:00.000Z') });
      await store.write({ plan: ahead });
      const [live] = (await raw('plans')) as [PlanStamp];
      await store.write({ plan: next });
      const tombstone = ((await raw('plans')) as PlanStamp[]).find((row) => row.id === ahead.id) as PlanStamp;
      expect(tombstone.deletedAt).toBe(tombstone.updatedAt);
      expect(compareWrites(tombstone, live)).toBe(1);
      expect((await store.load()).plan).toStrictEqual(next);
      await store.close();
    }
  });

  it('refuses rows their schema rejects and stores none of the change', async () => {
    const store = open();
    const broken = aPlan({ split: split({ BTC: '70', ETH: '20' }) });
    await expect(store.write({ plan: broken, entries: [anEntry()] })).rejects.toThrow(/invalid plan: split: split-sum/);
    await expect(store.write({ entries: [anEntry({ units: '0.5e-3' as never })] })).rejects.toThrow(TypeError);
    expect(await store.load()).toEqual(EMPTY_SNAPSHOT);
  });
});

describe('idb plan store: update, a write on the rows as stored (ADR-0019 readings)', () => {
  it('reads and writes in one transaction, on what another tab stored, and gives back what it read and wrote', async () => {
    const store = open();
    const entry = anEntry();
    await store.write({ plan: aPlan(), entries: [entry] });
    // Another tab, with its own connection, rewrites the entry after this tab last read it.
    const edited = { ...entry, note: 'from the other tab' };
    await open().write({ entries: [edited] });
    const transactions = vi.spyOn(IDBDatabase.prototype, 'transaction');
    const deleted = { ...edited, deletedAt: NOW, updatedAt: NOW };
    const result = await store.update((stored) => ({
      entries: stored.entries.map((each) => ({ ...each, deletedAt: NOW, updatedAt: NOW })),
    }));
    expect(transactions).toHaveBeenCalledTimes(1);
    transactions.mockRestore();
    expect(result.snapshot.entries).toStrictEqual([edited]);
    expect(result.changes).toStrictEqual({ entries: [deleted] });
    expect((await store.load()).entries).toStrictEqual([deleted]);
  });

  it('writes nothing when the build throws, not even the rows its read would set aside', async () => {
    const store = open();
    const entry = anEntry();
    await store.write({ plan: aPlan(), entries: [entry] });
    const [row] = (await raw('entries')) as Record<string, unknown>[];
    await put('entries', { ...row, id: 'broken', payload: { ...entry, id: 'broken' } });
    const before = await Promise.all((['plans', 'entries', 'outbox', 'meta'] as const).map(raw));
    const refused = new Error('refused in the build');
    await expect(
      store.update(() => {
        throw refused;
      }),
    ).rejects.toBe(refused);
    expect(await Promise.all((['plans', 'entries', 'outbox', 'meta'] as const).map(raw))).toStrictEqual(before);
    // The next operation opens a transaction of its own as usual.
    expect((await store.load()).quarantined).toBe(1);
  });

  it('refuses a build that is not synchronous, which would let the transaction commit before its write', async () => {
    const store = open();
    await store.write({ plan: aPlan() });
    // @ts-expect-error the port's type forbids a Promise: one await inside the build commits the transaction early
    await expect(store.update(async () => ({ entries: [anEntry()] }))).rejects.toThrow(TypeError);
    expect((await store.load()).entries).toStrictEqual([]);
  });

  /**
   * Every request succeeds and then the commit fails, as a full disk (a QuotaExceededError at commit) or
   * a connection another tab's version change closes would: `complete` never fires, `abort` does.
   */
  function failCommits() {
    const transaction = IDBDatabase.prototype.transaction as (...args: unknown[]) => IDBTransaction;
    const quota = new DOMException('The quota is exceeded', 'QuotaExceededError');
    const failing = function (this: IDBDatabase, ...args: unknown[]) {
      const tx = transaction.apply(this, args);
      const listen = tx.addEventListener.bind(tx);
      let failed = false;
      let own: DOMException | null = null;
      Object.defineProperty(tx, 'error', {
        get: () => (failed ? quota : own),
        set: (error: DOMException | null) => {
          own = error;
        },
      });
      tx.addEventListener = (type: string, listener: EventListenerOrEventListenerObject) => {
        if (type === 'complete') return;
        listen(type, listener);
        if (type !== 'abort' || typeof listener !== 'function') return;
        listen('complete', (event) => {
          failed = true;
          listener(event);
        });
      };
      return tx;
    };
    return vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(failing as IDBDatabase['transaction']);
  }

  it('rejects when the commit fails after every request succeeded, as write does', async () => {
    const store = open();
    await store.write({ plan: aPlan() });
    const commits = failCommits();
    await expect(store.write({ entries: [anEntry()] })).rejects.toMatchObject({ name: 'QuotaExceededError' });
    await expect(store.update(() => ({ entries: [anEntry()] }))).rejects.toMatchObject({ name: 'QuotaExceededError' });
    commits.mockRestore();
  });

  it('leaves the domain store as it was and tells no other tab when the commit fails', async () => {
    const store = open();
    await store.write({ plan: aPlan() });
    const post = vi.fn();
    const domain = createDomainStore(store, { ...localOnly, post }, { now: () => NOW });
    await domain.hydrate();
    const before = domain.store.getState().snapshot;
    const commits = failCommits();
    await expect(domain.write(() => ({ entries: [anEntry()] }))).rejects.toMatchObject({ name: 'QuotaExceededError' });
    await expect(domain.write({ entries: [anEntry()] })).rejects.toMatchObject({ name: 'QuotaExceededError' });
    commits.mockRestore();
    expect(domain.store.getState().snapshot).toBe(before);
    expect(post).not.toHaveBeenCalled();
    domain.dispose();
  });
});

describe('idb plan store: updatePrefs, a preference on the prefs row as stored (ADR-0019 Readings, 2026-11-25)', () => {
  const stamp = instant('2026-10-02T08:00:00.000Z');
  /** Every field away from its default, so a read that drops or resets one fails. */
  const full: Prefs = {
    theme: 'dark',
    chartRange: '1y',
    lastBackupAt: instant('2026-10-01T08:00:00.000Z'),
    changedAt: stamp,
    dismissedBanners: ['backup-needed:2026-10-01'],
    reviewedAt: instant('2026-10-03T08:00:00.000Z'),
    logShowAll: true,
    motion: 'reduce',
  };
  /** The previous build's read of the prefs row: main's PrefsReadSchema at 11e29df42 (no prefs field changes here). */
  const PreviousBuildPrefsReadSchema = z.object(PrefsSchema.shape);

  it('builds on the stored row in one transaction over prefs alone, relaxed, and reads no entry row', async () => {
    const store = open();
    await store.write({ plan: aPlan(), entries: [anEntry(), anEntry(), anEntry()], prefs });
    // Another tab, with its own connection, changes a preference after this tab last read.
    await open().write({ prefs: { ...prefs, theme: 'light' } });
    await store.load(); // opens the connection, whose cleanup reads the entry rows
    vi.mocked(readEntryRow).mockClear();
    const transactions = vi.spyOn(IDBDatabase.prototype, 'transaction');
    const written = await store.updatePrefs((stored) => ({ ...stored, logShowAll: true }));
    expect(vi.mocked(readEntryRow)).not.toHaveBeenCalled();
    expect(transactions).toHaveBeenCalledTimes(1);
    expect(transactions.mock.calls[0]?.slice(0, 3)).toEqual(['prefs', 'readwrite', { durability: 'relaxed' }]);
    transactions.mockRestore();
    expect(written).toStrictEqual({ ...prefs, theme: 'light', logShowAll: true });
    expect((await store.load()).prefs).toStrictEqual(written);
    // The counter counts: the whole-snapshot read parses each of the three entry rows.
    vi.mocked(readEntryRow).mockClear();
    await store.update((stored) => ({ prefs: { ...stored.prefs, logShowAll: false } }));
    expect(vi.mocked(readEntryRow)).toHaveBeenCalledTimes(3);
  });

  it('keeps the stored changedAt, which only a stamp moves, and starts from the defaults when no row is stored', async () => {
    const store = open();
    expect(await store.updatePrefs((stored) => ({ ...stored, chartRange: '1y' }))).toStrictEqual({
      ...DEFAULT_PREFS,
      chartRange: '1y',
    });
    await store.write({ entries: [anEntry()], changedAt: NOW });
    const written = await store.updatePrefs((stored) => ({ ...stored, changedAt: null, logShowAll: true }));
    expect(written).toStrictEqual({ ...DEFAULT_PREFS, chartRange: '1y', logShowAll: true, changedAt: NOW });
    expect((await store.load()).prefs).toStrictEqual(written);
  });

  it('forward: load reads back every field of the record updatePrefs writes', async () => {
    const store = open();
    await store.write({ prefs: full, changedAt: stamp });
    await store.updatePrefs((stored) => ({ ...stored, chartRange: 'all' }));
    const expected = { ...full, chartRange: 'all' };
    expect(await raw('prefs')).toStrictEqual([expected]);
    expect((await open().load()).prefs).toStrictEqual(expected);
  });

  it('rollback: the previous build reads the record updatePrefs writes, with every field', async () => {
    const store = open();
    await store.write({ prefs: full, changedAt: stamp });
    await store.updatePrefs((stored) => ({ ...stored, theme: 'system' }));
    const [record] = await raw('prefs');
    const read = PreviousBuildPrefsReadSchema.safeParse(record);
    expect(read.success && read.data).toStrictEqual({ ...full, theme: 'system' });
  });

  it('whole record: keeps the fields of a later build, and the previous build’s rewrite keeps them too', async () => {
    const store = open();
    await store.write({ prefs: full, changedAt: stamp });
    await put('prefs', { ...full, compactCharts: true }, PREFS_KEY);
    await store.updatePrefs((stored) => ({ ...stored, logShowAll: false }));
    expect(await raw('prefs')).toStrictEqual([{ ...full, logShowAll: false, compactCharts: true }]);
    // The previous build reads the record, changes a preference and writes it back whole with its own write.
    const read = PreviousBuildPrefsReadSchema.parse((await raw('prefs'))[0]);
    await open().write({ prefs: { ...read, theme: 'light' } });
    expect(await raw('prefs')).toStrictEqual([{ ...full, logShowAll: false, theme: 'light', compactCharts: true }]);
    expect(await raw('meta')).toEqual([]);
  });

  it('falls back to update for a stored row that does not read, which sets it aside as load does', async () => {
    const store = open();
    await store.write({ plan: aPlan(), entries: [anEntry()] });
    const broken = { ...prefs, theme: 'sepia' };
    await put('prefs', broken, PREFS_KEY);
    const written = await store.updatePrefs((stored) => ({ ...stored, logShowAll: true }));
    expect(written).toStrictEqual({ ...DEFAULT_PREFS, logShowAll: true });
    const [corrupt] = (await raw('meta')).filter(Array.isArray) as Record<string, unknown>[][];
    expect(corrupt).toEqual([expect.objectContaining({ store: 'prefs', id: PREFS_KEY, raw: broken })]);
    const loaded = await store.load();
    expect(loaded.prefs).toStrictEqual(written);
    expect(loaded.quarantined).toBe(1);
  });

  it('writes nothing when the build throws or returns preferences the schema rejects', async () => {
    const store = open();
    await store.write({ prefs });
    const refused = new Error('refused in the build');
    await expect(
      store.updatePrefs(() => {
        throw refused;
      }),
    ).rejects.toBe(refused);
    await expect(store.updatePrefs((stored) => ({ ...stored, theme: 'sepia' as never }))).rejects.toThrow(TypeError);
    expect(await raw('prefs')).toStrictEqual([prefs]);
    expect((await store.load()).prefs).toStrictEqual(prefs);
  });
});

describe('idb plan store: quarantine (ADR-0019)', () => {
  it('sets corrupt rows aside with what was wrong, and loads the rest', async () => {
    const store = open();
    const plan = aPlan();
    const [kept, floating, missing] = [anEntry(), anEntry(), anEntry()];
    await store.write({ plan, entries: [kept, floating, missing], prefs });
    const [planRow] = (await raw('plans')) as Record<string, unknown>[];
    const rows = (await raw('entries')) as Record<string, unknown>[];
    const row = (id: EntityId) => rows.find((candidate) => candidate.id === id) as Record<string, unknown>;
    const badPlan = { ...planRow, payload: { ...plan, split: split({ BTC: '70', ETH: '20' }) } };
    const badAmount = { ...row(floating.id), payload: { ...floating, amount: 70.5 } };
    const { payload: _payload, ...noPayload } = row(missing.id);
    await put('plans', badPlan);
    await put('entries', badAmount);
    await put('entries', noPayload);

    const snapshot = await open().load();
    expect(snapshot).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      entries: [kept],
      prefs,
      quarantined: 3,
      setAside: {
        plans: [{ id: plan.id, at: NOW, currency: plan.payCurrency }],
        entries: [floating, missing].map(({ id }) => ({ id, at: NOW })),
      },
    });
    const [corrupt] = (await raw('meta')).filter(Array.isArray) as Record<string, unknown>[][];
    expect(corrupt).toEqual([
      { store: 'plans', id: plan.id, raw: badPlan, issues: ['payload.split: split-sum'], at: NOW },
      expect.objectContaining({
        store: 'entries',
        id: floating.id,
        raw: badAmount,
        issues: ['payload.amount: invalid_type'],
      }),
      expect.objectContaining({ store: 'entries', id: missing.id, raw: noPayload, issues: ['payload: invalid_type'] }),
    ]);
    expect(await raw('plans')).toEqual([]);
    expect((await raw('entries')).map((entry) => (entry as { id: string }).id)).toEqual([kept.id]);
    // Set aside once: the next load counts the same rows and adds none.
    expect((await open().load()).quarantined).toBe(3);
  });

  it('deletes an unreadable price record instead of setting it aside: it may hold CoinGecko data', async () => {
    await open().load(); // creates the database
    await put('prices', { snapshot: prices.snapshot }, 'latest');
    expect(await open().load()).toEqual(EMPTY_SNAPSHOT);
    expect(await raw('prices')).toEqual([]);
    expect(await raw('meta')).toEqual([]);
  });

  it('reads preferences and prices a later build wrote with a field more, as a rolled-back build must', async () => {
    const store = open();
    const typed: PricesState = { ...prices, source: 'manual' };
    await store.write({ prefs, prices: typed });
    await put('prefs', { ...prefs, compactCharts: true }, 'device');
    await put('prices', { ...typed, note: 'from N+1', snapshot: { ...typed.snapshot, source: 'from N+1' } }, 'latest');
    expect(await open().load()).toStrictEqual({ ...EMPTY_SNAPSHOT, prefs, prices: typed });
    expect(await raw('meta')).toEqual([]);
  });

  it('reads a prefs row written before the motion preference and fills motion with system', async () => {
    await open().load(); // creates the database
    const before = Object.fromEntries(Object.entries(prefs).filter(([key]) => key !== 'motion'));
    await put('prefs', before, 'device');
    expect(await open().load()).toStrictEqual({ ...EMPTY_SNAPSHOT, prefs: { ...prefs, motion: 'system' } });
    expect(await raw('meta')).toEqual([]);
  });

  it('keeps the fields of a later build on a prefs row when writing a preference, as a rolled-back build must', async () => {
    const store = open();
    await store.write({ prefs });
    await put('prefs', { ...prefs, compactCharts: true }, 'device');
    // What this build read, changed and wrote back: the later build's field is not among the keys it knows.
    const changed = { ...prefs, theme: 'light' as const };
    await store.write({ prefs: changed });
    expect(await raw('prefs')).toEqual([{ ...changed, compactCharts: true }]);
    expect(await open().load()).toStrictEqual({ ...EMPTY_SNAPSHOT, prefs: changed });
    expect(await raw('meta')).toEqual([]);
  });

  it('keeps the fields of a later build on a prefs row when stamping changedAt, as a rolled-back build must', async () => {
    const store = open();
    await store.write({ prefs });
    await put('prefs', { ...prefs, compactCharts: true }, 'device');
    await store.write({ entries: [anEntry()], changedAt: NOW });
    expect(await raw('prefs')).toEqual([{ ...prefs, compactCharts: true, changedAt: NOW }]);
    const loaded = await open().load();
    expect(loaded.prefs).toStrictEqual({ ...prefs, changedAt: NOW });
    expect(loaded.quarantined).toBe(0);
  });

  it('a plan row at schemaVersion 4 is left unread and counted', async () => {
    const plan = aPlan();
    const entry = anEntry();
    await open().write({ plan, entries: [entry] });
    const [row] = (await raw('plans')) as Record<string, unknown>[];
    const newer = { ...row, schemaVersion: 5, payload: { shape: 'unknown here' } };
    await put('plans', newer);
    // A tombstone of the newer build is no plan anyone could lose: it is left in place, counted apart.
    const gone = { ...newer, id: aPlan().id, deletedAt: NOW, updatedAt: NOW };
    await put('plans', gone);

    expect(await open().load()).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      entries: [entry],
      newer: { plans: 1, entries: 0 },
      newerTombstones: 1,
    });
    expect(await raw('plans')).toEqual(expect.arrayContaining([newer, gone]));
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
    // Counted again at the next load: nothing was moved, rewritten or set aside.
    expect((await open().load()).newer).toStrictEqual({ plans: 1, entries: 0 });
  });

  it('a newer plan row whose deletedAt is not an instant is counted as live', async () => {
    await open().write({ plan: aPlan(), entries: [] });
    const [row] = (await raw('plans')) as Record<string, unknown>[];
    const newer = { ...row, schemaVersion: 5, payload: { shape: 'unknown here' } };
    await put('plans', { ...newer, deletedAt: NOW, updatedAt: NOW });
    const odd = ['', false, 0, 'garbage'];
    for (const deletedAt of odd) await put('plans', { ...newer, id: aPlan().id, deletedAt });

    // Only a deletion this build can read is a tombstone; anything else may be a plan someone holds.
    const loaded = await open().load();
    expect(loaded.newer).toStrictEqual({ plans: odd.length, entries: 0 });
    expect(loaded.newerTombstones).toBe(1);
  });

  it('an entry at encVersion 1 is counted and survives a write', async () => {
    const plan = aPlan();
    const [kept, sealed] = [anEntry(), anEntry()];
    await open().write({ plan, entries: [kept, sealed] });
    const rows = (await raw('entries')) as Record<string, unknown>[];
    const row = rows.find((candidate) => candidate.id === sealed.id) as Record<string, unknown>;
    const encrypted = { ...row, encVersion: 1, payload: 'ciphertext', nonce: 'n1' };
    await put('entries', encrypted);

    expect(await open().load()).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      plan,
      entries: [kept],
      newer: { plans: 0, entries: 1 },
    });
    // A write of this build's rows, the plan included, leaves the newer row byte for byte.
    await open().write({ plan: { ...plan, why: 'Changed.', updatedAt: NOW }, entries: [anEntry()] });
    expect(await raw('entries')).toContainEqual(encrypted);
    expect((await open().load()).newer).toStrictEqual({ plans: 0, entries: 1 });
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
  });

  it('leaves rows of a newer schema or encryption version in place, unread and not set aside', async () => {
    const store = open();
    const plan = aPlan();
    const [kept, later, sealed] = [anEntry(), anEntry(), anEntry()];
    await store.write({ plan, entries: [kept, later, sealed] });
    const [planRow] = (await raw('plans')) as Record<string, unknown>[];
    const rows = (await raw('entries')) as Record<string, unknown>[];
    const row = (id: EntityId) => rows.find((candidate) => candidate.id === id) as Record<string, unknown>;
    const newerPlan = { ...planRow, schemaVersion: 5, payload: { shape: 'unknown here' } };
    const newerEntry = { ...row(later.id), schemaVersion: 5, keyId: 'k1' };
    const encrypted = { ...row(sealed.id), encVersion: 1, payload: 'ciphertext', nonce: 'n1' };
    await put('plans', newerPlan);
    await put('entries', newerEntry);
    await put('entries', encrypted);

    expect(await open().load()).toStrictEqual({ ...EMPTY_SNAPSHOT, entries: [kept], newer: { plans: 1, entries: 2 } });
    expect(await raw('plans')).toEqual([newerPlan]);
    expect(await raw('entries')).toEqual(expect.arrayContaining([newerEntry, encrypted]));
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
    // A write of this version leaves them as they are: no tombstone over a plan it cannot read.
    await open().write({ plan: aPlan(), entries: [anEntry()] });
    expect(await raw('plans')).toContainEqual(newerPlan);
    expect(await raw('entries')).toEqual(expect.arrayContaining([newerEntry, encrypted]));
  });

  it('sets aside preferences that no longer read and falls back to the defaults', async () => {
    await open().load(); // creates the database
    await put('prefs', { ...prefs, theme: 'sepia' }, 'device');
    expect(await open().load()).toEqual({ ...EMPTY_SNAPSHOT, quarantined: 1 });
  });

  it('keeps an unreadable quarantine list as the first item of a new one', async () => {
    await open().load(); // creates the database
    await put('meta', 'garbage', 'corrupt');
    expect((await open().load()).quarantined).toBe(1);
    expect(await raw('meta')).toEqual([
      [{ store: 'meta', id: 'corrupt', raw: 'garbage', issues: ['row: invalid_type'], at: NOW }],
    ]);
  });

  it('sets aside a row whose payload is another entity', async () => {
    const store = open();
    const [entry, other] = [anEntry(), anEntry()];
    await store.write({ entries: [entry] });
    const [row] = (await raw('entries')) as Record<string, unknown>[];
    await put('entries', { ...row, payload: other });
    expect(await store.load()).toEqual({
      ...EMPTY_SNAPSHOT,
      quarantined: 1,
      setAside: { plans: [], entries: [{ id: entry.id, at: NOW }] },
    });
    expect(await raw('meta')).toContainEqual([
      expect.objectContaining({ id: entry.id, issues: ['payload.id: not the row id'] }),
    ]);
  });

  it('takes the newest of two live plans, which only a damaged database can hold', async () => {
    const low = '10000000-0000-4000-8000-000000000000' as EntityId;
    const high = 'f0000000-0000-4000-8000-000000000000' as EntityId;
    for (const [olderId, newerId] of [
      [low, high],
      [high, low],
    ] as const) {
      globalThis.indexedDB = new IDBFactory();
      const store = open();
      const [older, newer] = [aPlan({ id: olderId }), aPlan({ id: newerId, updatedAt: NOW })];
      await store.write({ plan: older });
      const [row] = (await raw('plans')) as Record<string, unknown>[];
      await put('plans', { ...row, id: newer.id, payload: newer, updatedAt: NOW });
      expect((await store.load()).plan).toStrictEqual(newer);
      const entry = anEntry();
      await store.write({ entries: [entry] });
      expect(await raw('entries')).toEqual([expect.objectContaining({ id: entry.id, planId: newer.id })]);
      await store.close();
    }
  });
});

describe('idb plan store: plan schema v3, the risk acknowledgement (docs/DOMAIN.md §2.1)', () => {
  const acknowledged = (overrides: Partial<Plan> = {}) =>
    aPlan({ riskAcknowledgedAt: instant('2026-10-17T08:30:00.000Z'), riskWordingVersion: 1, ...overrides });

  it('reads a plan row a build at plans v2 wrote (schemaVersion 2) as a v3 plan with no acknowledgement, sets nothing aside, and writes it back as v2 while nothing is recorded', async () => {
    const plan = aPlan();
    const entry = anEntry();
    await open().write({ plan, entries: [entry] });
    const [row] = (await raw('plans')) as Record<string, unknown>[];
    const previous = { ...row, schemaVersion: 2, payload: asV2Plan(plan) };
    await put('plans', previous);

    const loaded = await open().load();
    expect(loaded).toStrictEqual({ ...EMPTY_SNAPSHOT, plan, entries: [entry] });
    expect(loaded.plan).toMatchObject({
      schemaVersion: 4,
      riskAcknowledgedAt: null,
      riskWordingVersion: 0,
      riskLanguage: null,
    });
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
    await open().write({ entries: [anEntry()] });
    expect(await raw('plans')).toStrictEqual([previous]);
    const edited = { ...plan, why: 'I buy on the 1st.', updatedAt: NOW };
    await open().write({ plan: edited });
    expect(await raw('plans')).toStrictEqual([{ ...previous, payload: asV2Plan(edited), updatedAt: NOW }]);
    // An acknowledgement recorded on it is what first writes the row as v3.
    const recorded = acknowledged({ id: plan.id, updatedAt: instant('2026-10-17T09:30:00.000Z') });
    await open().write({ plan: recorded });
    expect(await raw('plans')).toStrictEqual([
      { ...previous, payload: asV3Plan(recorded), updatedAt: recorded.updatedAt, schemaVersion: 3 },
    ]);
  });

  it('writes a plan with a recorded acknowledgement as v3 and reads it back exactly', async () => {
    const plan = acknowledged();
    const entry = anEntry();
    await open().write({ plan, entries: [entry] });
    expect(await raw('plans')).toStrictEqual([expect.objectContaining({ schemaVersion: 3, payload: asV3Plan(plan) })]);
    expect(await open().load()).toStrictEqual({ ...EMPTY_SNAPSHOT, plan, entries: [entry] });
  });

  it('a re-acknowledged plan reads back exactly at schemaVersion 3', async () => {
    const plan = acknowledged();
    await open().write({ plan });
    const again = acknowledge(plan, 2, 'en', NOW);
    await open().write({ plan: again });
    expect(await raw('plans')).toStrictEqual([
      expect.objectContaining({ schemaVersion: 3, payload: asV3Plan(again), updatedAt: again.updatedAt }),
    ]);
    expect((await open().load()).plan).toStrictEqual(again);
    // The same row shape as a first acknowledgement: this build asks nothing more, and neither does a
    // rollback to the build of the wording before, which reads v3 and finds a version above its own.
    expect([acknowledgementDue(again, 2), acknowledgementDue(again, 1)]).toEqual([false, false]);
  });

  it('a build at plans v2 reads the plan row this build writes while nothing is recorded', async () => {
    const plan = aPlan();
    const entry = anEntry();
    await open().write({ plan, entries: [entry] });
    const [written] = (await raw('plans')) as { schemaVersion: number; payload: unknown }[];
    // The plans v2 build's own plan schema (6548d03, frozen in the core's test builders) reads the payload.
    expect(written?.schemaVersion).toBe(2);
    expect(PreviousBuildPlanSchema.parse(written?.payload)).toStrictEqual(written?.payload);

    expect(await open({ rowVersions: PLANS_V2_BUILD }).load()).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      plan,
      entries: [entry],
    });
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
    expect(await raw('plans')).toStrictEqual([written]);
  });

  it('a build at plans v2 leaves the v3 row of an acknowledged plan in place, unread and not set aside, still reads the v2 entries, and never tombstones the v3 row on its own write', async () => {
    const plan = acknowledged();
    const entry = anEntry();
    await open().write({ plan, entries: [entry] });
    const [written] = await raw('plans');
    expect(written).toMatchObject({ schemaVersion: 3, payload: asV3Plan(plan) });

    expect(await open({ rowVersions: PLANS_V2_BUILD }).load()).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      entries: [entry],
      newer: { plans: 1, entries: 0 },
    });
    expect(await raw('plans')).toStrictEqual([written]);
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
    // Its own plan write tombstones the live plans it reads, never the v3 row it cannot read.
    await open({ rowVersions: PLANS_V2_BUILD }).write({ plan: aPlan(), entries: [anEntry()] });
    expect(await raw('plans')).toContainEqual(written);
  });
});

describe('idb plan store: plan schema v4, the language acknowledged (docs/DOMAIN.md §2.1, docs/RELEASE.md rollback)', () => {
  const at = instant('2026-10-17T08:30:00.000Z');

  it('a v3 row main wrote reads as en', async () => {
    const plan = aPlan({ riskAcknowledgedAt: at, riskWordingVersion: 1 });
    const entry = anEntry();
    await open().write({ plan, entries: [entry] });
    const [row] = (await raw('plans')) as Record<string, unknown>[];
    // Main (73d5deec) writes an acknowledged plan as this v3 row: its strict v3 payload, no language.
    const mainWrote = { ...row, schemaVersion: 3, payload: asV3Plan(plan) };
    expect(MainPlanV3Schema.parse(mainWrote.payload)).toStrictEqual(mainWrote.payload);
    await put('plans', mainWrote);
    const loaded = await open().load();
    expect(loaded).toStrictEqual({ ...EMPTY_SNAPSHOT, plan, entries: [entry] });
    expect(loaded.plan?.riskLanguage).toBe('en');
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
  });

  it("an English acknowledgement's row is the v3 row main reads", async () => {
    const plan = acknowledge(aPlan(), 1, 'en', NOW);
    const entry = anEntry();
    await open().write({ plan, entries: [entry] });
    const [written] = (await raw('plans')) as { schemaVersion: number; payload: unknown }[];
    expect(written).toMatchObject({ schemaVersion: 3, payload: asV3Plan(plan) });
    expect(MainPlanV3Schema.parse(written?.payload)).toStrictEqual(written?.payload);
    expect(await open({ rowVersions: PREVIOUS_BUILD }).load()).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      plan,
      entries: [entry],
    });
    expect(await raw('plans')).toStrictEqual([written]);
  });

  it("a v4 row's version is above main's 3, so the previous build shows the newer-version screen", async () => {
    const plan = acknowledge(aPlan(), 1, 'pt-PT', NOW);
    const entry = anEntry();
    await open().write({ plan, entries: [entry] });
    const [written] = (await raw('plans')) as { schemaVersion: number; payload: unknown }[];
    expect(written).toMatchObject({ schemaVersion: 4, payload: plan });
    expect(written?.schemaVersion).toBeGreaterThan(PREVIOUS_BUILD.plans);
    expect(await open().load()).toStrictEqual({ ...EMPTY_SNAPSHOT, plan, entries: [entry] });
    // The `newer` count is what makes the shell show features/shell/newer-version.tsx; the row stays as written.
    expect(await open({ rowVersions: PREVIOUS_BUILD }).load()).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      entries: [entry],
      newer: { plans: 1, entries: 0 },
    });
    expect(await raw('plans')).toStrictEqual([written]);
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
  });
});

describe('idb plan store: a write over a row of a later version (ADR-0019 readings, "Row shape")', () => {
  const unknown = { shape: 'unknown here' };

  /** A plan and an entry written by this build, their rows as stored, and the store that wrote them. */
  async function stored() {
    const store = open();
    const plan = aPlan();
    const entry = anEntry();
    await store.write({ plan, entries: [entry] });
    const [planRow] = (await raw('plans')) as Record<string, unknown>[];
    const [entryRow] = (await raw('entries')) as Record<string, unknown>[];
    return { store, plan, entry, planRow, entryRow };
  }

  it('a write over a later-version entry of the same id leaves it byte for byte, and the outbox stays empty', async () => {
    const { store, entry, entryRow } = await stored();
    const newer = { ...entryRow, schemaVersion: 5, payload: unknown, keyId: 'k1' };
    await put('entries', newer);
    const beside = anEntry();

    await store.write({ entries: [{ ...entry, updatedAt: NOW }, beside] });

    // The row beside it, of this build's own, is written as ever: a skip writes nothing and throws nothing.
    expect(await raw('entries')).toHaveLength(2);
    expect(await raw('entries')).toContainEqual(newer);
    expect(await raw('entries')).toContainEqual(expect.objectContaining({ id: beside.id, schemaVersion: 2 }));
    expect(await raw('outbox')).toStrictEqual([]);
  });

  it('a write of a plan over a later-version row of its id leaves it', async () => {
    const { store, plan, planRow } = await stored();
    await put('plans', { ...planRow, schemaVersion: 5, payload: unknown });
    const before = await dump();

    await store.write({ plan: { ...plan, why: 'Changed.', updatedAt: NOW } });

    expect(await dump()).toStrictEqual(before);
  });

  it('a write whose plan is held at a later version writes nothing at all', async () => {
    const { store, planRow } = await stored();
    const other = aPlan();
    await put('plans', {
      ...planRow,
      id: other.id,
      schemaVersion: 5,
      payload: unknown,
      deletedAt: NOW,
      updatedAt: NOW,
    });
    const before = await dump();
    const changes = {
      plan: other,
      entries: [anEntry()],
      prefs,
      changedAt: NOW,
      prices,
    };

    await store.write(changes);
    expect(await dump()).toStrictEqual(before);

    await store.update(() => changes);
    expect(await dump()).toStrictEqual(before);
  });

  it('update returns only the rows it wrote', async () => {
    const { store, plan, entry, planRow, entryRow } = await stored();
    await put('entries', { ...entryRow, schemaVersion: 5, payload: unknown, deletedAt: NOW, updatedAt: NOW });
    const beside = anEntry();

    const written = await store.update(() => ({ plan, entries: [{ ...entry, updatedAt: NOW }, beside] }));

    expect(written.changes).toStrictEqual({ plan, entries: [beside] });

    const other = aPlan();
    await put('plans', { ...planRow, id: other.id, schemaVersion: 5, payload: unknown });
    const skipped = await store.update(() => ({ plan: other, entries: [anEntry()], changedAt: NOW }));

    expect(skipped.changes).toStrictEqual({});
  });

  it('a later-version tombstone is counted apart from live rows', async () => {
    const { store, planRow, entryRow } = await stored();
    const deleted = { payload: unknown, deletedAt: NOW, updatedAt: NOW };
    await put('plans', { ...planRow, ...deleted, id: aPlan().id, schemaVersion: 5 });
    await put('entries', { ...entryRow, ...deleted, schemaVersion: 5 });
    await put('entries', { ...entryRow, id: anEntry().id, schemaVersion: 5, payload: unknown });

    const loaded = await store.load();

    expect(loaded.newer).toStrictEqual({ plans: 0, entries: 1 });
    expect(loaded.newerTombstones).toBe(2);
  });

  it('a build at plans v2 writing the plan it no longer reads leaves its v3 row', async () => {
    const plan = aPlan({ riskAcknowledgedAt: instant('2026-10-17T08:30:00.000Z'), riskWordingVersion: 1 });
    await open().write({ plan, entries: [anEntry()] });
    const before = await dump();

    await open({ rowVersions: PLANS_V2_BUILD }).write({ plan: { ...plan, why: 'Changed.', updatedAt: NOW } });

    expect(await dump()).toStrictEqual(before);
  });

  it('a write over a newer tombstone of the same id leaves it', async () => {
    const { store, plan, entry, planRow, entryRow } = await stored();
    const deleted = { schemaVersion: 5, payload: unknown, deletedAt: NOW, updatedAt: NOW };
    await put('plans', { ...planRow, ...deleted });
    await put('entries', { ...entryRow, ...deleted });
    const before = await dump();

    // Snapshot.newer leaves a tombstone out, and a write of a plan held at a later version stops at the guard.
    expect((await store.load()).newer).toStrictEqual({ plans: 0, entries: 0 });
    await store.write({ plan: { ...plan, why: 'Changed.', updatedAt: NOW }, entries: [{ ...entry, updatedAt: NOW }] });

    expect(await dump()).toStrictEqual(before);
  });
});

describe('idb plan store: entries v3, coins held (docs/DOMAIN.md §2.2, docs/RELEASE.md rollback)', () => {
  const held = (overrides: Partial<Entry> = {}) =>
    anEntry({ kind: 'held', slot: null, fee: null, amount: null, date: date('2025-03-01'), ...overrides });
  const others = () => [
    anEntry(),
    anEntry({ kind: 'lump', slot: null }),
    anEntry({ kind: 'extra', slot: null }),
    anEntry({ kind: 'sell', slot: null }),
    anEntry({ kind: 'extra', slot: null, deletedAt: NOW, updatedAt: NOW }),
  ];
  const versionsById = async () =>
    Object.fromEntries(
      ((await raw('entries')) as { id: string; schemaVersion: number }[]).map((row) => [row.id, row.schemaVersion]),
    );

  it('writes a held entry at schemaVersion 3 and every other kind at 2', async () => {
    const coins = [held(), held({ amount: '0' as Money, deletedAt: NOW, updatedAt: NOW })];
    const rest = others();
    await open().write({ plan: aPlan(), entries: [...coins, ...rest] });

    expect(await versionsById()).toStrictEqual(
      Object.fromEntries([...coins.map((entry) => [entry.id, 3]), ...rest.map((entry) => [entry.id, 2])]),
    );
  });

  it('reads entries v2 rows forward under entries v3', async () => {
    const plan = aPlan();
    const store = open();
    await store.write({ plan, entries: [] });
    const previous = others();
    for (const entry of previous) {
      const { updatedAt, deletedAt } = entry;
      const stamps = { updatedAt, deletedAt, deviceId: LOCAL_DEVICE_ID, encVersion: 0, planId: plan.id };
      await put('entries', { id: entry.id, payload: entry, ...stamps, schemaVersion: 2 });
    }
    const coins = held();
    await store.write({ entries: [coins] });
    const before = await raw('entries');

    const loaded = await open().load();

    expect(ROW_SCHEMA_VERSIONS.entries).toBeGreaterThanOrEqual(3);
    expect(loaded.entries).toHaveLength(previous.length + 1);
    expect(loaded.entries).toEqual(expect.arrayContaining([...previous, coins]));
    expect(loaded).toMatchObject({ newer: { plans: 0, entries: 0 }, newerTombstones: 0, quarantined: 0 });
    expect(await raw('entries')).toStrictEqual(before);
  });

  it('a build at entries v2 leaves a v3 held row unread, counts it as newer and never writes over it, its tombstone included', async () => {
    const plan = aPlan();
    const kept = anEntry();
    const live = held();
    const gone = held({ deletedAt: NOW, updatedAt: NOW });
    await open().write({ plan, entries: [kept, live, gone] });
    const before = await dump();

    const previous = open({ rowVersions: ENTRIES_V2_BUILD });
    expect(await previous.load()).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      plan,
      entries: [kept],
      newer: { plans: 0, entries: 1 },
      newerTombstones: 1,
    });
    expect(await dump()).toStrictEqual(before);

    // Even an entry of the same ids reaching it (by sync) leaves both rows as this build wrote them.
    const later = instant('2026-10-17T10:00:00.000Z');
    const asExtra = { kind: 'extra' as const, amount: '10' as Money, updatedAt: later };
    await previous.write({
      entries: [
        { ...live, ...asExtra },
        { ...gone, ...asExtra, deletedAt: null },
      ],
    });
    await previous.update(() => ({ entries: [{ ...live, ...asExtra }] }));
    expect(await dump()).toStrictEqual(before);
  });

  it('a build at entries v2 reads every non-held row this build writes', async () => {
    const plan = aPlan();
    const entries = others();
    await open().write({ plan, entries });
    const before = await dump();

    const loaded = await open({ rowVersions: ENTRIES_V2_BUILD }).load();

    expect(loaded.entries).toHaveLength(entries.length);
    expect(loaded.entries).toEqual(expect.arrayContaining(entries));
    expect(loaded).toMatchObject({ plan, newer: { plans: 0, entries: 0 }, newerTombstones: 0, quarantined: 0 });
    expect(await dump()).toStrictEqual(before);
  });
});

describe('idb plan store: entries v4, moves (docs/DOMAIN.md §2.2, docs/RELEASE.md rollback)', () => {
  const others = () => [
    anEntry(),
    anEntry({ kind: 'lump', slot: null }),
    anEntry({ kind: 'extra', slot: null }),
    anEntry({ kind: 'sell', slot: null }),
    anEntry({ kind: 'extra', slot: null, deletedAt: NOW, updatedAt: NOW }),
  ];
  const held = () => anEntry({ kind: 'held', slot: null, fee: null, amount: null, date: date('2025-03-01') });
  const versionsById = async () =>
    Object.fromEntries(
      ((await raw('entries')) as { id: string; schemaVersion: number }[]).map((row) => [row.id, row.schemaVersion]),
    );

  it('writes a move at schemaVersion 4, held at 3, every other kind at 2', async () => {
    const moves = [aMove(), aMove({ deletedAt: NOW, updatedAt: NOW })];
    const coins = held();
    const rest = others();
    await open().write({ plan: aPlan(), entries: [...moves, coins, ...rest] });

    expect(await versionsById()).toStrictEqual(
      Object.fromEntries([
        ...moves.map((entry) => [entry.id, 4]),
        [coins.id, 3],
        ...rest.map((entry) => [entry.id, 2]),
      ]),
    );
  });

  it('reads entries v2 and v3 rows forward under entries v4', async () => {
    const plan = aPlan();
    const store = open();
    await store.write({ plan, entries: [] });
    const previous = [...others(), held()];
    for (const entry of previous) {
      const { updatedAt, deletedAt } = entry;
      const stamps = { updatedAt, deletedAt, deviceId: LOCAL_DEVICE_ID, encVersion: 0, planId: plan.id };
      const schemaVersion = entry.kind === 'held' ? 3 : 2;
      await put('entries', { id: entry.id, payload: entry, ...stamps, schemaVersion });
    }
    const move = aMove();
    await store.write({ entries: [move] });
    const before = await raw('entries');

    const loaded = await open().load();

    expect(ROW_SCHEMA_VERSIONS.entries).toBe(4);
    expect(loaded.entries).toHaveLength(previous.length + 1);
    expect(loaded.entries).toEqual(expect.arrayContaining([...previous, move]));
    expect(loaded).toMatchObject({ newer: { plans: 0, entries: 0 }, newerTombstones: 0, quarantined: 0 });
    expect(await raw('entries')).toStrictEqual(before);
  });

  it('a build at entries v3 leaves a v4 move row unread, counts it as newer and never writes over it, its tombstone included', async () => {
    const plan = aPlan();
    const kept = anEntry();
    const coins = held();
    const live = aMove();
    const gone = aMove({ deletedAt: NOW, updatedAt: NOW });
    await open().write({ plan, entries: [kept, coins, live, gone] });
    const before = await dump();

    const previous = open({ rowVersions: PREVIOUS_BUILD });
    const loaded = await previous.load();
    expect(loaded).toStrictEqual({
      ...EMPTY_SNAPSHOT,
      plan,
      entries: expect.arrayContaining([kept, coins]),
      newer: { plans: 0, entries: 1 },
      newerTombstones: 1,
    });
    expect(loaded.entries).toHaveLength(2);
    expect(await dump()).toStrictEqual(before);

    // Even an entry of the same ids reaching it (by sync) leaves both rows as this build wrote them.
    const later = instant('2026-10-17T10:00:00.000Z');
    const { to: _to, received: _received, ...plain } = live;
    const asExtra = { ...plain, kind: 'extra' as const, amount: '10' as Money, updatedAt: later };
    await previous.write({ entries: [asExtra, { ...asExtra, id: gone.id }] });
    await previous.update(() => ({ entries: [asExtra] }));
    expect(await dump()).toStrictEqual(before);
  });

  it('a build at entries v3 reads every non-move row this build writes, none carrying `to` or `received`', async () => {
    const plan = aPlan();
    const entries = [...others(), held()];
    await open().write({ plan, entries });
    const before = await dump();
    const payloads = ((await raw('entries')) as { payload: object }[]).map((row) => row.payload);
    expect(payloads.filter((payload) => 'to' in payload || 'received' in payload)).toEqual([]);

    const loaded = await open({ rowVersions: PREVIOUS_BUILD }).load();

    expect(loaded.entries).toHaveLength(entries.length);
    expect(loaded.entries).toEqual(expect.arrayContaining(entries));
    expect(loaded).toMatchObject({ plan, newer: { plans: 0, entries: 0 }, newerTombstones: 0, quarantined: 0 });
    expect(await dump()).toStrictEqual(before);
  });
});

describe('idb plan store: the previous build’s real writes (docs/RELEASE.md, rollback)', () => {
  const acknowledged = () => aPlan({ riskAcknowledgedAt: instant('2026-10-17T08:30:00.000Z'), riskWordingVersion: 1 });
  /** Every kind, a held entry and a tombstone among them. */
  const everyKind = () => [
    anEntry(),
    anEntry({ kind: 'lump', slot: null }),
    anEntry({ kind: 'extra', slot: null }),
    anEntry({ kind: 'sell', slot: null }),
    anEntry({ kind: 'held', slot: null, fee: null, amount: null, date: date('2025-03-01') }),
    anEntry({ kind: 'extra', slot: null, deletedAt: NOW, updatedAt: NOW }),
  ];
  const entryVersions = async () =>
    ((await raw('entries')) as { schemaVersion: number }[]).map((row) => row.schemaVersion).sort();
  const readsAll = (loaded: Awaited<ReturnType<IdbPlanStore['load']>>, plan: Plan, entries: readonly Entry[]) => {
    expect(loaded.plan).toStrictEqual(plan);
    expect(loaded.entries).toHaveLength(entries.length);
    expect(loaded.entries).toEqual(expect.arrayContaining([...entries]));
    expect(loaded).toMatchObject({ newer: { plans: 0, entries: 0 }, newerTombstones: 0, quarantined: 0 });
  };

  it('a build writes no entry row above its own entries version', async () => {
    const entries = everyKind();
    await open({ rowVersions: ENTRIES_V2_BUILD }).write({ plan: aPlan(), entries });
    expect(await entryVersions()).toEqual([2, 2, 2, 2, 2, 2]);
    await open({ rowVersions: PREVIOUS_BUILD }).write({ entries });
    expect(await entryVersions()).toEqual([2, 2, 2, 2, 2, 3]);
  });

  it('forward: this build reads every row the previous build writes, and rewrites none on load', async () => {
    const plan = acknowledged();
    const entries = everyKind();
    await open({ rowVersions: PREVIOUS_BUILD }).write({ plan, entries });
    const before = await dump();

    readsAll(await open().load(), plan, entries);
    expect(await dump()).toStrictEqual(before);
  });

  it('rollback: the previous build reads the v2 and v3 rows this build writes, and this build reads its write', async () => {
    const plan = acknowledged();
    const entries = everyKind();
    await open().write({ plan, entries });
    expect(await raw('plans')).toStrictEqual([expect.objectContaining({ schemaVersion: 3 })]);
    expect(await entryVersions()).toEqual([2, 2, 2, 2, 2, 3]);
    const before = await dump();

    const previous = open({ rowVersions: PREVIOUS_BUILD });
    readsAll(await previous.load(), plan, entries);
    expect(await dump()).toStrictEqual(before);
    const [, , , , held] = entries;
    if (held === undefined) throw new Error('a held entry');
    const edited = { ...held, note: 'A gift.', updatedAt: instant('2026-10-17T10:00:00.000Z') };
    await previous.write({ entries: [edited] });
    expect((await open().load()).entries).toContainEqual(edited);
  });
});

describe('idb plan store: the row versions this build may write (docs/RELEASE.md, Versioning)', () => {
  const carried =
    'docs/RELEASE.md, Versioning: the newer-version screen ships in a release before any release writes plans above v3, entries above v4 or encVersion above 0';

  it('reads plans at v4 and writes v4 only for a language other than English, pt-PT approved; entries at v4 at most, in plain text', async () => {
    expect(ROW_SCHEMA_VERSIONS, carried).toEqual({ plans: 4, entries: 4 });
    expect(RISK_WORDING_LANGUAGES, carried).toEqual(['en', 'pt-PT']);
    const plan = aPlan({ riskAcknowledgedAt: instant('2026-10-17T08:30:00.000Z'), riskWordingVersion: 1 });
    await open().write({ plan, entries: [anEntry()] });
    const rows = [...(await raw('plans')), ...(await raw('entries'))] as { encVersion: number }[];
    expect(
      rows.map((row) => row.encVersion),
      carried,
    ).toEqual([0, 0]);
  });
});

describe('idb plan store: the rows a prototype import writes (docs/DOMAIN.md §7)', () => {
  const imported = () => {
    const ids = twoCoins.state.purchases.map(
      (_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}` as EntityId,
    );
    const planId = '00000000-0000-4000-8000-100000000000' as EntityId;
    const input = { planId, country: 'PT', countryRuleVersion: 1, ids, now: NOW, today: date('2026-10-17') };
    const read = importPrototype(twoCoins.state, input);
    if (!read.ok) throw new Error('the golden file imports');
    return read.value;
  };

  it('reads the plan, entries and preferences back in this build and in the previous build’s row versions', async () => {
    const { plan, entries, prefs } = imported();
    expect(entries.every((entry) => entry.source === 'import-prototype')).toBe(true);
    await open().write({ plan, entries, prefs: { ...DEFAULT_PREFS, ...prefs } });
    const loaded = await open().load();
    expect(loaded.plan).toStrictEqual(plan);
    expect(loaded.entries).toHaveLength(entries.length);
    expect(loaded.entries).toEqual(expect.arrayContaining([...entries]));
    expect(loaded.prefs).toMatchObject(prefs);

    expect(await open({ rowVersions: PREVIOUS_BUILD }).load()).toStrictEqual(loaded);
    expect((await raw('meta')).filter(Array.isArray)).toEqual([]);
  });
});

describe('idb plan store: device id, wipe, connection', () => {
  it('gives the local device id and stores nothing, before and after a write', async () => {
    const store = open();
    expect(await store.deviceId()).toBe(LOCAL_DEVICE_ID);
    await store.write({ plan: aPlan(), entries: [anEntry()] });
    expect(await store.deviceId()).toBe(LOCAL_DEVICE_ID);
    expect(await raw('meta')).toStrictEqual([]);
  });

  it('deletes a device id an older build kept in meta at the next open, an unreadable one too', async () => {
    await open().load();
    await put('meta', 42, 'deviceId');
    const store = open();
    expect(await store.deviceId()).toBe(LOCAL_DEVICE_ID);
    expect((await store.load()).quarantined).toBe(0);
    expect(await raw('meta')).toStrictEqual([]);
  });

  it('removes everything on "Delete everything", the device id included', async () => {
    const store = open();
    await store.write({ plan: aPlan(), entries: [anEntry()], prefs, prices });
    await store.history.put({ coin: 'BTC' as CoinId, currency: 'EUR', closes: [], fetchedAt: NOW });
    await store.wipe();
    expect(await store.load()).toEqual(EMPTY_SNAPSHOT);
    for (const name of ['plans', 'entries', 'prefs', 'prices', 'history', 'outbox', 'meta'] as const) {
      expect(await raw(name)).toEqual([]);
    }
    expect(await open().deviceId()).toBe(LOCAL_DEVICE_ID);
  });

  it('gives back every row byte for byte when "Delete everything" is undone, set-aside and later rows included', async () => {
    const store = open();
    const [kept, later, broken] = [anEntry(), anEntry(), anEntry()];
    await store.write({ plan: aPlan(), entries: [kept, later, broken], prefs, prices, changedAt: NOW });
    await store.history.put({ coin: 'BTC' as CoinId, currency: 'EUR', closes: [], fetchedAt: NOW });
    const rows = (await raw('entries')) as Record<string, unknown>[];
    const row = (id: EntityId) => rows.find((candidate) => candidate.id === id) as Record<string, unknown>;
    await put('entries', { ...row(later.id), schemaVersion: 5, keyId: 'k1' });
    await put('entries', { ...row(broken.id), payload: kept });
    expect((await store.load()).quarantined).toBe(1);
    const before = await dump();

    const wiped = await store.wipe();
    for (const name of STORE_NAMES) expect(await raw(name)).toEqual([]);
    expect(await store.restore(wiped)).toBe(true);
    expect(await dump()).toStrictEqual(before);
    expect((await store.load()).entries).toStrictEqual([kept]);
    // Undone once, the plan is back: a second undo of the same rows finds it and writes nothing.
    expect(await store.restore(wiped)).toBe(false);
    expect(await dump()).toStrictEqual(before);
  });

  it('refuses the undo, writing nothing, once another tab has stored a plan or a live entry', async () => {
    for (const started of [{ plan: aPlan() }, { entries: [anEntry()] }]) {
      globalThis.indexedDB = new IDBFactory();
      const store = open();
      await store.write({ plan: aPlan(), entries: [anEntry()], prefs });
      const wiped = await store.wipe();
      const other = open();
      await other.write(started);
      const before = await dump();
      expect(await store.restore(wiped)).toBe(false);
      expect(await dump()).toStrictEqual(before);
      await Promise.all([store.close(), other.close()]);
    }
  });

  // The toast's undo stays clickable over the newer-version screen, so a second live plan must not come back.
  it('restore after a wipe refuses beside a newer plan whose deletedAt is not an instant', async () => {
    const store = open();
    await store.write({ plan: aPlan(), entries: [anEntry()], prefs });
    const [row] = (await raw('plans')) as Record<string, unknown>[];
    const wiped = await store.wipe();
    const payload = { shape: 'unknown here' };
    await put('plans', { ...row, id: aPlan().id, schemaVersion: 5, payload, deletedAt: 'garbage' });
    const before = await dump();

    expect(await store.restore(wiped)).toBe(false);
    expect(await dump()).toStrictEqual(before);
  });

  it('restores over what is not a plan or a live entry: preferences, prices and deleted entries', async () => {
    const store = open();
    const plan = aPlan();
    await store.write({ plan, entries: [anEntry()], prefs: DEFAULT_PREFS });
    const wiped = await store.wipe();
    const deleted = { ...anEntry(), deletedAt: NOW, updatedAt: NOW };
    await open().write({ entries: [deleted], prefs, prices });
    expect(await store.restore(wiped)).toBe(true);
    const restored = await store.load();
    expect(restored.plan).toStrictEqual(plan);
    expect(restored.prefs).toStrictEqual(DEFAULT_PREFS);
    expect(restored.prices).toStrictEqual(prices);
    expect(restored.entries).toContainEqual(deleted);
  });

  it('opens the database again after the browser closes it, or after close()', async () => {
    const openRequests = vi.spyOn(indexedDB, 'open');
    const store = open();
    await store.load();
    const request = openRequests.mock.results[0]?.value as IDBOpenDBRequest;
    forceCloseDatabase(request.result as never);
    await store.write({ entries: [anEntry()] });
    await store.close();
    expect((await store.load()).entries).toHaveLength(1);
    expect(openRequests).toHaveBeenCalledTimes(3);
  });

  it('fails, and fails again on the next call, while a newer version holds the database', async () => {
    const store = open();
    await store.load();
    const newer = await openDB(DATABASE_NAME, 2);
    await expect(store.load()).rejects.toThrow();
    await expect(store.load()).rejects.toThrow();
    newer.close();
  });

  it('closes quietly while an open that will fail is under way', async () => {
    const failing = () => Promise.reject(new Error('cannot upgrade'));
    const store = open({ migrations: [failing] });
    const loading = store.load();
    await store.close();
    await expect(loading).rejects.toThrow('cannot upgrade');
  });
});

describe('idb plan store: last prices (ADR-0019 readings, ADR-0036)', () => {
  const at = (fetchedAt: string): PricesState => ({ ...prices, fetchedAt: instant(fetchedAt) });

  it('serves live prices fetched less than 24 hours ago, then deletes them at the next load', async () => {
    const store = open();
    await store.write({ prices: at('2026-10-16T09:00:00.001Z') });
    expect((await store.load()).prices).toStrictEqual(at('2026-10-16T09:00:00.001Z'));
    await store.write({ prices: at('2026-10-16T09:00:00.000Z') });
    expect((await store.load()).prices).toBeNull();
    expect(await raw('prices')).toEqual([]);
    expect((await store.load()).quarantined).toBe(0);
  });

  it('deletes live prices whose fetch time is after now (the device clock went back)', async () => {
    const store = open();
    await store.write({ prices: at('2026-10-17T09:00:00.001Z') });
    expect((await store.load()).prices).toBeNull();
    expect(await raw('prices')).toEqual([]);
  });

  it('deletes live prices whose data is 24 hours old, however recently a cache handed them over', async () => {
    // The route's last good copy or the service worker's can be old when it arrives (ADR-0036).
    const store = open();
    const old = (dataAt: string): PricesState => ({
      ...at('2026-10-17T08:59:00.000Z'),
      snapshot: { ...prices.snapshot, at: instant(dataAt) },
    });
    await store.write({ prices: old('2026-10-16T09:00:00.001Z') });
    expect((await store.load()).prices).toStrictEqual(old('2026-10-16T09:00:00.001Z'));
    // A time a little after now is the server's clock ahead of the device's, not a reason to delete.
    await store.write({ prices: old('2026-10-17T09:00:05.000Z') });
    expect((await store.load()).prices).toStrictEqual(old('2026-10-17T09:00:05.000Z'));
    await store.write({ prices: old('2026-10-16T09:00:00.000Z') });
    expect((await store.load()).prices).toBeNull();
    await store.write({ prices: old('2026-10-16T03:00:00.000Z') });
    expect((await store.load()).prices).toBeNull();
    expect(await raw('prices')).toEqual([]);
  });

  describe('the snapshot names its coins (docs/DOMAIN.md §3.11, docs/RELEASE.md rollback)', () => {
    const named: PricesState = {
      ...prices,
      snapshot: { ...prices.snapshot, geckoIds: { BTC: 'bitcoin' } as PriceSnapshot['geckoIds'] & object },
    };
    /** b28b20b54's PriceSnapshotSchema and PricesReadSchema, frozen: the build before `geckoIds`. */
    const PreviousSnapshotSchema = z.strictObject({
      at: InstantSchema,
      prices: z.record(CoinIdSchema, z.partialRecord(CurrencyCodeSchema, PriceSchema)),
      change24h: z.exactOptional(z.record(CoinIdSchema, PercentSchema)),
    });
    const PreviousPricesReadSchema = z.object({
      snapshot: z.object(PreviousSnapshotSchema.shape),
      currency: CurrencyCodeSchema,
      fetchedAt: InstantSchema,
      stale: z.boolean(),
      source: z.enum(['live', 'manual']),
    });

    it('forward: reads a price record without geckoIds, as b28b20b54 writes it', async () => {
      await open().load(); // creates the database
      await put('prices', prices, 'latest');
      expect(await open().load()).toStrictEqual({ ...EMPTY_SNAPSHOT, prices });
    });

    it("rollback: b28b20b54's PricesReadSchema (frozen) reads the record this build writes and drops geckoIds", async () => {
      await open().write({ prices: named });
      const [stored] = await raw('prices');
      expect(stored).toEqual(named);
      expect(PreviousPricesReadSchema.parse(stored)).toStrictEqual(prices);
      expect((await open().load()).prices).toStrictEqual(named);
    });
  });

  it('keeps prices typed by hand however old they are', async () => {
    const store = open();
    const typed: PricesState = { ...at('2026-09-01T10:00:00.000Z'), source: 'manual' };
    await store.write({ prices: typed });
    expect((await store.load()).prices).toStrictEqual(typed);
  });
});

describe('idb plan store: history cache (ADR-0036)', () => {
  const closes = [
    [date('2026-10-15'), '60000'],
    [date('2026-10-16'), '61000'],
  ] as PriceHistory;
  const cached: CachedHistory = { coin: 'BTC' as CoinId, currency: 'EUR', closes, fetchedAt: NOW };
  /** Closes are kept only beside a live plan, so each test stores one first. */
  async function withPlan(): Promise<IdbPlanStore> {
    const store = open();
    await store.write({ plan: aPlan() });
    return store;
  }

  it('serves closes for less than 24 hours, then deletes them', async () => {
    const store = await withPlan();
    await store.history.put(cached);
    expect(await store.history.get(cached.coin, 'EUR', NOW)).toStrictEqual(cached);
    expect(await store.history.get(cached.coin, 'USD', NOW)).toBeNull();
    expect(await store.history.get(cached.coin, 'EUR', instant('2026-10-18T08:59:59.999Z'))).toStrictEqual(cached);
    expect(await store.history.get(cached.coin, 'EUR', instant('2026-10-18T09:00:00.000Z'))).toBeNull();
    expect(await raw('history')).toEqual([]);
  });

  it('stores nothing from a fetch that resolves after "Delete everything" or with no live plan', async () => {
    const store = await withPlan();
    // The Portfolio chart's fetch began while the plan was there; the wipe landed before its put.
    await store.wipe();
    await store.history.put(cached);
    expect(await raw('history')).toEqual([]);
    const plan = aPlan();
    await store.write({ plan });
    await store.write({ plan: null });
    await store.history.put(cached);
    expect(await raw('history')).toEqual([]);
  });

  it('deletes a copy that no longer reads instead of serving or keeping it', async () => {
    const store = await withPlan();
    await store.history.put(cached);
    await put('history', { ...cached, closes: 'nope' });
    expect(await store.history.get(cached.coin, 'EUR', NOW)).toBeNull();
    expect(await raw('history')).toEqual([]);
    expect((await store.load()).quarantined).toBe(0);
  });

  it('sweeps expired and unreadable copies at every load', async () => {
    const store = await withPlan();
    await store.history.put(cached);
    await store.history.put({ ...cached, currency: 'USD', fetchedAt: instant('2026-10-16T08:00:00.000Z') });
    await put('history', { coin: 'ETH', currency: 'EUR', closes: 'nope', fetchedAt: NOW });
    await store.load();
    expect(await raw('history')).toStrictEqual([cached]);
  });

  it('refuses closes that are not in ascending date order', async () => {
    const reversed = [...closes].reverse() as PriceHistory;
    await expect(open().history.put({ ...cached, closes: reversed })).rejects.toThrow(/invalid price history/);
  });
});

describe('idb plan store: prices at ten significant figures (docs/DOMAIN.md §3.6, docs/RELEASE.md rollback)', () => {
  // The route keeps ten significant figures of a price under 0.1 from b28b20b54's successor on; no record's
  // shape changes, so b28b20b54's reads are frozen here as they stood (a price is a plain decimal string).
  const frozenPrice = z.string().check(z.regex(/^-?(0|[1-9]\d*)(\.\d+)?$/));
  const frozenCoin = z.string().check(z.regex(/^[A-Z0-9.$-]{1,12}$/));
  const frozenCurrency = z.enum(['EUR', 'USD', 'GBP', 'CHF']);
  const frozenSnapshot = z.object({
    at: InstantSchema,
    prices: z.record(frozenCoin, z.partialRecord(frozenCurrency, frozenPrice)),
    change24h: z.exactOptional(z.record(frozenCoin, frozenPrice)),
  });
  /** b28b20b54's PricesReadSchema (idb-store.ts): the record and its snapshot read without strictness. */
  const PreviousBuildPricesReadSchema = z.object({
    snapshot: frozenSnapshot,
    currency: frozenCurrency,
    fetchedAt: InstantSchema,
    stale: z.boolean(),
    source: z.enum(['live', 'manual']),
  });
  /** b28b20b54's CachedHistorySchema (lib/ports). */
  const PreviousBuildCachedHistorySchema = z.strictObject({
    coin: frozenCoin,
    currency: frozenCurrency,
    closes: z.array(z.tuple([CalendarDateSchema, frozenPrice])),
    fetchedAt: InstantSchema,
  });
  const withPrice = (value: string): PricesState => ({
    ...prices,
    snapshot: { ...prices.snapshot, prices: { BTT: { EUR: value as Price } } as PriceSnapshot['prices'] },
  });
  const history = (value: string): CachedHistory => ({
    coin: 'BTT' as CoinId,
    currency: 'EUR',
    closes: [[date('2026-10-16'), value as Price]] as PriceHistory,
    fetchedAt: NOW,
  });

  it('forward: a price record and a history copy stored at ten decimals by b28b20b54 read back unchanged', async () => {
    const store = open();
    await store.write({ plan: aPlan() });
    await put('prices', withPrice('0.0000003123'), 'latest');
    await put('history', history('0.0000003123'));
    expect((await store.load()).prices).toStrictEqual(withPrice('0.0000003123'));
    expect(await store.history.get('BTT' as CoinId, 'EUR', NOW)).toStrictEqual(history('0.0000003123'));
  });

  it("rollback: b28b20b54's PricesReadSchema and CachedHistorySchema (frozen copies, as at :478-479) read 0.0000003123456789 unchanged", async () => {
    const store = open();
    await store.write({ plan: aPlan(), prices: withPrice('0.0000003123456789') });
    await store.history.put(history('0.0000003123456789'));
    const [storedPrices] = await raw('prices');
    const [storedHistory] = await raw('history');
    expect(PreviousBuildPricesReadSchema.parse(storedPrices)).toStrictEqual(withPrice('0.0000003123456789'));
    expect(PreviousBuildCachedHistorySchema.parse(storedHistory)).toStrictEqual(history('0.0000003123456789'));
  });
});
