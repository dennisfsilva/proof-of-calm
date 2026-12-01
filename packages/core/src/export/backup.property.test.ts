import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { anEntry, aPlan, date, id, instant, month, split } from '../../test/builders';
import { compareInstants, epochDay, instantFromEpochMs } from '../dates/calendar';
import { MINOR_UNITS } from '../money/currency';
import type { Coin } from '../schema/coin';
import type { Entry } from '../schema/entry';
import type { CoinId } from '../schema/ids';
import type { Plan, Skip } from '../schema/plan';
import { applyImport, type CoinList, exportBackup } from './backup';

const now = instant('2026-10-17T08:00:00Z');
const deletedAt = instant('2026-03-01T10:00:00Z');
const CURRENCIES = Object.keys(MINOR_UNITS) as (keyof typeof MINOR_UNITS)[];

// Each entry is on the device (live or deleted there), in the file (live or a tombstone there), or both.
// Each is a monthly buy of one of four months, or an extra buy with none; a monthly buy may be moved here to
// another month after the export (an edit on this device), so one id holds a different month on each side.
const MONTHS = ['2026-01', '2026-02', '2026-03', '2026-04'] as const;
const placed = {
  onDevice: fc.boolean(),
  deletedHere: fc.boolean(),
  inFile: fc.boolean(),
  deletedInFile: fc.boolean(),
  month: fc.option(fc.constantFrom(...MONTHS)),
};
const placement = fc.record({
  ...placed,
  movedHere: fc.option(fc.constantFrom(...MONTHS)),
  coin: fc.constantFrom('BTC', 'ETH'),
});
type Placement = {
  onDevice: boolean;
  deletedHere: boolean;
  inFile: boolean;
  deletedInFile: boolean;
  month: string | null;
  /** The month a monthly buy holds on this device; its `month` when absent or null. */
  movedHere?: string | null;
  /** BTC when absent. */
  coin?: string;
};

function scene(placements: readonly Placement[]) {
  const rows = placements.map((place) => {
    const coin = (place.coin ?? 'BTC') as CoinId;
    const entry =
      place.month === null ? anEntry({ kind: 'extra', slot: null, coin }) : anEntry({ slot: month(place.month), coin });
    return { place, entry };
  });
  const here = (place: Placement, entry: Entry) =>
    entry.kind === 'dca' && place.movedHere ? { ...entry, slot: month(place.movedHere) } : entry;
  const device = rows
    .filter(({ place }) => place.onDevice)
    .map(({ place, entry }) => (place.deletedHere ? { ...here(place, entry), deletedAt } : here(place, entry)));
  // Our export leaves tombstones out; a file written elsewhere may hold them, and the schema accepts them.
  const file = {
    ...exportBackup(aPlan(), [], now),
    entries: rows
      .filter(({ place }) => place.inFile)
      .map(({ place, entry }) => (place.deletedInFile ? { ...entry, deletedAt } : entry)),
  };
  return { device, file };
}

