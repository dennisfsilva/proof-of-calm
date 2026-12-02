// Settings' writers (docs/ARCHITECTURE.md "Inside packages/app"): the plan tabs' save (docs/DOMAIN.md §6
// "Edit the plan"), the country change (§6 "Change country") and the Data section's (docs/DOMAIN.md §3.13). For the data section the core builds the files and the import, the platform saves a file, the domain store writes the rows.
// A JSON backup records `lastBackupAt` (the backup line), unless it left out rows from a newer version;
// the CSV log is not a backup and does not. An import is refused while such rows exist (§3.13; ./import-actions).
// Both exports count `export_downloaded` (ADR-0028), the one event an export has. Every read and write runs in
// the domain store's queue, on the snapshot as earlier writes and the other tabs' changes left it.

import {
  type CountryRules,
  type CurrencyAnswer,
  type CurrencyCode,
  changeCountry,
  changePayCurrency,
  currencyQuestion,
  err,
  exportBackup,
  exportFileName,
  holdingContext,
  logCsv,
  ok,
  type Plan,
  type PlanIssue,
  planIssues,
  type Result,
  stampAfter,
  writtenBackup,
} from '@proofofcalm/core';
import { BRAND } from '../../lib/brand';
import type { LoadFileCloses } from '../../lib/closes/file-closes';
import { reportError } from '../../lib/errors';
import type { WipedRows } from '../../lib/ports';
import type { Services } from '../../lib/services';
import { current, type ImportActions, importActions } from './import-actions';
import { leavesRowsOut } from './import-guard';
import { downloadTaxYear, type TaxYearWords } from './tax-year';

export type { ImportOutcome, PrototypeOutcome, ReportNote } from './import-actions';

/** Saved and recorded; not saved (no plan, or the platform could not); saved, but its date not stored. */
type ExportOutcome = 'saved' | 'not-saved' | 'date-not-stored';

/** The exports, the two imports (./import-actions) and Delete everything with its undo. */
export type DataActions = ImportActions & {
  exportJson(): Promise<ExportOutcome>;
  /** Saves the log as CSV; false when there is no plan or the platform could not save it. */
  exportCsv(): Promise<boolean>;
  /**
   * Saves the file of the tax year ending in `endingIn`, its header in `words` (./tax-year); false as exportCsv.
   * `loadCloses` reads the closes a French or Dutch file values at; without one, the site's files.
   */
  exportTaxYear(endingIn: number, words: TaxYearWords, loadCloses?: LoadFileCloses): Promise<boolean>;
  /**
   * "Delete everything": the plan, the entries and what the device keeps beside them go at once; the rows
   * come back for the undo. Null when nothing is left to delete, so a second press keeps the first undo.
   */
  deleteEverything(): Promise<WipedRows | null>;
  /** The undo: false when another tab started or imported a plan since, which then stays. */
  undoDelete(rows: WipedRows): Promise<boolean>;
};

export function dataActions(services: Services): DataActions {
  const { domain, platform, analytics, ui } = services;
  const today = () => ui.getState().today;

  return {
    ...importActions(services),
    async exportJson() {
      const { snapshot, now } = await current(services);
      const { plan, entries } = snapshot;
      if (plan === null) return 'not-saved';
      const file = writtenBackup(exportBackup(plan, entries, now));
      const name = exportFileName(BRAND.slug, 'backup', today());
      const saved = await platform.download(name, `${JSON.stringify(file, null, 2)}\n`, 'application/json');
      if (!saved) return 'not-saved';
      analytics.count('export_downloaded');
      try {
        // A copy without the newer rows is no backup of them, so the banner keeps asking for one.
        await domain.write((snapshot) =>
          leavesRowsOut(snapshot) ? {} : { prefs: { ...snapshot.prefs, lastBackupAt: now } },
        );
        return 'saved';
      } catch (error) {
        reportError(error);
        return 'date-not-stored';
      }
    },
    async exportCsv() {
      const { plan, entries } = (await current(services)).snapshot;
      if (plan === null) return false;
      // After a change of country the previous country's rules stay loaded until the new ones arrive.
      const loaded = ui.getState().rules;
      const rules = loaded !== null && loaded.country === plan.country ? loaded.rules : null;
      const name = exportFileName(BRAND.slug, 'log', today());
      const saved = await platform.download(name, logCsv(plan, entries, holdingContext(plan, rules)), 'text/csv');
      if (saved) analytics.count('export_downloaded');
      return saved;
    },
    async exportTaxYear(endingIn, words, loadCloses) {
      const { plan, entries } = (await current(services)).snapshot;
      return (
        plan !== null && downloadTaxYear(services, { plan, entries }, endingIn, words, loadCloses ? { loadCloses } : {})
      );
    },
    deleteEverything: () => domain.wipe(),
    undoDelete: (rows) => domain.restore(rows),
  };
}

/** What the plan tabs change: Plan's amounts and dates, Coins & split's coins and split, Hold & sell's rule and window. */
export type PlanEdit = Partial<
  Pick<
    Plan,
    | 'monthlyAmount'
    | 'startingAmount'
    | 'firstBuy'
    | 'buyDay'
    | 'lastBuy'
    | 'coins'
    | 'split'
    | 'holdingRule'
    | 'sellWindow'
  >
>;

/** A save refused because another tab changed a field it sends since the tab opened the plan; the plan as stored. */
export type PlanChanged = { readonly code: 'plan-changed'; readonly plan: Plan };

/** Structural equality of plan field values (decimal strings, dates, coins, the split), key order aside. */
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every((key) => key in y && same(x[key], y[key]));
}

