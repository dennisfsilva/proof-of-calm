// The data section's two imports (docs/DOMAIN.md §3.13): a JSON backup and a file from the DCA plan page (§7), each
// applied by the core to what the device holds in one write of the domain store's queue, refused while rows from a
// newer version exist or when the turn finds other than the screen showed (./import-guard). Spread into `dataActions`.

import type { ProfileCode } from '@proofofcalm/content';
import {
  applyImport,
  type BackupFile,
  type CalendarDate,
  type CoinId,
  EntityIdSchema,
  type Entry,
  exportBackup,
  type ImportMode,
  type ImportNote,
  type ImportResult,
  type Instant,
  importPrototype,
  type Plan,
} from '@proofofcalm/core';
import type { Snapshot } from '../../lib/ports';
import type { Services } from '../../lib/services';
import { type DataRefusal, type ImportShown, prototypeCurrency, turnRefusal } from './import-guard';
import { importedPrefs } from './model/import';

/**
 * What an import did: a plan replaced, a plan taken onto a device without one, or entries added; or why it applied
 * nothing and wrote nothing (Add missing from a file in another pay currency, or more entries than a plan holds,
 * docs/DOMAIN.md §3.13, or rows from a newer version on this device).
 */
export type ImportOutcome =
  | { readonly kind: 'replaced' | 'imported' | 'added'; readonly result: ImportResult }
  | { readonly kind: 'refused'; readonly refusal: DataRefusal };
/**
 * A note of the report as Settings words it: the core's, two with the value of the plan taken that their words
 * name, and the purchases Add missing stored of a coin this plan does not list.
 */
export type ReportNote =
  | Exclude<ImportNote, { readonly code: 'last-buy-defaulted' | 'buy-day-clamped' }>
  | { readonly code: 'last-buy-defaulted'; readonly date: CalendarDate }
  | { readonly code: 'buy-day-clamped'; readonly day: number }
  | { readonly code: 'coin-not-in-plan'; readonly coin: CoinId; readonly count: number };
/** A prototype import's outcome with the report of what it adjusted, or the issues of a plan it cannot take. */
export type PrototypeOutcome =
  | (ImportOutcome & { readonly report: readonly ReportNote[] })
  | { readonly kind: 'invalid'; readonly issues: readonly string[] };

export type ImportActions = {
  /** Applies the file to what the device holds in one write; `changed` when the turn finds other than `shown`. */
  importBackup(file: BackupFile, mode: ImportMode, shown: ImportShown): Promise<ImportOutcome>;
  /**
   * Imports an export of the DCA plan page (docs/DOMAIN.md §7) as a backup is imported. The plan's country
   * when a plan exists, else `country`, confirmed by the person (ADR-0014): the import never guesses one.
   */
  importPrototype(
    json: unknown,
    mode: ImportMode,
    country: ProfileCode | null,
    shown: ImportShown,
  ): Promise<PrototypeOutcome>;
};

/**
 * The snapshot and the moment in its turn in the queue: an empty write stores nothing and tells no other
 * tab. A write queued behind it stamps a later `changedAt` than this moment (docs/DOMAIN.md §3.11).
 */
export async function current(services: Services): Promise<{ snapshot: Snapshot; now: Instant }> {
  let read: { snapshot: Snapshot; now: Instant } | null = null;
  await services.domain.write((snapshot) => {
    read = { snapshot, now: services.clock.now() };
    return {};
  });
  if (read === null) throw new Error('the queued read did not run');
  return read;
}