describe('applyImport add-missing properties (docs/DOMAIN.md §3.13, ADR-0019)', () => {
  it('never brings back an entry deleted on this device, adds no tombstone, and counts each live entry once', () => {
    fc.assert(
      fc.property(fc.array(placement, { maxLength: 30 }), (placements) => {
        const { device, file } = scene(placements);
        const result = applyImport({ plan: aPlan(), entries: device }, file, 'add-missing', now);
        const tombstoned = new Set(device.filter((entry) => entry.deletedAt !== null).map((entry) => entry.id));
        const live = result.entries.filter((entry) => entry.deletedAt === null);
        expect(live.filter((entry) => tombstoned.has(entry.id))).toEqual([]);
        const fileLive = file.entries.filter((entry) => entry.deletedAt === null);
        expect(result.added + result.skipped + result.deleted + result.taken).toBe(fileLive.length);
        expect(result.entries.slice(0, device.length)).toEqual(device);
        expect(result.entries.slice(device.length).every((entry) => entry.deletedAt === null)).toBe(true);
      }),
    );
  });

  it('adds a monthly buy only to a month neither this device’s own live monthly buys record nor this plan skips', () => {
    fc.assert(
      fc.property(fc.array(placement, { maxLength: 30 }), fc.subarray([...MONTHS]), (placements, skipped) => {
        const { device, file } = scene(placements);
        const skips = skipped.map((slot) => ({ id: id(), slot: month(slot), note: '', createdAt: now }));
        const result = applyImport({ plan: aPlan({ skips }), entries: device }, file, 'add-missing', now);
        const monthOf = (entries: readonly Entry[]) =>
          new Set(
            entries.filter((entry) => entry.deletedAt === null && entry.kind === 'dca').map((entry) => entry.slot),
          );
        // This device's own: the live entries the file does not hold live. A month they record is never recorded
        // twice; one recorded only by entries the file holds, at whichever month either side has them, is open to the
        // file's other monthly buys.
        const live = file.entries.filter((entry) => entry.deletedAt === null);
        const theirs = new Set(live.map((entry) => entry.id));
        const ownMonths = monthOf(device.filter((entry) => !theirs.has(entry.id)));
        const added = result.entries.slice(device.length);
        for (const slot of monthOf(added)) {
          expect(ownMonths.has(slot)).toBe(false);
          expect(skipped.some((skip) => skip === slot)).toBe(false);
        }
        const here = new Set(device.map((entry) => entry.id));
        const open = (slot: Entry['slot']) => !ownMonths.has(slot) && !skipped.some((skip) => skip === slot);
        const expected = file.entries.filter(
          (entry) => entry.deletedAt === null && !here.has(entry.id) && (entry.kind !== 'dca' || open(entry.slot)),
        );
        expect(added.map((entry) => entry.id)).toEqual(expected.map((entry) => entry.id));
        const fileLive = file.entries.filter((entry) => entry.deletedAt === null);
        expect(result.added + result.skipped + result.deleted + result.taken).toBe(fileLive.length);
      }),
    );
  });

  // A row of the whole file, stored here already (at another month when moved here) and held by the shorter export
  // (at another month when the file moved it after that export); two coins, so a month holds several of one coin.
  const row = fc.record({
    coin: fc.constantFrom('BTC', 'ETH'),
    month: fc.option(fc.constantFrom(...MONTHS), { freq: 4 }),
    here: fc.constantFrom('absent', 'absent', 'live', 'deleted'),
    movedHere: fc.option(fc.constantFrom(...MONTHS), { freq: 3 }),
    inShort: fc.boolean(),
    movedInFile: fc.option(fc.constantFrom(...MONTHS), { freq: 3 }),
  });
  const ownBuy = fc.record({ coin: fc.constantFrom('BTC', 'ETH'), month: fc.constantFrom(...MONTHS) });
  const buy = (coin: string, slot: string | null) =>
    slot === null
      ? anEntry({ kind: 'extra', slot: null, coin: coin as CoinId })
      : anEntry({ slot: month(slot), coin: coin as CoinId });
  it('a shorter export, then the whole file, holds what one import of the whole file holds, but for a buy it held elsewhere or a month it skips', () => {
    // A device with no plan holds no entries; each file's plan skips months it does not record, the shorter one's
    // perhaps a month the whole file records (the person undid that skip later and logged the month).
    const world = fc.record({
      rows: fc.array(row, { maxLength: 12 }),
      own: fc.array(ownBuy, { maxLength: 2 }),
      skips: fc.subarray([...MONTHS]),
      noPlan: fc.boolean(),
      shortSkips: fc.subarray([...MONTHS]),
      wholeSkips: fc.subarray([...MONTHS]),
    });
    fc.assert(
      fc.property(world, ({ rows, own, skips, noPlan, shortSkips, wholeSkips }) => {
        const placed = rows.map((r) => {
          const entry = buy(r.coin, r.month);
          const at = (to: string | null) =>
            entry.slot !== null && to !== null ? { ...entry, slot: month(to) } : entry;
          return { r, entry, here: at(r.movedHere), short: at(r.movedInFile) };
        });
        const device = noPlan
          ? []
          : [
              ...own.map((o) => buy(o.coin, o.month)),
              ...placed
                .filter((p) => p.r.here !== 'absent')
                .map((p) => (p.r.here === 'deleted' ? { ...p.here, deletedAt } : p.here)),
            ];
        // No plan skips a month its device records (actions/plan.ts, skipMonth); a skip both files hold is one id.
        const skipOf = new Map<string, Skip>(
          MONTHS.map((slot) => [slot, { id: id(), slot: month(slot), note: '', createdAt: now }]),
        );
        const skipping = (entries: readonly Entry[], slots: readonly string[]): Skip[] => {
          const recorded = new Set(entries.filter((e) => e.deletedAt === null && e.kind === 'dca').map((e) => e.slot));
          return slots.filter((slot) => !recorded.has(month(slot))).map((slot) => skipOf.get(slot) as Skip);
        };
        const start = { plan: noPlan ? null : aPlan({ skips: skipping(device, skips) }), entries: device };
        const wholeEntries = placed.map((p) => p.entry);
        const whole = exportBackup(aPlan({ skips: skipping(wholeEntries, wholeSkips) }), wholeEntries, now);
        const shortEntries = placed.filter((p) => p.r.inShort).map((p) => p.short);
        const shorter = exportBackup(aPlan({ skips: skipping(shortEntries, shortSkips) }), shortEntries, now);
        const first = applyImport(start, shorter, 'add-missing', now);
        const two = applyImport(first, whole, 'add-missing', now);
        const one = applyImport(start, whole, 'add-missing', now);
        const ids = (entries: readonly Entry[]) =>
          new Set(entries.filter((entry) => entry.deletedAt === null).map((entry) => entry.id));
        const [twice, once] = [ids(two.entries), ids(one.entries)];
        // Less only on a device that starts with no plan, when the shorter export brought a skip for a month the whole
        // file records with a monthly buy: the device took that skip with the shorter export's plan, the whole file
        // lacks it, and Add missing never changes the plan's skips. A device with a plan keeps its own skips, so no
        // skip comes in.
        const kept = new Set(whole.plan.skips.map((skip) => skip.id));
        const brought = new Set<Entry['slot']>(
          (start.plan === null ? first.plan.skips : []).filter((skip) => !kept.has(skip.id)).map((skip) => skip.slot),
        );
        const skippedThere = new Set(
          wholeEntries.filter((entry) => entry.kind === 'dca' && brought.has(entry.slot)).map((entry) => entry.id),
        );
        expect([...once].filter((each) => !twice.has(each) && !skippedThere.has(each))).toEqual([]);
        // More only for a monthly buy the shorter export brought at another month than the whole file, which one
        // import takes because its month there is this device's own or skipped: Add missing never deletes it.
        const elsewhere = new Set(
          placed.filter((p) => p.r.inShort && p.short.slot !== p.entry.slot).map((p) => p.entry.id),
        );
        expect([...twice].filter((each) => !once.has(each) && !elsewhere.has(each))).toEqual([]);
        for (const [state, file, result] of [
          [start, shorter, first],
          [first, whole, two],
        ] as const) {
          const theirs = new Set(file.entries.filter((entry) => entry.deletedAt === null).map((entry) => entry.id));
          const closed = new Set<string | null>([
            ...state.entries
              .filter((entry) => entry.deletedAt === null && entry.kind === 'dca' && !theirs.has(entry.id))
              .map((entry) => entry.slot),
            ...(state.plan?.skips ?? []).map((skip) => skip.slot),
          ]);
          const added = result.entries.slice(state.entries.length);
          expect(added.filter((entry) => entry.kind === 'dca' && closed.has(entry.slot))).toEqual([]);
          expect(result.added + result.skipped + result.deleted + result.taken).toBe(file.entries.length);
          const months = new Set(
            added
              .concat(state.entries)
              .filter((e) => e.deletedAt === null)
              .map((e) => e.slot),
          );
          expect(result.plan.skips.filter((skip) => months.has(skip.slot))).toEqual([]);
        }
      }),
      { numRuns: 300 },
    );
  });

  it('adds no entry and keeps the plan when the file’s pay currency differs from this plan’s (§2.1: never converted)', () => {
    const currencies = fc.constantFrom(...CURRENCIES);
    const pair = fc.tuple(currencies, currencies).filter(([here, there]) => here !== there);
    fc.assert(
      fc.property(fc.array(placement, { maxLength: 30 }), pair, (placements, [here, there]) => {
        const { device, file } = scene(placements);
        const current = aPlan({ payCurrency: here });
        const foreign = { ...file, plan: { ...file.plan, payCurrency: there } };
        const result = applyImport({ plan: current, entries: device }, foreign, 'add-missing', now);
        expect(result.refused).toEqual({ code: 'currency-mismatch', file: there, plan: here });
        expect(result.plan).toBe(current);
        expect(result.entries).toEqual(device);
        expect(result.added).toBe(0);
      }),
    );
  });
});