/**
 * Writes the fields onto the plan as stored in the save's turn, so another tab's change to the other fields
 * is kept, or refuses with every issue of the plan they make and writes nothing. With `opened`, the plan as the
 * tab opened it, a field it sends that another tab changed since refuses with the plan as stored (`plan-changed`)
 * and writes nothing. No field writes nothing and gives that plan. With no plan left (deleted in another tab) it
 * saves nothing and has no issue to show. A last buy day other than the stored one clears an ended plan's end.
 */
export async function savePlan(
  { domain, clock }: Pick<Services, 'domain' | 'clock'>,
  fields: PlanEdit,
  opened?: Plan,
): Promise<Result<Plan, PlanIssue[] | PlanChanged>> {
  let result: Result<Plan, PlanIssue[] | PlanChanged> | null = null;
  await domain.write(({ plan }) => {
    if (plan === null) {
      result = err([]);
      return {};
    }
    const keys = Object.keys(fields) as (keyof PlanEdit)[];
    if (keys.length === 0) {
      result = ok(plan);
      return {};
    }
    if (opened !== undefined && keys.some((key) => !same(plan[key], opened[key]))) {
      result = err({ code: 'plan-changed', plan });
      return {};
    }
    // An ended plan's last buy is its end day (docs/DOMAIN.md §2): an edit that moves the last buy day clears the
    // end, so buying runs to the new day as on any plan; an edit that leaves the last buy day keeps it.
    const moved = fields.lastBuy !== undefined && fields.lastBuy !== plan.lastBuy;
    const next: Plan = {
      ...plan,
      ...fields,
      ...(moved ? { endedBuyingOn: null } : {}),
      updatedAt: stampAfter(clock.now(), plan.updatedAt),
    };
    const issues = planIssues(next);
    result = issues.length > 0 ? err(issues) : ok(next);
    return issues.length > 0 ? {} : { plan: next };
  });
  if (result === null) throw new Error('the save did not run');
  return result;
}

/** Whether the change of country wrote the plan: nothing to change writes nothing. */
type CountryWrite = { readonly written: boolean };

/**
 * What the country change re-derives or measures the window by (the last buy's eligibility), which another tab
 * must not have moved since the section opened the plan.
 */
const REDERIVED = ['country', 'payCurrency', 'displayCurrency', 'holdingRule', 'sellWindow', 'lastBuy'] as const;

/**
 * The change of country (docs/DOMAIN.md §6 "Change country") on the plan as stored in the write's turn: refused
 * with that plan (`plan-changed`) when another tab moved the country, a currency, the holding rule, the window or
 * the last buy since `opened`; a window the new rule makes early saves only with `acceptEarly`, which then marks it accepted;
 * any other issue refuses with every issue. Nothing to change writes nothing (`written: false`, so the caller
 * announces nothing); no plan left saves nothing. `currency` is the person's answer to the currency question
 * (ADR-0053), or null when the screen asked none: if the stored entries now need one (another tab logged an amount),
 * the change is refused as `plan-changed`; with no question asked, the currencies follow the country. An answer stands
 * even when the stored entries no longer need it (another tab deleted them): `keep` relabels nothing, so it is never
 * wrong, and the person's word is never swapped for another.
 */
export async function changeCountryOf(
  { domain, clock }: Pick<Services, 'domain' | 'clock'>,
  rules: CountryRules,
  opened: Plan,
  acceptEarly: boolean,
  currency: CurrencyAnswer | null,
): Promise<Result<CountryWrite, PlanChanged | PlanIssue[]>> {
  let result: Result<CountryWrite, PlanChanged | PlanIssue[]> | null = null;
  await domain.write(({ plan, entries }) => {
    if (plan === null) {
      result = err([]);
      return {};
    }
    const unasked = currency === null && currencyQuestion(plan, entries, rules) !== null;
    if (unasked || REDERIVED.some((key) => !same(plan[key], opened[key]))) {
      result = err({ code: 'plan-changed', plan });
      return {};
    }
    const change = changeCountry(plan, rules, clock.now(), currency ?? 'country');
    if (change.changes.length === 0) {
      result = ok({ written: false });
      return {};
    }
    const window = change.plan.sellWindow;
    const accepted = acceptEarly && window !== null && change.issues.includes('sell-window-before-eligibility');
    const next: Plan = accepted ? { ...change.plan, sellWindow: { ...window, acceptedEarlyOpen: true } } : change.plan;
    const issues = planIssues(next);
    result = issues.length > 0 ? err(issues) : ok({ written: true });
    return issues.length > 0 ? {} : { plan: next };
  });
  if (result === null) throw new Error('the change of country did not run');
  return result;
}

const CURRENCY_FIELDS = ['country', 'payCurrency', 'displayCurrency'] as const;
/** Currency & data's "Change to GBP" on the plan as stored, as docs/DOMAIN.md §6 "Change pay currency" says. */
export async function changePayCurrencyOf(
  { domain, clock }: Pick<Services, 'domain' | 'clock'>,
  opened: Plan,
  currency: CurrencyCode,
): Promise<Result<CountryWrite, PlanChanged | PlanIssue[]>> {
  let result: Result<CountryWrite, PlanChanged | PlanIssue[]> = err([]);
  await domain.write(({ plan }) => {
    const moved = plan !== null && CURRENCY_FIELDS.some((key) => plan[key] !== opened[key]);
    if (plan === null || moved || plan.payCurrency === currency) {
      if (plan !== null) result = moved ? err({ code: 'plan-changed', plan }) : ok({ written: false });
      return {};
    }
    const display = plan.displayCurrency === plan.payCurrency ? currency : plan.displayCurrency;
    const next: Plan = { ...changePayCurrency(plan, currency, clock.now()), displayCurrency: display };
    const issues = planIssues(next);
    result = issues.length > 0 ? err(issues) : ok({ written: true });
    return issues.length > 0 ? {} : { plan: next };
  });
  return result;
}