export function importActions(services: Services): ImportActions {
  const { domain, clock, ui, prices } = services;
  const today = () => ui.getState().today;
  /**
   * The prices of a plan the write stored or changed, at once rather than at the shell's next tick, as onboarding's
   * Start does: a replace can change the pay currency the prices are fetched in. A refusal or an add of nothing wrote
   * nothing, so it fetches nothing.
   */
  const priced = <T extends ImportOutcome | PrototypeOutcome>(outcome: T): T => {
    const wrote = outcome.kind === 'imported' || outcome.kind === 'replaced';
    if (wrote || (outcome.kind === 'added' && outcome.result.added > 0)) void prices.refresh().then(again);
    return outcome;
  };
  /**
   * A refresh while one is under way joins it, so when the shell's tick had asked for the old currency, the prices
   * that land are that currency's: ask once more in the plan's. Prices already in the plan's currency ask nothing.
   */
  const again = () => {
    const { plan, prices: stored } = domain.store.getState().snapshot;
    if (plan !== null && stored?.currency !== plan.payCurrency) void prices.refresh();
  };

  return {
    async importBackup(file, mode, shown) {
      let outcome: ImportOutcome | null = null;
      await domain.write((snapshot) => {
        const refusal = turnRefusal(snapshot, file.plan.payCurrency, shown);
        if (refusal !== null) {
          outcome = { kind: 'refused', refusal };
          return {};
        }
        const result = applyImport(snapshot, file, mode, clock.now());
        if (result.refused !== null) {
          outcome = { kind: 'refused', refusal: result.refused };
          return {};
        }
        const kind = snapshot.plan === null ? 'imported' : mode === 'add-missing' ? 'added' : 'replaced';
        outcome = { kind, result };
        // Adding nothing changes nothing: a write would stamp changedAt and bring the backup banner back.
        if (kind === 'added' && result.added === 0) return {};
        return { plan: result.plan, entries: result.entries, prefs: importedPrefs(snapshot, result.plan) };
      });
      if (outcome === null) throw new Error('the import did not run');
      return priced(outcome);
    },
    async importPrototype(json, mode, confirmed, shown) {
      // The rules load before the write; a plan whose country another tab changed meanwhile loads them again.
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const country = (await current(services)).snapshot.plan?.country ?? confirmed;
        if (country === null) throw new Error('a prototype import with no plan needs a confirmed country');
        const rules = await services.rules(country);
        if (rules === null) throw new Error(`no rules for ${country}`);
        const purchases = (json as { readonly purchases?: unknown }).purchases;
        const ids = (Array.isArray(purchases) ? purchases : []).map(() => EntityIdSchema.parse(crypto.randomUUID()));
        let outcome: PrototypeOutcome | null = null;
        await domain.write((snapshot) => {
          const refusal = turnRefusal(snapshot, prototypeCurrency(json), shown);
          if (refusal !== null) {
            outcome = { kind: 'refused', refusal, report: [] };
            return {};
          }
          if ((snapshot.plan?.country ?? confirmed) !== country) return {};
          const now = clock.now();
          const planId = snapshot.plan?.id ?? EntityIdSchema.parse(crypto.randomUUID());
          const input = { planId, country, countryRuleVersion: rules.status.version, ids, now, today: today() };
          const read = importPrototype(json, input);
          if (!read.ok) {
            outcome = { kind: 'invalid', issues: read.error.code === 'invalid-plan' ? read.error.issues : [] };
            return {};
          }
          const { plan, entries, prefs, report } = read.value;
          const result = applyImport(snapshot, exportBackup(plan, entries, now), mode, now);
          if (result.refused !== null) {
            outcome = { kind: 'refused', refusal: result.refused, report: [] };
            return {};
          }
          const kind = snapshot.plan === null ? 'imported' : mode === 'add-missing' ? 'added' : 'replaced';
          if (kind === 'added' && snapshot.plan !== null) {
            const here = new Set(snapshot.entries.map((entry) => entry.id));
            const added = result.entries.filter((entry) => !here.has(entry.id));
            outcome = { kind, result, report: keptPlanReport(report, snapshot.plan, added) };
            return result.added === 0 ? {} : { entries: result.entries };
          }
          outcome = { kind, result, report: takenPlanReport(report, result.plan) };
          // The plan taken brings the device preferences of the page with it (§7); Add missing keeps this one's.
          return { plan: result.plan, entries: result.entries, prefs: importedPrefs(snapshot, result.plan, prefs) };
        });
        if (outcome !== null) return priced(outcome);
      }
      throw new Error('the plan’s country kept changing during the import');
    },
  };
}

/** The plan taken: every note holds, the last buy and the buy day named as that plan has them. */
function takenPlanReport(report: readonly ImportNote[], plan: Plan): ReportNote[] {
  return report.map((note) =>
    note.code === 'last-buy-defaulted'
      ? { code: note.code, date: plan.lastBuy }
      : note.code === 'buy-day-clamped'
        ? { code: note.code, day: plan.buyDay }
        : note,
  );
}

/**
 * Add missing keeps this plan, so only the notes on the file's purchases hold (docs/DOMAIN.md §7); the purchases
 * it stored of a coin this plan does not list are named per coin, in the alphabet's order.
 */
function keptPlanReport(report: readonly ImportNote[], plan: Plan, added: readonly Entry[]): ReportNote[] {
  const listed = new Set<CoinId>(plan.coins.map((coin) => coin.id));
  const unlisted = new Map<CoinId, number>();
  for (const entry of added) if (!listed.has(entry.coin)) unlisted.set(entry.coin, (unlisted.get(entry.coin) ?? 0) + 1);
  const coins = [...unlisted].sort(([a], [b]) => (a < b ? -1 : 1));
  return [
    ...report.filter((note) => 'count' in note),
    ...coins.map(([coin, count]) => ({ code: 'coin-not-in-plan' as const, coin, count })),
  ];
}