// Each of three tickers is in this plan, the file's plan and the coin list, or not, under one of three ids.
const TICKERS = ['BTC', 'LIT', 'ZZZ'] as const;
const geckoId = fc.option(fc.constantFrom('bitcoin', 'lighter', 'litentry'));
const reading = fc.record({ here: geckoId, there: geckoId, listed: geckoId });
const readings = fc.tuple(reading, reading, reading);
const coinPlacement = fc.record({ ...placed, coin: fc.constantFrom(...TICKERS) });
type Reading = { here: string | null; there: string | null; listed: string | null };

/** The plan, the file's plan and the list each reading's side gives: a coin per ticker with an id there. */
function sides(read: readonly Reading[]) {
  const coins = (pick: (one: Reading) => string | null): Coin[] =>
    read.flatMap((one, at) => {
      const gecko = pick(one);
      const coin = TICKERS[at] as CoinId;
      return gecko === null ? [] : [{ id: coin, name: coin, geckoId: gecko, decimals: 2 }];
    });
  const planOf = (own: Coin[]) => aPlan({ coins: own, split: split(Object.fromEntries(own.map((c) => [c.id, '0']))) });
  return {
    here: planOf(coins((one) => one.here)),
    there: planOf(coins((one) => one.there)),
    list: coins((one) => one.listed),
  };
}
/** The CoinGecko id a ticker reads as: the plan's coin under it, else the list's, else none. */
const readAs = (plan: Plan, list: CoinList, coin: CoinId) =>
  (plan.coins.find((own) => own.id === coin) ?? list.find((own) => own.id === coin))?.geckoId;

