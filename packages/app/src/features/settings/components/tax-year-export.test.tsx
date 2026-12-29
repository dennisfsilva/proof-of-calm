// @vitest-environment jsdom
import { CountryProfileSchema, countryRules, loadProfile } from '@proofofcalm/content';
import { type CalendarDate, type CountryCode, type Entry, type Plan, textCell } from '@proofofcalm/core';
import { aMove } from '@proofofcalm/core/testing';
import type { DatasetIndex } from '@proofofcalm/data';
import { act, cleanup, configure, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from 'storybook/test';
import { createTranslator } from 'use-intl/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type LoadFileCloses, loadFileCloses } from '../../../lib/closes/file-closes';
import { loadDatasetIndex } from '../../../lib/closes/reference-closes';
import { I18nProvider } from '../../../lib/i18n';
import type { Snapshot } from '../../../lib/ports';
import { ServicesProvider } from '../../../lib/services';
import { fixtureNowMs, fixtureSnapshot } from '../../../lib/services/fixtures';
import { createTestServices, preloadLazyModules, recordingPlatform } from '../../../lib/services/testing';
import germanSettings from '../../../messages/de/settings.json';
import countries from '../../../messages/en/countries.json';
import errors from '../../../messages/en/errors.json';
import settings from '../../../messages/en/settings.json';
import gbFile from '../fixtures/tax-year-2026-27-GB.csv?raw';
import frValued from '../fixtures/tax-year-2026-FR-valued.csv?raw';
import nlValued from '../fixtures/tax-year-2026-NL-valued.csv?raw';
import ptFile from '../fixtures/tax-year-2026-PT.csv?raw';
import { closesFetcher } from '../fixtures/tax-year-closes';
import { TAX_YEAR_PROFILES } from '../fixtures/tax-year-profiles';
import { TaxYearExport } from './tax-year-export';

// The tax-year export under Your data (docs/DOMAIN.md §3.13): the years of the plan's country, the file of the
// chosen one with the header lines the app words, and nothing for the models it does not export yet.

// `gate.held` holds the profiles back, as on a device that has not read them yet: none is known, and a load waits.
// Portugal, the UK, France and the Netherlands answer the literal profiles the expected files are made from, and
// Italy its literal profile, so a content review changes none of them (docs/ENGINEERING.md §2); the other countries
// answer the live files.
const gate = vi.hoisted(() => ({ held: null as Promise<void> | null }));
vi.mock('@proofofcalm/content', async (original) => {
  const content = await (await import('../../../lib/services/testing-modules')).profilesInMemory(
    await original<typeof import('@proofofcalm/content')>(),
  );
  const { TAX_YEAR_PROFILES } = await import('../fixtures/tax-year-profiles');
  const literal = (code: string) => TAX_YEAR_PROFILES[code as keyof typeof TAX_YEAR_PROFILES];
  return {
    ...content,
    loadedProfile: (code: string) => (gate.held === null ? (literal(code) ?? content.loadedProfile(code)) : null),
    loadProfile: async (code: string) => {
      if (gate.held !== null) await gate.held;
      return literal(code) ?? content.loadProfile(code);
    },
  };
});

// The data package's switch as the component and the file read it: `csv` on, as the release has it, unless a test
// turns it off.
const publish = vi.hoisted(() => ({ display: true, csv: true, repository: true, krakenOnly: true }));
vi.mock('@proofofcalm/data', async (original) => ({
  ...(await original<typeof import('@proofofcalm/data')>()),
  PUBLISH: publish,
}));

// The component makes two import() calls, which outlast the 1 s of a findBy under load (docs/ENGINEERING.md §2); each
// vi.waitFor below takes the same 15 s, and a case 60 s.
configure({ asyncUtilTimeout: 15_000 });

afterEach(() => {
  cleanup();
  publish.csv = true;
});
await preloadLazyModules();

/** The synthetic closes and index of fixtures/tax-year-closes.ts, as the site would serve them. */
const fixtureCloses: LoadFileCloses = (coins, currency) => loadFileCloses(coins, currency, closesFetcher());
const fixtureIndex = () => loadDatasetIndex(closesFetcher());
type Loaders = Parameters<typeof TaxYearExport>[0];

const rules = async (code: CountryCode) => {
  const profile = await loadProfile(code);
  return profile === null ? null : countryRules(profile);
};

/** The fixture with its plan patched and, with `entries`, its entries replaced. */
function withPlan(patch: Partial<Plan>, entries?: (all: readonly Entry[]) => Entry[]): Snapshot {
  const snapshot = fixtureSnapshot();
  return {
    ...snapshot,
    plan: { ...(snapshot.plan as Plan), ...patch },
    entries: entries === undefined ? snapshot.entries : entries(snapshot.entries),
  };
}

/** The fixture's entries a year earlier, so 2025 has ended on the test clock's 2026-10-20. */
const yearEarlier = (all: readonly Entry[]) =>
  all.map((entry) => ({ ...entry, date: entry.date.replace('2026-', '2025-') as CalendarDate }));

type MountOptions = { load?: typeof rules; nowMs?: number; loaders?: Loaders };

async function mountServices(
  snapshot: Snapshot,
  { load = rules, nowMs, loaders = { loadCloses: fixtureCloses, loadIndex: fixtureIndex } }: MountOptions = {},
) {
  const platform = recordingPlatform();
  const services = createTestServices({ snapshot, platform, rules: load, ...(nowMs === undefined ? {} : { nowMs }) });
  await services.start();
  render(
    <ServicesProvider services={services}>
      <I18nProvider messages={{ countries, settings, errors }}>
        <TaxYearExport {...loaders} />
      </I18nProvider>
    </ServicesProvider>,
  );
  return { platform, services };
}

async function mount(snapshot: Snapshot, options: MountOptions = {}) {
  return (await mountServices(snapshot, options)).platform;
}

/** A promise the test settles. */
function deferred<T>() {
  let settle: (value: T) => void = () => {};
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  return { promise, settle };
}

// Base UI names the select a render after it shows (its label registers its id in an effect): queries wait for it.
const yearSelect = () => screen.findByRole('combobox', { name: 'Tax year' });

/** Opens the select and returns its options' text. */
async function options() {
  await userEvent.setup({ document }).click(await yearSelect());
  return (await screen.findAllByRole('option')).map((option) => option.textContent);
}

const BOM = '﻿';

/**
 * Exports the year shown in the select (or the option named `year` once chosen) and returns the one file saved, its
 * content after the one byte order mark it opens with (docs/DOMAIN.md §3.13), as the expected files hold it.
 */
async function exportYear(platform: ReturnType<typeof recordingPlatform>, year?: string) {
  const saved = await savedFile(platform, year);
  expect(saved.content.startsWith(BOM) && !saved.content.startsWith(BOM + BOM)).toBe(true);
  return { ...saved, content: saved.content.slice(BOM.length) };
}

/** The one file saved, byte order mark and all. */
async function savedFile(platform: ReturnType<typeof recordingPlatform>, year?: string) {
  const select = await yearSelect();
  if (year !== undefined) {
    const user = userEvent.setup({ document });
    await user.click(select);
    await user.click(await screen.findByRole('option', { name: year }));
  }
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Export tax-year CSV' })));
  await vi.waitFor(() => expect(platform.calls.downloads).toHaveLength(1), { timeout: 15_000 });
  return platform.calls.downloads[0] as { name: string; content: string; type: string };
}

const headerOf = (content: string) => content.slice(0, content.indexOf('\n\n'));
const lines = (...header: string[]) => header.map(textCell).join('\n');

const PT_SOURCES =
  'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs43.aspx, ' +
  'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs10.aspx';
const NOT_LOADED =
  "Your country's rules are not loaded on this device. Reload the page when you are online to export a tax year.";
const HELD_EMPTY = 'On a held row, an empty cost_basis means no cost was recorded, not a cost of zero.';
const EMPTY_COST = `${HELD_EMPTY} Rows with no acquired date leave cost_basis empty.`;
const EMPTY_COST_RAW = `${HELD_EMPTY} Sale rows leave cost_basis empty.`;
const HELD_AT =
  'held_at: where the units were when sold, paid as a network fee, or at the year end. It is empty for no venue and on rows with no acquired date. moved_on: the date a Coins moved entry took them there, empty if none did.';

/** The file's rows as cells by column; the test data puts no comma, quote or line break in a cell. */
function rowsOf(content: string): Record<string, string>[] {
  const [columns = '', ...rows] = content
    .slice(content.indexOf('\n\n') + 2)
    .replaceAll('\r', '')
    .trimEnd()
    .split('\n');
  const names = columns.split(',');
  return rows.map((row) => Object.fromEntries(row.split(',').map((cell, index) => [names[index], cell])));
}

/** A held entry of `units` BTC with no recorded cost on `on`. */
const heldNoCost = (all: readonly Entry[], on: string, units: string): Entry => ({
  ...(all[0] as Entry),
  id: 'b0000000-0000-4000-8000-000000000002' as Entry['id'],
  kind: 'held',
  date: on as CalendarDate,
  units: units as Entry['units'],
  amount: null,
});

/** An entry of the fixture's first entry's shape, as tax-year.test.ts writes its valued files' extra entries. */
const extra = (n: number, kind: Entry['kind'], date: string, amount: string, units: string) =>
  ({
    ...(fixtureSnapshot().entries[0] as Entry),
    id: `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    kind,
    date,
    coin: 'BTC',
    amount,
    units,
  }) as Entry;
// A BTC sale on 2026-10-10, a day ETH has no close; a BTC purchase before 2026, held on its eve; a clock after 2026.
const LATER_SALE = extra(1, 'sell', '2026-10-10', '100', '0.002');
const BEFORE_YEAR = extra(2, 'extra', '2025-12-05', '100', '0.002');
const YEAR_ENDED = Date.UTC(2027, 0, 15, 10);

describe('TaxYearExport', { timeout: 60_000 }, () => {
  it('lists the tax years newest first, GB as 2026 to 2027', async () => {
    await mount(withPlan({ country: 'GB' as Plan['country'], payCurrency: 'GBP' }));
    expect(await options()).toEqual(['2026 to 2027 (still running)', '2025 to 2026']);
  });

  it('preselects the latest ended year', async () => {
    await mount(withPlan({}, (all) => [...yearEarlier(all), ...all]));
    const shown = (await yearSelect()).querySelector('[data-slot="select-value"]');
    expect(shown?.textContent).toBe('2025');
    expect(await options()).toEqual(['2026 (still running)', '2025']);
  });

  it('with a first buy today, offers only the running year, marked as running', async () => {
    await mount(
      withPlan({}, (all) => all.slice(0, 1).map((entry) => ({ ...entry, date: '2026-10-20' as CalendarDate }))),
    );
    expect(await options()).toEqual(['2026 (still running)']);
  });

  it('with no entries, says there is no tax year to export', async () => {
    await mount(withPlan({}, () => []));
    expect(await screen.findByText('No entries yet, so there is no tax year to export.')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it("without the country's rules, says so and offers no control", async () => {
    await mount(fixtureSnapshot(), { load: async () => null });
    expect(await screen.findByText(NOT_LOADED)).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('while the profile loads, says nothing, then offers the select', async () => {
    const pt = await rules('PT');
    const profiles = deferred<void>();
    gate.held = profiles.promise;
    try {
      await mount(fixtureSnapshot(), { load: async () => pt });
      await act(async () => {});
      expect(screen.queryByText(NOT_LOADED)).toBeNull();
      expect(screen.queryByRole('combobox')).toBeNull();
      gate.held = null;
      await act(async () => profiles.settle());
      expect(await yearSelect()).toBeTruthy();
    } finally {
      gate.held = null;
      profiles.settle();
    }
  });

  it("while a change of country loads the new country's rules, says nothing, then offers its years", async () => {
    const gb = deferred<Awaited<ReturnType<typeof rules>>>();
    const { services } = await mountServices(fixtureSnapshot(), {
      load: (code) => (code === 'GB' ? gb.promise : rules(code)),
    });
    await yearSelect();
    await act(async () => {
      await services.domain.write(({ plan }) => ({
        plan: { ...(plan as Plan), country: 'GB' as Plan['country'], payCurrency: 'GBP' },
      }));
    });
    expect(screen.queryByText(NOT_LOADED)).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    await act(async () => gb.settle(await rules('GB')));
    expect(await options()).toEqual(['2026 to 2027 (still running)', '2025 to 2026']);
  });

  it('offers the years of France and the Netherlands, their portfolio-wide and snapshot models', async () => {
    for (const country of ['FR', 'NL']) {
      await mount(withPlan({ country: country as Plan['country'] }, (all) => [...yearEarlier(all), ...all]));
      expect(await options()).toEqual(['2026 (still running)', '2025']);
      expect(screen.getByRole('button', { name: 'Export tax-year CSV' })).toBeTruthy();
      cleanup();
    }
  });

  it('downloads proof-of-calm-tax-year-2025-PT-<today>.csv with the header lines', async () => {
    const platform = await mount(withPlan({}, yearEarlier));
    const file = await exportYear(platform);
    expect(file.name).toBe('proof-of-calm-tax-year-2025-PT-2026-10-20.csv');
    expect(file.type).toBe('text/csv');
    const profile = TAX_YEAR_PROFILES.PT;
    expect(headerOf(file.content)).toBe(
      lines(
        'Proof of Calm tax-year file · Portugal · 2025-01-01 to 2025-12-31',
        'Data from your log. Not a tax computation.',
        'Amounts from your log are as you logged them and are not converted. Your pay currency is EUR.',
        `Rules for Portugal reviewed on 2026-11-05 · general information, not advice · Sources: ${PT_SOURCES}`,
        'Each sale is matched to purchases of the same coin, first in, first out.',
        profile.lotRuleNote,
        'eligible_from: the first day past the holding rule for Portugal (365 days). past_holding_rule: whether that day had come by the sale, or by 2025-12-31 for units still held. Computed from your dates, not tax advice.',
        ...profile.holdingRuleConditions,
        'Sales are matched per venue as named in the Log. Entries with no venue are one group.',
        HELD_AT,
        'Dates are YYYY-MM-DD. Amounts and units use a decimal point.',
      ),
    );
    expect(file.content).toContain(
      '\n\nkind,acquired,coin,venue,units,cost_basis,fee,eligible_from,past_holding_rule,',
    );
  });

  it("Italy's file quotes the profile's lot rule note under the empty-cost line", async () => {
    const held = (all: readonly Entry[]): Entry[] => [
      ...yearEarlier(all),
      { ...(all[0] as Entry), id: 'b0000000-0000-4000-8000-000000000001' as Entry['id'], kind: 'held', amount: null },
    ];
    const platform = await mount(withPlan({ country: 'IT' as Plan['country'] }, held));
    const header = headerOf((await exportYear(platform, '2026 (still running)')).content);
    const note = TAX_YEAR_PROFILES.IT.lotRuleNote;
    expect(note).toMatch(/A cost without proof counts as zero\.$/u);
    expect(header).toContain('Each sale is matched to purchases of the same coin, last in, first out.');
    expect(header).toContain(textCell(note));
    expect(header).toContain(textCell(EMPTY_COST));
    expect(header).not.toContain('eligible_from');
  });

  it("the per-lot file's empty-cost line holds for its held lot with no cost and its unmatched sale", async () => {
    const entries = (all: readonly Entry[]): Entry[] => [
      ...all,
      heldNoCost(all, '2026-02-01', '0.01'),
      {
        ...(all[0] as Entry),
        id: 'b0000000-0000-4000-8000-000000000003' as Entry['id'],
        kind: 'sell',
        date: '2026-10-01' as CalendarDate,
        units: '5' as Entry['units'],
        amount: '1000' as Entry['amount'],
      },
    ];
    const platform = await mount(withPlan({ country: 'IT' as Plan['country'] }, entries));
    const { content } = await exportYear(platform, '2026 (still running)');
    expect(headerOf(content)).toContain(textCell(EMPTY_COST));
    const rows = rowsOf(content);
    const empty = rows.filter((row) => row.cost_basis === '');
    expect(empty.some((row) => row.kind === 'held')).toBe(true);
    expect(empty.some((row) => row.acquired === '')).toBe(true);
    for (const row of empty) expect(row.kind === 'held' || row.acquired === '').toBe(true);
    for (const row of rows.filter((each) => each.acquired === '')) expect(row.cost_basis).toBe('');
  });

  it('a sale at a named venue with units no logged purchase covers leaves held_at empty on that row, as its line says', async () => {
    const entries = (all: readonly Entry[]): Entry[] => [
      ...all,
      {
        ...(all[0] as Entry),
        id: 'b0000000-0000-4000-8000-000000000004' as Entry['id'],
        kind: 'sell',
        venue: 'Kraken',
        date: '2026-10-01' as CalendarDate,
        units: '1000' as Entry['units'],
        amount: '50000' as Entry['amount'],
      },
    ];
    const platform = await mount(withPlan({}, entries));
    const { content } = await exportYear(platform, '2026 (still running)');
    expect(headerOf(content)).toContain(textCell(HELD_AT));
    const unmatched = rowsOf(content).filter((row) => row.acquired === '');
    expect(unmatched).toHaveLength(1);
    expect(unmatched.map((row) => [row.sale_venue, row.held_at, row.moved_on])).toEqual([['Kraken', '', '']]);
  });

  it("the raw listing's empty-cost line holds for its held entry with no cost and its sale", async () => {
    const entries = (all: readonly Entry[]): Entry[] => [...all, heldNoCost(all, '2026-07-01', '0.01')];
    const platform = await mount(withPlan({ country: 'GB' as Plan['country'], payCurrency: 'GBP' }, entries));
    const { content } = await exportYear(platform, '2026 to 2027 (still running)');
    expect(headerOf(content)).toContain(textCell(EMPTY_COST_RAW));
    const rows = rowsOf(content);
    const empty = rows.filter((row) => row.cost_basis === '');
    expect(empty.some((row) => row.kind === 'held')).toBe(true);
    expect(empty.some((row) => row.kind === 'sell')).toBe(true);
    for (const row of empty) expect(['held', 'sell']).toContain(row.kind);
    for (const row of rows.filter((each) => each.kind === 'sell')) expect(row.cost_basis).toBe('');
  });

  it('under review, the file quotes no rule words', async () => {
    const platform = await mount(withPlan({}, yearEarlier), { nowMs: Date.parse('2029-01-01T10:00:00Z') });
    const header = headerOf((await exportYear(platform, '2025')).content);
    const profile = TAX_YEAR_PROFILES.PT;
    expect(header).toContain('Rules for Portugal not reviewed since 2026-11-05 · general information, not advice');
    expect(header).not.toContain('Sources');
    expect(header).not.toContain(profile.lotRuleNote);
    for (const condition of profile.holdingRuleConditions) expect(header).not.toContain(condition);
  });

  it('a plan in USD under Portugal says the amounts are not converted', async () => {
    const platform = await mount(withPlan({ payCurrency: 'USD', displayCurrency: 'USD' }, yearEarlier));
    const header = headerOf((await exportYear(platform)).content);
    expect(header).toContain(
      'Amounts from your log are as you logged them and are not converted to EUR. Your pay currency is USD.',
    );
  });

  it('after a change of country, no header line claims the amounts are in the new pay currency', async () => {
    // The store dates no change of currency (#272): amounts logged before it keep the old one.
    const platform = await mount(withPlan({ country: 'GB' as Plan['country'], payCurrency: 'GBP' }));
    const header = headerOf((await exportYear(platform, '2026 to 2027 (still running)')).content);
    expect(header).toContain(
      'Amounts from your log are as you logged them and are not converted. Your pay currency is GBP.',
    );
    expect(header).not.toMatch(/Amounts (are )?in GBP/u);
    expect(header).not.toMatch(/in (your|the) pay currency/u);
  });

  it('the UK file is the raw listing, with the pool and the 30-day window named', async () => {
    const platform = await mount(withPlan({ country: 'GB' as Plan['country'], payCurrency: 'GBP' }));
    const file = await exportYear(platform, '2026 to 2027 (still running)');
    expect(file.name).toBe('proof-of-calm-tax-year-2026-27-GB-2026-10-20.csv');
    const header = headerOf(file.content);
    expect(header).toContain(
      'Sales are not matched to purchases in this file. The pooling or matching is for your accountant.',
    );
    expect(header).toContain(
      'For a coin sold, or paid as a network fee, in the tax year, every entry to 2027-04-05 is listed for the pool. Its purchases to 2027-05-05 are listed for the 30-day rule.',
    );
    expect(header).toContain('Made on 2026-10-20: purchases after that day are not in this file.');
    expect(header).toContain('The tax year ends on 2027-04-05. This file shows your log as of 2026-10-20.');
    expect(file.content).toContain('\n\nkind,date,coin,venue,units,cost_basis,fee,eligible_from,proceeds,');
  });

  // The review line takes the country's `for` form, so a name that needs its article keeps it; the title's label
  // keeps the bare name (docs/CONTENT-STYLE.md §3).
  it("the Dutch and British review lines keep the country's article", async () => {
    const dutch = await mount(withPlan({ country: 'NL' as Plan['country'] }));
    const nl = headerOf((await exportYear(dutch, '2026 (still running)')).content).split('\n');
    expect(nl[0]).toBe('Proof of Calm tax-year file · Netherlands · 2026-01-01 to 2026-12-31');
    expect(nl[3]).toMatch(/^"Rules for the Netherlands reviewed on 2026-11-05 · general information, not advice · /u);
    cleanup();
    const british = await mount(withPlan({ country: 'GB' as Plan['country'], payCurrency: 'GBP' }));
    const gb = headerOf((await exportYear(british, '2026 to 2027 (still running)')).content).split('\n');
    expect(gb[3]).toMatch(/^"Rules for the United Kingdom reviewed on 2026-11-05 · /u);
  });

  it.each(Object.entries(TAX_YEAR_PROFILES))('the literal %s profile passes the schema', (_, profile) => {
    expect(CountryProfileSchema.safeParse(profile).success).toBe(true);
  });

  // The expected files the e2e spec also reads (apps/web/e2e/tax-year.spec.ts), byte for byte from the same seed, clock
  // and literal profiles, so a change of wording or rows fails here before the viewport matrix runs.
  it.each([
    ['PT', {}, '2026 (still running)', ptFile],
    [
      'GB',
      { country: 'GB', payCurrency: 'GBP', displayCurrency: 'GBP', holdingRule: { kind: 'none' } },
      '2026 to 2027 (still running)',
      gbFile,
    ],
  ] as const)('the %s file is the e2e fixture', async (_, patch, year, expected) => {
    const platform = await mount(withPlan(patch as Partial<Plan>), { nowMs: fixtureNowMs('buy') });
    expect((await exportYear(platform, year)).content).toBe(expected);
  });

  // France's and the Netherlands' files with the switch on, over the synthetic closes the e2e spec also serves: the
  // seeds and clocks of tax-year.test.ts's valued files (a BTC sale on 2026-10-10; a BTC purchase before 2026, read
  // once 2026 has ended).
  it.each([
    ['FR', LATER_SALE, fixtureNowMs('buy'), '2026 (still running)', frValued],
    ['NL', BEFORE_YEAR, YEAR_ENDED, '2026', nlValued],
  ] as const)('the %s file with closes is the e2e fixture', async (country, entry, nowMs, year, expected) => {
    const loadCloses = vi.fn(fixtureCloses);
    const snapshot = withPlan({ country: country as Plan['country'] }, (all) => [...all, entry]);
    const platform = await mount(snapshot, { nowMs, loaders: { loadCloses, loadIndex: fixtureIndex } });
    expect((await exportYear(platform, year)).content).toBe(expected);
    expect(loadCloses).toHaveBeenCalledExactlyOnceWith(['BTC', 'ETH'], 'EUR');
  });

  // Excel opens a CSV as UTF-8 only when it starts with a byte order mark, so Portugal's "n.º" and the pt-PT
  // header's accents read as written; the parser that reads a file back drops it (docs/DOMAIN.md §3.13).
  it('saves the file as UTF-8 with one byte order mark before the first header line', async () => {
    const platform = await mount(withPlan({}), { nowMs: fixtureNowMs('buy') });
    const { content, type } = await savedFile(platform, '2026 (still running)');
    expect(type).toBe('text/csv');
    expect(content.codePointAt(0)).toBe(0xfeff);
    expect(content.slice(1)).toBe(ptFile);
  });

  // A spreadsheet that splits on `;` (the de and pt locales) would cut a header cell in two.
  const noSemicolon = (content: string) => {
    for (const cell of headerOf(content).split('\n')) expect(cell).not.toContain(';');
  };

  it('no header cell of an expected file holds a semicolon', () => {
    noSemicolon(ptFile);
    noSemicolon(gbFile);
  });

  it('with every flag set, no header cell of either file holds a semicolon', async () => {
    const entry = (all: readonly Entry[], id: string, patch: Partial<Entry>): Entry => ({
      ...(all[0] as Entry),
      id: `c0000000-0000-4000-8000-00000000000${id}` as Entry['id'],
      ...patch,
    });
    const flagged = (all: readonly Entry[]): Entry[] => [
      ...all.map((each, index) => (index === 1 ? { ...each, source: 'one-tap' as const } : each)),
      heldNoCost(all, '2026-02-01', '0.01'),
      entry(all, '1', { kind: 'extra', date: '2026-03-01' as CalendarDate, venue: 'Ledger' }),
      entry(all, '2', {
        kind: 'sell',
        date: '2026-03-15' as CalendarDate,
        venue: 'Bitvavo',
        units: '0.001' as Entry['units'],
      }),
      entry(all, '3', { kind: 'sell', date: '2026-10-01' as CalendarDate, units: '5' as Entry['units'] }),
    ];
    const pt = await mount(withPlan({ holdingRule: { kind: 'none' } }, flagged));
    const lots = (await exportYear(pt, '2026 (still running)')).content;
    const flags = [
      'sale_venue shows',
      'its own holding rule',
      'holds units sold, or paid as a network fee, that no logged purchase covered',
      "units_estimated yes: Proof of Calm's Bought as planned button filled in",
      'ends on 2026-12-31',
    ];
    for (const words of flags) expect(headerOf(lots)).toContain(words);
    expect(headerOf(lots)).toContain(textCell(EMPTY_COST));
    noSemicolon(lots);
    cleanup();
    const gb = await mount(withPlan({ country: 'GB' as Plan['country'], payCurrency: 'GBP' }, flagged));
    const pool = (await exportYear(gb, '2026 to 2027 (still running)')).content;
    expect(headerOf(pool)).toContain(textCell(EMPTY_COST_RAW));
    noSemicolon(pool);
  });

  it("a move gives the per-lot file its fee line and the raw listing its move line, each in the header's words", async () => {
    const MOVE_FEE =
      'A row with disposed_on but no proceeds holds the units a Coins moved entry paid as its network fee, and leaves past_holding_rule empty. This file does not say whether your country treats that fee as a disposal.';
    const MOVE_ROWS =
      'A move row lists units sent from venue to to_venue. units_received is what arrived. units less units_received is the network fee, paid in the coin.';
    const moved = (all: readonly Entry[]): Entry[] => {
      const coin = all.find((each) => each.kind === 'dca')?.coin as Entry['coin'];
      return [
        ...all,
        aMove({
          id: 'd0000000-0000-4000-8000-000000000001' as Entry['id'],
          coin,
          venue: null,
          date: '2026-09-10' as CalendarDate,
        }),
      ];
    };
    // held_at and moved_on are columns of every per-lot file, so their line is there with or without a move.
    const still = await mount(withPlan({}));
    expect(headerOf((await exportYear(still, '2026 (still running)')).content)).toContain(textCell(HELD_AT));
    cleanup();
    const pt = await mount(withPlan({}, moved));
    const lots = (await exportYear(pt, '2026 (still running)')).content;
    expect(headerOf(lots)).toContain(textCell(MOVE_FEE));
    expect(headerOf(lots)).toContain(textCell(HELD_AT));
    expect(headerOf(lots)).not.toContain(textCell(MOVE_ROWS));
    const fee = rowsOf(lots).filter((row) => row.disposed_on === '2026-09-10');
    expect(fee.map((row) => [row.units, row.proceeds, row.held_at])).toEqual([['0.0001', '', '']]);
    expect(rowsOf(lots).some((row) => row.held_at === 'Ledger' && row.moved_on === '2026-09-10')).toBe(true);
    noSemicolon(lots);
    cleanup();
    const gb = await mount(withPlan({ country: 'GB' as Plan['country'], payCurrency: 'GBP' }, moved));
    const pool = (await exportYear(gb, '2026 to 2027 (still running)')).content;
    expect(headerOf(pool)).toContain(textCell(MOVE_ROWS));
    expect(headerOf(pool)).not.toContain(textCell(MOVE_FEE));
    expect(headerOf(pool)).not.toContain(textCell(HELD_AT));
    expect(
      rowsOf(pool)
        .filter((row) => row.kind === 'move')
        .map((row) => [row.to_venue, row.units_received]),
    ).toEqual([['Ledger', '0.0099']]);
    noSemicolon(pool);
  });

  it('a raw or pooled listing with a network fee in the year says the file does not say whether the fee is a disposal; without one it does not', async () => {
    const MOVE_FEE_RAW = textCell('This file does not say whether your country treats that fee as a disposal.');
    const MOVE_ROWS = textCell(
      'A move row lists units sent from venue to to_venue. units_received is what arrived. units less units_received is the network fee, paid in the coin.',
    );
    const MOVE_FEE = textCell(
      'A row with disposed_on but no proceeds holds the units a Coins moved entry paid as its network fee, and leaves past_holding_rule empty. This file does not say whether your country treats that fee as a disposal.',
    );
    // The fixture sells ETH on 2026-09-20, so every ETH entry to the year's end is listed, a move before the year too.
    const withMove =
      (patch: Partial<Entry>) =>
      (all: readonly Entry[]): Entry[] => [
        ...all,
        aMove({
          id: 'd0000000-0000-4000-8000-000000000003' as Entry['id'],
          coin: all.find((each) => each.kind === 'sell')?.coin as Entry['coin'],
          venue: null,
          ...patch,
        }),
      ];
    const gb = { country: 'GB' as Plan['country'], payCurrency: 'GBP' } as const;
    const listing = async (patch: Partial<Entry>) => {
      const platform = await mount(withPlan(gb, withMove(patch)));
      const content = (await exportYear(platform, '2026 to 2027 (still running)')).content;
      cleanup();
      const moves = rowsOf(content).filter((row) => row.kind === 'move');
      return { header: headerOf(content), moves: moves.map((row) => [row.date, row.units, row.units_received]) };
    };
    const inYear = await listing({ date: '2026-09-10' as CalendarDate });
    expect(inYear.moves).toEqual([['2026-09-10', '0.01', '0.0099']]);
    expect(inYear.header).toContain(MOVE_FEE_RAW);
    expect(inYear.header.indexOf(MOVE_FEE_RAW)).toBeGreaterThan(inYear.header.indexOf(MOVE_ROWS));
    expect(inYear.header).not.toContain(MOVE_FEE);
    const before = await listing({ date: '2026-04-05' as CalendarDate });
    expect(before.moves).toEqual([['2026-04-05', '0.01', '0.0099']]);
    expect(before.header).toContain(MOVE_ROWS);
    expect(before.header).not.toContain(MOVE_FEE_RAW);
    const noFee = await listing({ date: '2026-09-10' as CalendarDate, received: '0.01' as Entry['units'] });
    expect(noFee.moves).toEqual([['2026-09-10', '0.01', '0.01']]);
    expect(noFee.header).toContain(MOVE_ROWS);
    expect(noFee.header).not.toContain(MOVE_FEE_RAW);
    const pt = await mount(withPlan({}, withMove({ date: '2026-09-10' as CalendarDate })));
    const lots = headerOf((await exportYear(pt, '2026 (still running)')).content);
    expect(lots).toContain(MOVE_FEE);
    expect(lots.split('\n')).not.toContain(MOVE_FEE_RAW);
  });

  // Several fee rows can come from one Coins moved entry, so the line names each row's own date, never "those dates".
  it("the per-lot header's line for several such rows names each row's disposed_on date", () => {
    const t = createTranslator({ locale: 'en', messages: { settings }, namespace: 'settings.data.taxYear.file' });
    expect(t('feeAtDestination', { count: 2, figure: '2' })).toBe(
      "In 2 rows, the Log took a Coins moved entry's network fee from units already at the venue the coins went to. " +
        "On each row's disposed_on date the Log shows too few units outside its held_at venue for what its " +
        'Coins moved entry sent. Check the Coins moved entry of each of those rows in the Log.',
    );
  });

  // ADR-0055: a move that finds nothing outside its destination pays its fee from the lots already there.
  it('the per-lot header counts the rows whose network fee came from the destination', async () => {
    const AT_DESTINATION =
      "In 1 row, the Log took a Coins moved entry's network fee from units already at the venue the coins went to. " +
      'On that date the Log shows too few units outside that venue for what the entry sent. ' +
      'Check that Coins moved entry in the Log.';
    const atLedger = (all: readonly Entry[]): Entry[] => {
      const coin = all.find((each) => each.kind === 'dca')?.coin as Entry['coin'];
      return [
        ...all.map((each) => (each.coin === coin ? { ...each, venue: 'Ledger' } : each)),
        aMove({ id: 'd0000000-0000-4000-8000-000000000002' as Entry['id'], coin, date: '2026-09-10' as CalendarDate }),
      ];
    };
    const pt = await mount(withPlan({}, atLedger));
    const lots = (await exportYear(pt, '2026 (still running)')).content;
    expect(headerOf(lots)).toContain(textCell(AT_DESTINATION));
    expect(headerOf(lots)).not.toContain('that no logged purchase covered');
    const fee = rowsOf(lots).filter((row) => row.disposed_on === '2026-09-10');
    expect(fee.map((row) => [row.units, row.held_at])).toEqual([['0.0001', 'Ledger']]);
    expect(fee.every((row) => row.acquired_on !== '')).toBe(true);
    cleanup();
    const still = await mount(withPlan({}));
    expect(headerOf((await exportYear(still, '2026 (still running)')).content)).not.toContain(textCell(AT_DESTINATION));
  });

  // France's and the Netherlands' files with every line that applies: a one-tap entry, a held entry with no
  // cost before the sale and in the year, the running year.
  const flaggedModel = (all: readonly Entry[]): Entry[] => [
    ...all.map((each, index) => (index === 1 ? { ...each, source: 'one-tap' as const } : each)),
    heldNoCost(all, '2026-02-01', '0.01'),
  ];

  it('with every flag set, no header cell of the French or Dutch file holds a semicolon or the word wealth', async () => {
    const files: Record<string, string> = {};
    for (const country of ['FR', 'NL']) {
      const platform = await mount(withPlan({ country: country as Plan['country'] }, flaggedModel));
      const file = await exportYear(platform, '2026 (still running)');
      expect(file.name).toBe(`proof-of-calm-tax-year-2026-${country}-2026-10-20.csv`);
      files[country] = file.content;
      noSemicolon(file.content);
      expect(`${file.name}\n${headerOf(file.content)}`).not.toMatch(/wealth/iu);
      cleanup();
    }
    const fr = headerOf(files.FR ?? '');
    expect(fr).toContain('held_without_cost_to_date: how many Coins added entries');
    expect(fr).toContain(
      "units_estimated yes: the sale or a holding row in its block counts units that Proof of Calm's",
    );
    expect(fr).toContain('The tax year ends on 2026-12-31. This file shows your log as of 2026-10-20.');
    const nl = headerOf(files.NL ?? '');
    expect(nl).toContain('held_units counts the units of Coins added entries dated in this year.');
    expect(nl).toContain('An empty held_cost means a Coins added entry has no recorded cost, not a cost of zero.');
    expect(nl).toContain("Some units come from Proof of Calm's Bought as planned button");
    // The fee_units column is in every Dutch file, so its line is too, as the value columns' line.
    expect(nl).toContain("fee_units: units the year's Coins moved entries paid as network fees, in the coin.");
    for (const header of [fr, nl]) {
      for (const dropped of ['matched', 'eligible_from', 'per venue']) {
        expect(header).not.toContain(dropped);
      }
      // Any space: a shown text joins a form name to its number with U+00A0, the file-only lotRuleNote with U+0020
      // (docs/CONTENT-STYLE.md §4).
      expect(header).not.toMatch(/box\s3/i);
      expect(header).not.toContain('Check figures before any tax or financial use');
    }
  });

  it("a hand-typed sale whose block holds a one-tap buy of another coin gets the French block's estimate line", async () => {
    // The fixture's ETH sale is typed by hand; its BTC holding row counts the one-tap BTC buy of 2026-04-05.
    const oneTapBtc = (all: readonly Entry[]) =>
      all.map((each, index) => (index === 2 ? { ...each, source: 'one-tap' as const } : each));
    const platform = await mount(withPlan({ country: 'FR' as Plan['country'] }, oneTapBtc));
    const { content } = await exportYear(platform, '2026 (still running)');
    const rows = rowsOf(content);
    // The sale row carries its block's flag: no estimated ETH, but the BTC holding row counts the one-tap buy.
    expect(rows.find((row) => row.row === 'holding' && row.coin === 'ETH')?.units_estimated).toBe('no');
    expect(rows.find((row) => row.row === 'holding' && row.coin === 'BTC')?.units_estimated).toBe('yes');
    expect(rows.find((row) => row.row === 'sale')?.units_estimated).toBe('yes');
    expect(headerOf(content)).toContain(
      textCell(
        "units_estimated yes: the sale or a holding row in its block counts units that Proof of Calm's Bought as " +
          "planned button filled in from the day's price, not from your exchange's confirmation. Any fee or venue it " +
          'copied came from your latest purchase or sale that recorded one.',
      ),
    );
    expect(headerOf(content)).not.toContain('Bought as planned button filled in the units');
  });

  it('the French cost line names the Coins added entries whose recorded cost it sums', async () => {
    const heldWithCost = (all: readonly Entry[]): Entry[] => [
      ...all,
      { ...heldNoCost(all, '2026-02-01', '0.01'), amount: '5000' as Entry['amount'] },
    ];
    const platform = await mount(withPlan({ country: 'FR' as Plan['country'] }, heldWithCost));
    const { content } = await exportYear(platform, '2026 (still running)');
    expect(rowsOf(content).find((row) => row.row === 'sale')?.purchase_costs_to_date).toBe('6700.00');
    expect(headerOf(content)).toContain(
      textCell(
        'purchase_costs_to_date sums the amounts of the purchases and the recorded costs of the Coins added entries ' +
          'logged before each sale, and purchase_fees_to_date their fees. Neither is reduced by earlier sales. ' +
          'Amounts are as you logged them, whether or not they include a fee.',
      ),
    );
  });

  // core's cession takes sale_price from the sale's amount as stored: a sale logged before the before-fees labels
  // (ADR-0056) may hold the amount after its fee, one logged since holds it before.
  it('the French sale_price line says the amount is as logged, fee deducted or not, and names sale_fee', async () => {
    const platform = await mount(withPlan({ country: 'FR' as Plan['country'] }));
    const { content } = await exportYear(platform, '2026 (still running)');
    const cells = headerOf(content).split('\n');
    const costs = cells.findIndex((cell) => cell.includes('purchase_costs_to_date sums'));
    expect(cells[costs + 1]).toBe(
      textCell(
        "sale_price is each sale's amount as you logged it, whether or not a fee was deducted from it, and sale_fee its fee.",
      ),
    );
  });

  it('with the switch off, the Dutch file of an ended year names the year-end column and leaves every held value empty', async () => {
    publish.csv = false;
    const platform = await mount(withPlan({ country: 'NL' as Plan['country'] }, yearEarlier));
    const { content } = await exportYear(platform, '2025');
    expect(headerOf(content)).toContain(
      textCell(
        'units_on_01-01 is your log at the start of 2025-01-01, which is the end of 2024-12-31. ' +
          'units_on_12-31 is your log at the end of 2025-12-31.',
      ),
    );
    const rows = rowsOf(content);
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows.filter((each) => each.row === 'coin')) {
      for (const day of ['01-01', '12-31']) {
        expect(row[`value_on_${day}`]).toBe(row[`units_on_${day}`] === '0' ? '0.00' : '');
      }
    }
    expect(rows.find((row) => row.row === 'total')?.['value_on_12-31']).toBe('');
    expect(rows.find((row) => row.coin === 'BTC')?.['units_on_12-31']).not.toBe('');
  });

  it('a plan changed from the United Kingdom to France or the Netherlands keeps the currency line', async () => {
    // Change country sets the new country's currency and converts nothing (#10 decides the build).
    for (const country of ['FR', 'NL']) {
      for (const [payCurrency, line] of [
        ['EUR', 'Amounts from your log are as you logged them and are not converted. Your pay currency is EUR.'],
        ['GBP', 'Amounts from your log are as you logged them and are not converted to EUR. Your pay currency is GBP.'],
      ] as const) {
        const platform = await mount(withPlan({ country: country as Plan['country'], payCurrency }));
        const header = headerOf((await exportYear(platform, '2026 (still running)')).content);
        expect(header).toContain(line);
        expect(header).not.toMatch(/Amounts (are )?in (EUR|GBP)/u);
        expect(header).not.toMatch(/in (your|the) pay currency/u);
        cleanup();
      }
    }
  });

  it("no line of the app's own header copy holds a semicolon, whichever the code picks", () => {
    for (const line of Object.values(settings.data.taxYear.file)) expect(line).not.toContain(';');
  });
});

// D11 (docs/DOMAIN.md §3.13): for France and the Netherlands, while the switch is on, one line under the button says
// how far the reference closes of the log's coins reach and which coins have none; nothing while the index loads or
// after it fails, and nothing for a per-lot country. Synthetic indexes: no exchange's dates.
describe('TaxYearExport with the reference closes line', { timeout: 60_000 }, () => {
  const indexOf =
    (lasts: Readonly<Record<string, string>>): NonNullable<NonNullable<Loaders>['loadIndex']> =>
    async () => ({
      ok: true,
      value: {
        currency: 'EUR',
        coins: Object.entries(lasts).map(([coin, last]) => ({ coin, first: '2025-12-31', last })),
      } as DatasetIndex,
    });
  const french = withPlan({ country: 'FR' as Plan['country'] });
  const dutch = withPlan({ country: 'NL' as Plan['country'] });
  const line = () => screen.queryByText(/reference closes/u);
  /** The line once shown, its no-break spaces (the screen date's) read as spaces. */
  const shownLine = async () => (await screen.findByText(/reference closes/u)).textContent?.replace(/\s/gu, ' ');

  it('reaches the earliest last close among the log coins, under the button', async () => {
    await mount(french, {
      loaders: { loadIndex: indexOf({ BTC: '2026-12-31', ETH: '2026-11-30', SOL: '2026-01-31' }) },
    });
    expect(await shownLine()).toBe(
      "The file's values are estimates from reference closes, which are reference values, not prices traded at. Every coin in your log has reference closes to at least 30 Nov 2026.",
    );
    const button = screen.getByRole('button', { name: 'Export tax-year CSV' });
    expect(button.compareDocumentPosition(line() as Node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('says the earliest last close as a lower bound, while the file values BTC at its later close', async () => {
    const snapshot = withPlan({ country: 'NL' as Plan['country'] }, (all) => [...all, BEFORE_YEAR]);
    const platform = await mount(snapshot, {
      nowMs: YEAR_ENDED,
      loaders: { loadCloses: fixtureCloses, loadIndex: indexOf({ BTC: '2026-12-31', ETH: '2026-11-30' }) },
    });
    expect(await shownLine()).toBe(
      "The file's values are estimates from reference closes, which are reference values, not prices traded at. Every coin in your log has reference closes to at least 30 Nov 2026.",
    );
    const btc = rowsOf((await exportYear(platform, '2026')).content).find((row) => row.coin === 'BTC');
    // 0.02415 BTC at the synthetic close of 70000 dated 2026-12-31, a month past the line's date.
    expect(btc?.['value_on_12-31']).toBe('1690.50');
  });

  it('names a log coin the index does not hold, without "yet"', async () => {
    await mount(dutch, { loaders: { loadIndex: indexOf({ BTC: '2026-12-31' }) } });
    expect(await shownLine()).toBe(
      "The file's values are estimates from reference closes, which are reference values, not prices traded at. There are no reference closes for ETH, so its value cells are empty. Every other coin in your log has reference closes to at least 31 Dec 2026.",
    );
  });

  // A deleted entry stays in the store for the undo window and sync; its coin is not in the log the file reads.
  const deletedXyz = {
    ...extra(3, 'extra', '2026-03-05', '50', '1'),
    coin: 'XYZ',
    deletedAt: '2026-03-06T10:00:00.000Z',
  } as Entry;
  it.each([
    ['lowers the date', { BTC: '2026-12-31', ETH: '2026-12-31', XYZ: '2026-01-31' }],
    ['is named', { BTC: '2026-12-31', ETH: '2026-12-31' }],
  ])("a deleted entry's coin outside the plan neither %s", async (_, lasts) => {
    await mount(
      withPlan({ country: 'FR' as Plan['country'] }, (all) => [...all, deletedXyz]),
      {
        loaders: { loadIndex: indexOf(lasts) },
      },
    );
    expect(await shownLine()).toBe(
      "The file's values are estimates from reference closes, which are reference values, not prices traded at. Every coin in your log has reference closes to at least 31 Dec 2026.",
    );
  });

  // A plan coin with no live entry is not in the log: the line reads the live entries' coins only.
  const SOL = { id: 'SOL', name: 'Solana', geckoId: 'solana', decimals: 9 } as Plan['coins'][number];
  const withSol = (entries?: (all: readonly Entry[]) => Entry[]) =>
    withPlan({ country: 'FR' as Plan['country'], coins: [...(french.plan as Plan).coins, SOL] }, entries);
  const deletedSol = { ...deletedXyz, coin: 'SOL' } as Entry;
  it.each([
    ['without a series, is not named', withSol(), { BTC: '2026-12-31', ETH: '2026-12-31' }],
    [
      'with an earlier series, does not lower the date',
      withSol(),
      { BTC: '2026-12-31', ETH: '2026-12-31', SOL: '2026-01-31' },
    ],
    [
      'whose only entry is deleted, is not named',
      withSol((all) => [...all, deletedSol]),
      { BTC: '2026-12-31', ETH: '2026-12-31' },
    ],
  ])('a plan coin with no live entry, %s', async (_, snapshot, lasts) => {
    await mount(snapshot, { loaders: { loadIndex: indexOf(lasts) } });
    expect(await shownLine()).toBe(
      "The file's values are estimates from reference closes, which are reference values, not prices traded at. Every coin in your log has reference closes to at least 31 Dec 2026.",
    );
  });

  it("names the log's coins without closes in the plan's coin order", async () => {
    const plan = french.plan as Plan;
    await mount(withPlan({ ...plan, coins: [...plan.coins].reverse() }), {
      loaders: { loadIndex: indexOf({ SOL: '2026-12-31' }) },
    });
    expect(await shownLine()).toBe(
      'There are no reference closes for ETH and BTC, so their value cells in the file are empty.',
    );
  });

  it("says the log in German as 'im Protokoll', never 'in Ihrem Protokoll', in both branches", () => {
    const t = createTranslator({ locale: 'de', messages: { settings: germanSettings }, namespace: 'settings.data' });
    const lines = [0, 1].map((count) =>
      t('taxYear.closes', { date: '30. Nov. 2026', coins: count === 0 ? '' : 'ETH', count }),
    );
    expect(lines[0]).toContain('Jeder Coin im Protokoll hat Referenzschlusskurse');
    expect(lines[1]).toContain('Jeder andere Coin im Protokoll hat Referenzschlusskurse');
    for (const text of lines) expect(text).not.toContain('Ihrem Protokoll');
  });

  it('with no log coin in the index, says the file has no reference closes for them', async () => {
    await mount(french, { loaders: { loadIndex: indexOf({ SOL: '2026-12-31' }) } });
    expect(await shownLine()).toBe(
      'There are no reference closes for BTC and ETH, so their value cells in the file are empty.',
    );
  });

  it('shows nothing while the index loads, then the line', async () => {
    const held = deferred<void>();
    const loadIndex = indexOf({ BTC: '2026-12-31', ETH: '2026-12-31' });
    await mount(french, {
      loaders: {
        loadIndex: async () => {
          await held.promise;
          return loadIndex();
        },
      },
    });
    await yearSelect();
    expect(line()).toBeNull();
    await act(async () => held.settle());
    expect(await screen.findByText(/reference closes/u)).toBeTruthy();
  });

  it.each([
    ['fails', async () => ({ ok: false as const, error: { kind: 'offline' as const } })],
    ['throws', async () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('shows nothing when the index read %s', async (_, loadIndex) => {
    const read = vi.fn(loadIndex);
    await mount(french, { loaders: { loadIndex: read } });
    await yearSelect();
    await vi.waitFor(() => expect(read).toHaveBeenCalledOnce(), { timeout: 15_000 });
    await act(async () => {});
    expect(line()).toBeNull();
  });

  it('reads no index for a per-lot country (Portugal)', async () => {
    const loadIndex = vi.fn(fixtureIndex);
    await mount(fixtureSnapshot(), { loaders: { loadIndex } });
    await yearSelect();
    await act(async () => {});
    expect(loadIndex).not.toHaveBeenCalled();
    expect(line()).toBeNull();
  });

  it('reads no index while the csv switch is off', async () => {
    publish.csv = false;
    const loadIndex = vi.fn(fixtureIndex);
    await mount(french, { loaders: { loadIndex } });
    await yearSelect();
    await act(async () => {});
    expect(loadIndex).not.toHaveBeenCalled();
    expect(line()).toBeNull();
  });
});