describe('applyImport add-missing, a coin’s identity (docs/DOMAIN.md §3.11, §3.13)', () => {
  it('counts each live entry of the file once, other included, and adds each under the id the file reads it by', () => {
    fc.assert(
      fc.property(fc.array(coinPlacement, { maxLength: 30 }), readings, (placements, read) => {
        const { device, file } = scene(placements);
        const { here, there, list } = sides(read);
        const result = applyImport({ plan: here, entries: device }, { ...file, plan: there }, 'add-missing', now, list);
        const other = result.other.reduce((sum, { count }) => sum + count, 0);
        const fileLive = file.entries.filter((entry) => entry.deletedAt === null);
        expect(result.added + result.skipped + result.deleted + result.taken + other).toBe(fileLive.length);
        // A coin the file reads by no id (off its plan and off the list) is added as before, under this plan's; so is
        // one this device's own live entry reads by no id (off this plan and off the list), which does not join.
        const theirIds = new Set(fileLive.map((entry) => entry.id));
        const unread = new Set(
          device
            .filter((entry) => entry.deletedAt === null && !theirIds.has(entry.id))
            .filter((entry) => readAs(here, list, entry.coin) === undefined)
            .map((entry) => entry.coin),
        );
        for (const entry of result.entries.slice(device.length)) {
          const theirs = readAs(there, list, entry.coin);
          const expected = unread.has(entry.coin) ? undefined : theirs;
          if (theirs !== undefined) expect(readAs(result.plan, list, entry.coin)).toBe(expected);
        }
      }),
    );
  });

  it('keeps the coin every live entry here reads as, unless the file holds that entry live', () => {
    fc.assert(
      fc.property(fc.array(coinPlacement, { maxLength: 30 }), readings, (placements, read) => {
        const { device, file } = scene(placements);
        const { here, there, list } = sides(read);
        const result = applyImport({ plan: here, entries: device }, { ...file, plan: there }, 'add-missing', now, list);
        const theirs = new Set(file.entries.filter((entry) => entry.deletedAt === null).map((entry) => entry.id));
        for (const entry of device.filter((row) => row.deletedAt === null && !theirs.has(row.id))) {
          expect(readAs(result.plan, list, entry.coin)).toBe(readAs(here, list, entry.coin));
        }
      }),
    );
  });

  // Monthly buys of a few months and extra buys: only this device's own monthly buys take a month (DOMAIN §3.13).
  const buy = ({ coin, month: slot }: { coin: string; month: string | null }) =>
    slot === null
      ? anEntry({ kind: 'extra', slot: null, coin: coin as CoinId })
      : anEntry({ slot: month(slot), coin: coin as CoinId });
  const bought = { coin: fc.constantFrom(...TICKERS), month: fc.option(fc.constantFrom(...MONTHS.slice(0, 2))) };
  const stored = fc.record({ ...bought, here: fc.boolean() });
  const ownBuy = fc.record(bought);
  const liveIds = (entries: readonly Entry[]) =>
    entries
      .filter((entry) => entry.deletedAt === null)
      .map((entry) => `${entry.id}:${entry.coin}`)
      .sort();
  it('a prefix export, then the whole file, ends as the whole file once', () => {
    fc.assert(
      fc.property(
        fc.array(stored, { maxLength: 12 }),
        fc.array(ownBuy, { maxLength: 2 }),
        fc.nat(),
        readings,
        (rows, own, cut, read) => {
          const { here, there, list } = sides(read);
          const whole = rows.map((row) => ({ ...row, entry: buy(row) }));
          const kept = whole.filter((row) => row.here).map((row) => row.entry);
          const device = { plan: here, entries: [...own.map(buy), ...kept] };
          const fileOf = (part: typeof whole) =>
            exportBackup(
              there,
              part.map((row) => row.entry),
              now,
            );
          const first = applyImport(device, fileOf(whole.slice(0, cut % (whole.length + 1))), 'add-missing', now, list);
          const two = applyImport(first, fileOf(whole), 'add-missing', now, list);
          const one = applyImport(device, fileOf(whole), 'add-missing', now, list);
          const shape = (result: typeof one) => ({
            refused: result.refused,
            coins: result.plan.coins.map((coin) => `${coin.id}:${coin.geckoId}`).sort(),
            live: liveIds(result.entries),
          });
          expect(shape(two)).toEqual(shape(one));
        },
      ),
      { numRuns: 200 },
    );
  });
});

describe('applyImport with no plan shown (docs/DOMAIN.md §3.13, ADR-0019)', () => {
  // A plan row set aside by the quarantine leaves no plan while live entries stay stored.
  it('never tombstones a live entry stored here, whatever the file holds, in either mode', () => {
    const modes = fc.constantFrom('replace' as const, 'add-missing' as const);
    fc.assert(
      fc.property(fc.array(placement, { maxLength: 30 }), modes, (placements, mode) => {
        const { device, file } = scene(placements);
        const result = applyImport({ plan: null, entries: device }, file, mode, now);
        const after = new Map(result.entries.map((entry) => [entry.id, entry]));
        for (const entry of device.filter((row) => row.deletedAt === null)) {
          expect(after.get(entry.id)?.deletedAt).toBeNull();
        }
        expect(result.plan).toEqual({ ...file.plan, updatedAt: now });
      }),
    );
  });

  // Each month: a monthly buy on the device, in the file, or the same one in both, live or deleted on each side; the
  // file skips the month only when it records none there, as its own export would.
  const side = fc.constantFrom('none', 'live', 'deleted');
  const monthScene = fc.record({ device: side, file: side, same: fc.boolean(), skipped: fc.boolean() });
  it('never leaves a month both recorded and skipped, nor recorded twice, whatever the file skips, in either mode', () => {
    const modes = fc.constantFrom('replace' as const, 'add-missing' as const);
    const scenes = fc.array(monthScene, { minLength: MONTHS.length, maxLength: MONTHS.length });
    fc.assert(
      fc.property(scenes, modes, (scenes, mode) => {
        const device: Entry[] = [];
        const entries: Entry[] = [];
        const skips: Skip[] = [];
        for (const [index, place] of scenes.entries()) {
          const slot = month(MONTHS[index] ?? '2026-01');
          const here = anEntry({ slot });
          const there = place.same ? here : anEntry({ slot });
          if (place.device !== 'none') device.push(place.device === 'deleted' ? { ...here, deletedAt } : here);
          if (place.file !== 'none') entries.push(place.file === 'deleted' ? { ...there, deletedAt } : there);
          if (place.skipped && place.file !== 'live') skips.push({ id: id(), slot, note: '', createdAt: now });
        }
        const file = { ...exportBackup(aPlan({ skips }), [], now), entries };
        const result = applyImport({ plan: null, entries: device }, file, mode, now);
        const recorded = result.entries.filter((entry) => entry.deletedAt === null).map((entry) => entry.slot);
        expect(new Set(recorded).size).toBe(recorded.length);
        expect(result.plan?.skips.filter((skip) => recorded.includes(skip.slot))).toEqual([]);
      }),
    );
  });
});

// Instants within three days of the fixed `deletedAt`, so the clock lands before, on and after the stored stamps.
const MARCH = epochDay(date('2026-03-01')) * 86_400_000;
const around = fc.integer({ min: MARCH - 259_200_000, max: MARCH + 259_200_000 }).map(instantFromEpochMs);

describe('applyImport replace properties (docs/DOMAIN.md §3.13, ADR-0021)', () => {
  it('for any clock, stamps every row it writes strictly later than the row as stored', () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(placement, around), { maxLength: 30 }), around, (rows, clock) => {
        const { device, file } = scene(rows.map(([place]) => place));
        const stamps = rows.filter(([place]) => place.onDevice).map(([, stamp]) => stamp);
        const stored = device.map((entry, index) => ({ ...entry, updatedAt: stamps[index] ?? entry.updatedAt }));
        const result = applyImport({ plan: aPlan(), entries: stored }, file, 'replace', clock);
        const before = new Map(stored.map((entry) => [entry.id, entry]));
        for (const entry of result.entries) {
          const previous = before.get(entry.id);
          if (previous !== undefined) expect(compareInstants(entry.updatedAt, previous.updatedAt)).toBe(1);
          if (previous?.deletedAt) expect(compareInstants(entry.updatedAt, previous.deletedAt)).toBe(1);
          expect(compareInstants(entry.updatedAt, clock)).toBeGreaterThanOrEqual(0);
        }
      }),
    );
  });
});
