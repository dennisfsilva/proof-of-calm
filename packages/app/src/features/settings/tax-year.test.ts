import { COUNTRY_CODES, countryRules, loadProfile, loadProfiles } from '@proofofcalm/content';
import { type CalendarDate, type CountryCode, type Entry, type Plan, taxYearEndingIn } from '@proofofcalm/core';
import type { Dataset } from '@proofofcalm/data';
import { createTranslator } from 'use-intl/core';
import { describe, expect, it, vi } from 'vitest';
import { headerTexts } from '../../../../content/src/header-validate.ts';
import { type LoadFileCloses, loadFileCloses } from '../../lib/closes/file-closes';
import { closesPath, ratesPath } from '../../lib/closes/reference-closes';
import type { Snapshot } from '../../lib/ports';
import { fixtureSnapshot } from '../../lib/services/fixtures';
import { createTestServices, preloadLazyModules, recordingPlatform } from '../../lib/services/testing';
import germanCountries from '../../messages/de/countries.json';
import german from '../../messages/de/settings.json';
import englishCountries from '../../messages/en/countries.json';
import english from '../../messages/en/settings.json';
import portugueseCountries from '../../messages/pt-PT/countries.json';
import portuguese from '../../messages/pt-PT/settings.json';
import frFile from './fixtures/tax-year-2026-FR.csv?raw';
import frValued from './fixtures/tax-year-2026-FR-valued.csv?raw';
import nlFile from './fixtures/tax-year-2026-NL.csv?raw';
import nlValued from './fixtures/tax-year-2026-NL-valued.csv?raw';
import ptFile from './fixtures/tax-year-2026-PT.csv?raw';
import { closesFetcher } from './fixtures/tax-year-closes';
import { downloadTaxYear, HEADER_LANGUAGES, type TaxYearOptions } from './tax-year';

// D10 (docs/DOMAIN.md §3.13): the tax-year file's header lines follow the UI language, and none holds a `;`, the
// list separator a spreadsheet in a comma-decimal locale splits a cell on. A line is a message of
// `settings.data.taxYear.file`, filled with the country's name, its sources, dates, counts and codes, or one of the
// profile's texts in the file's language (the lot note, the holding rule's conditions).
// packages/content refuses a `;` in every profile text `headerTexts` names (`header-semicolon`).
// The drift case below keeps that list the header's.

// The valued files' tests compare whole files, made from the literal profiles of fixtures/tax-year-profiles.ts (a
// content review may change the live ones); every other test reads the live profiles.
const literal = vi.hoisted(() => ({ on: false }));
vi.mock('@proofofcalm/content', async (original) => {
  const content = await (await import('../../lib/services/testing-modules')).profilesInMemory(
    await original<typeof import('@proofofcalm/content')>(),
  );
  const { TAX_YEAR_PROFILES } = await import('./fixtures/tax-year-profiles');
  const fixed = (code: string) => (literal.on ? TAX_YEAR_PROFILES[code as keyof typeof TAX_YEAR_PROFILES] : undefined);
  return {
    ...content,
    loadProfile: async (...args: Parameters<typeof content.loadProfile>) =>
      fixed(args[0]) ?? content.loadProfile(...args),
  };
});

await preloadLazyModules();

const LANGUAGES = { en: english, 'pt-PT': portuguese, de: german } as const;
const COUNTRIES = { en: englishCountries, 'pt-PT': portugueseCountries, de: germanCountries } as const;
type Language = keyof typeof LANGUAGES;
const LANGUAGE_TAGS = Object.keys(LANGUAGES) as Language[];

/** A header line as the file holds it, one `textCell`, back to its text. */
const uncell = (line: string) => (line.startsWith('"') ? line.slice(1, -1).replaceAll('""', '"') : line);
const FILE = 'settings.data.taxYear.file';

/** Every string of a message tree or a profile, each ICU branch inside its source text. */
const strings = (tree: unknown): string[] => {
  if (typeof tree === 'string') return [tree];
  return typeof tree === 'object' && tree !== null ? Object.values(tree).flatMap(strings) : [];
};

const rules = async (code: CountryCode) => {
  const profile = await loadProfile(code);
  return profile === null ? null : countryRules(profile);
};

/** The fixture in `country`, with a one-tap entry and a held entry with no cost, so the flagged lines are written. */
function flagged(country: string): Snapshot {
  const snapshot = fixtureSnapshot();
  const first = snapshot.entries[0] as Entry;
  return {
    ...snapshot,
    plan: { ...(snapshot.plan as Plan), country: country as Plan['country'] },
    entries: [
      ...snapshot.entries.map((each, index) => (index === 1 ? { ...each, source: 'one-tap' as const } : each)),
      {
        ...first,
        id: 'b0000000-0000-4000-8000-000000000002' as Entry['id'],
        kind: 'held',
        date: '2026-02-01' as CalendarDate,
        units: '0.01' as Entry['units'],
        amount: null,
      },
    ],
  };
}

/**
 * The header of the running year's file of `country` on a screen in `language`, its words in `words` (the screen's
 * own, or English's where a language's messages write no header).
 */
async function header(country: CountryCode, language: Language, words: Language = language): Promise<string> {
  const snapshot = flagged(country);
  const platform = recordingPlatform();
  const services = createTestServices({ snapshot, platform, rules, language });
  await services.start();
  await vi.waitFor(() => expect(services.ui.getState().rules?.country).toBe(country));
  const loaded = services.ui.getState().rules?.rules;
  if (loaded === undefined || loaded === null) throw new Error(`no rules for ${country}`);
  const t = {
    file: createTranslator({ locale: words, messages: { settings: LANGUAGES[words] }, namespace: FILE }),
    countries: createTranslator({
      locale: language,
      messages: { countries: COUNTRIES[language] },
      namespace: 'countries',
    }),
    language: words,
  };
  const endingIn = taxYearEndingIn(services.ui.getState().today, loaded.taxYear);
  const plan = { plan: snapshot.plan as Plan, entries: snapshot.entries };
  await downloadTaxYear(services, plan, endingIn, t);
  const content = platform.calls.downloads[0]?.content ?? '';
  return content.slice(0, content.indexOf('\n\n'));
}

describe('the tax-year header lines', () => {
  it.each(LANGUAGE_TAGS)('hold no ";" in any %s message or branch', (language) => {
    const file = LANGUAGES[language].data.taxYear.file;
    expect(strings(file).filter((text) => text.includes(';'))).toEqual([]);
  });

  it.each(COUNTRY_CODES)(
    "%s's English header copies no profile text but the ones packages/content checks for a ';'",
    async (code) => {
      const profile = (await loadProfiles('en')).find((each) => each.code === code);
      if (profile === undefined) throw new Error(`no ${code} profile`);
      const checked = headerTexts(profile).map(([, text]) => text);
      const lines = (await header(code, 'en')).split('\n').map(uncell);
      // A line the profile's prose fills, or a URL among the review line's words. Dates, codes and keys, which the
      // schema shapes, hold no space and cannot hold a `;`.
      const pieces = new Set([...lines, ...lines.flatMap((line) => line.split(/,? /))]);
      const copied = strings(profile).filter(
        (text) => (text.includes(' ') || text.startsWith('https://')) && pieces.has(text),
      );
      expect(copied.length).toBeGreaterThan(0);
      expect(copied.filter((text) => !checked.includes(text))).toEqual([]);
    },
  );

  it.each(COUNTRY_CODES.flatMap((code) => LANGUAGE_TAGS.map((language) => [code, language] as const)))(
    '%s\'s file in %s opens with header lines, none holding a ";"',
    async (code, language) => {
      const lines = (await header(code, language)).split('\n').map(uncell);
      expect(lines.length).toBeGreaterThan(5);
      expect(lines.filter((line) => line.includes(';'))).toEqual([]);
    },
  );

  // English names the country by its `for` form (docs/CONTENT-STYLE.md §3, the Tax-year file header row), as pt-PT
  // does, so "the Netherlands" and "the United States" keep their article; the title keeps the bare name as a label.
  it('the English lines name the country with its article: the review, holding and plan-rule lines', async () => {
    const dutch = (await header('NL', 'en')).split('\n').map(uncell);
    // The saved file opens with a byte order mark before the title.
    expect(dutch[0]).toMatch(/^﻿Proof of Calm tax-year file · Netherlands · /u);
    expect(dutch[3]).toMatch(/^Rules for the Netherlands reviewed on \d{4}-\d{2}-\d{2} · general information/u);
    const british = (await header('GB', 'en')).split('\n').map(uncell);
    expect(british[3]).toMatch(/^Rules for the United Kingdom reviewed on /u);
    const american = (await header('US', 'en')).split('\n').map(uncell);
    expect(american[3]).toMatch(/^Rules for the United States reviewed on /u);
    expect(american).toContain(
      'eligible_from: the first day past the holding rule for the United States (1 year). Computed from your dates, not tax advice.',
    );
    expect(american).toContain('Your plan uses its own holding rule. This file uses the rule for the United States.');
  });

  // German names the country by its `for` form too (`für die Niederlande`, `für das Vereinigte Königreich`), and
  // dates each review with `Stand:`, never `geprüft` (docs/CONTENT-STYLE.md §10).
  it('the German lines name the country by its for form: the review, holding and plan-rule lines', async () => {
    const dutch = (await header('NL', 'de')).split('\n').map(uncell);
    expect(dutch[0]).toMatch(/^﻿Proof of Calm: Datei für das Steuerjahr · Niederlande · /u);
    expect(dutch[3]).toMatch(
      /^Regeln für die Niederlande, Stand: \d{4}-\d{2}-\d{2} · allgemeine Informationen, keine Beratung/u,
    );
    const british = (await header('GB', 'de')).split('\n').map(uncell);
    expect(british[0]).toBe(
      '﻿Proof of Calm: Datei für das Steuerjahr · Vereinigtes Königreich · 2026-04-06 bis 2027-04-05',
    );
    expect(british[3]).toMatch(/^Regeln für das Vereinigte Königreich, Stand: /u);
    const portugal = (await header('PT', 'de')).split('\n').map(uncell);
    expect(portugal[3]).toMatch(/^Regeln für Portugal, Stand: /u);
    expect(portugal).toContainEqual(
      expect.stringMatching(/^eligible_from: der erste Tag nach der Haltefrist für Portugal \(365 Tage\)\. /u),
    );
    const germany = (await header('DE', 'de')).split('\n').map(uncell);
    expect(germany).toContain(
      'eligible_from: der erste Tag nach der Haltefrist für Deutschland (1 Jahr). past_holding_rule: ob dieser Tag bis zum Verkauf erreicht war, bei Einheiten im Bestand bis zum 2026-10-20. Aus Ihren Einträgen berechnet, keine Steuerberatung.',
    );
    expect(germany).toContain('Ihr Plan hat eine eigene Regel. Diese Datei verwendet die Haltefrist für Deutschland.');
    // France has no holding period (`kind: none`), so no line of its file names one.
    const french = (await header('FR', 'de')).split('\n').map(uncell);
    expect(french[3]).toMatch(/^Regeln für Frankreich, Stand: /u);
    expect(french.filter((line) => line.includes('Haltefrist'))).toEqual([]);
  });

  // Germany's German profile (ADR-0057, Corrections of 2026-11-25): its lot note and conditions are German lines.
  it("Germany's German file copies the German profile's lot note and conditions, none of English's", async () => {
    const lines = (await header('DE', 'de')).split('\n').map(uncell);
    const englishProfile = await loadProfile('DE');
    const germanProfile = await loadProfile('DE', 'de');
    if (englishProfile === null || germanProfile === null) throw new Error('no DE profile');
    expect(germanProfile.lotRuleNote).toMatch(/^Pro Wallet: /u);
    expect(lines).toContain(germanProfile.lotRuleNote);
    for (const condition of germanProfile.holdingRuleConditions) expect(lines).toContain(condition);
    for (const text of [englishProfile.lotRuleNote, ...englishProfile.holdingRuleConditions])
      expect(lines).not.toContain(text);
  });

  // The guard: a header's country forms come from the language of its words. A screen whose language writes no
  // header of its own gets English's words, and with them English's forms, never „für Deutschland“ in an English line.
  it('a header in English words on a German screen takes the English country forms', async () => {
    const lines = (await header('DE', 'de', 'en')).split('\n').map(uncell);
    expect(lines[0]).toMatch(/^﻿Proof of Calm tax-year file · Germany · /u);
    expect(lines[3]).toMatch(/^Rules for Germany reviewed on /u);
    expect(lines).toContain('Your plan uses its own holding rule. This file uses the rule for Germany.');
    expect(lines).toContainEqual(
      expect.stringMatching(/^eligible_from: the first day past the holding rule for Germany \(1 year\)\. /u),
    );
  });

  it('are written in the languages whose settings messages hold the whole file block', () => {
    const own = import.meta.glob<{ data?: { taxYear?: { file?: object } } }>('./messages/*.json', {
      eager: true,
      import: 'default',
    });
    const keys = Object.keys(english.data.taxYear.file).sort();
    const whole = Object.entries(own)
      .filter(
        ([, tree]) =>
          Object.keys(tree.data?.taxYear?.file ?? {})
            .sort()
            .join() === keys.join(),
      )
      .map(([path]) => /([^/]+)\.json$/u.exec(path)?.[1] ?? '');
    expect([...HEADER_LANGUAGES].sort()).toEqual(whole.sort());
  });

  it("PT's pt-PT file holds the pt-PT profile's lot note on line 6 and its conditions from line 8, none with a ';'", async () => {
    // The profile in pt-PT, its overlay over English (ADR-0057): a review may change the texts and their count.
    const portugal = await loadProfile('PT', 'pt-PT');
    if (portugal === null) throw new Error('no PT profile');
    const lines = (await header('PT', 'pt-PT')).split('\n').map(uncell);
    const translated = [lines[5], ...lines.slice(7, 7 + portugal.holdingRuleConditions.length)];
    expect(translated).toEqual([portugal.lotRuleNote, ...portugal.holdingRuleConditions]);
    expect(translated.filter((line) => line?.includes(';'))).toEqual([]);
  });
});

// The French and Dutch files' value cells from the reference closes (docs/DOMAIN.md §3.13), over the synthetic closes
// of fixtures/tax-year-closes.ts and the literal profiles; `csv` stands for the data package's switch.
describe('the tax-year files with reference closes', () => {
  const WORDS = {
    file: createTranslator({ locale: 'en', messages: { settings: english }, namespace: FILE }),
    countries: createTranslator({ locale: 'en', messages: { countries: englishCountries }, namespace: 'countries' }),
    language: 'en' as const,
  };
  const fromFixture = (offline: readonly string[] = []) =>
    vi.fn<LoadFileCloses>((coins, currency) => loadFileCloses(coins, currency, closesFetcher(offline)));
  const entry = (n: number, kind: Entry['kind'], date: string, coin: string, amount: string, units: string) =>
    ({
      ...(fixtureSnapshot().entries[0] as Entry),
      id: `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
      kind,
      date,
      coin,
      amount,
      units,
    }) as Entry;
  // A BTC sale on 2026-10-10, a day ETH has no close; a BTC purchase before 2026, held on its eve.
  const LATER_SALE = entry(1, 'sell', '2026-10-10', 'BTC', '100', '0.002');
  const BEFORE_YEAR = entry(2, 'extra', '2025-12-05', 'BTC', '100', '0.002');
  const YEAR_ENDED = Date.UTC(2027, 0, 15, 10);

  /** The file of 2026 saved for the fixture plan in `country`, with `entries` added, BOM removed. */
  async function saved(
    country: string,
    options: TaxYearOptions,
    { plan = {}, entries = [], nowMs }: { plan?: Partial<Plan>; entries?: Entry[]; nowMs?: number } = {},
  ) {
    literal.on = true;
    try {
      const base = fixtureSnapshot();
      const snapshot = {
        ...base,
        plan: { ...(base.plan as Plan), country: country as Plan['country'], ...plan },
        entries: [...base.entries, ...entries],
      };
      const platform = recordingPlatform();
      const services = createTestServices({ snapshot, platform, rules, language: 'en', ...(nowMs ? { nowMs } : {}) });
      await services.start();
      await vi.waitFor(() => expect(services.ui.getState().rules?.country).toBe(country));
      const data = { plan: snapshot.plan, entries: snapshot.entries };
      const done = await downloadTaxYear(services, data, 2026, WORDS, options);
      return { done, content: (platform.calls.downloads[0]?.content ?? '').slice(1) };
    } finally {
      literal.on = false;
    }
  }
  const headerLines = (content: string) => content.slice(0, content.indexOf('\n\n')).split('\n').map(uncell);
  const t = WORDS.file;

  it('with csv on, the FR file equals tax-year-2026-FR-valued.csv', async () => {
    const loadCloses = fromFixture();
    const { content } = await saved('FR', { csv: true, loadCloses }, { entries: [LATER_SALE] });
    expect(loadCloses).toHaveBeenCalledExactlyOnceWith(['BTC', 'ETH'], 'EUR');
    expect(content).toBe(frValued);
    const lines = headerLines(content);
    expect(lines).toContain(t('credit', { sources: 'mean', fx: 'none' }));
    expect(lines).toContain(t('noClose', { coin: 'ETH', dates: '2026-10-10' }));
    expect(lines).not.toContain(t('cessionPrices'));
    expect(lines[2]).toBe(
      'Amounts from your log are as you logged them and are not converted. Your pay currency is EUR.',
    );
  });

  it("the NL file of an ended year fills value_on_01-01 at the eve's close and value_on_12-31", async () => {
    const { content } = await saved(
      'NL',
      { csv: true, loadCloses: fromFixture() },
      { entries: [BEFORE_YEAR], nowMs: YEAR_ENDED },
    );
    expect(content).toBe(nlValued);
    // BTC: 0.002 at 50000 on the eve, 0.02415 at 70000 (Kraken's alone) on 2026-12-31; ETH: 0.119 at 3000.
    expect(content).toContain('\ncoin,BTC,0.002,100.00,');
    expect(content).toMatch(/\ncoin,BTC,.*,0\.02415,1690\.50\n/u);
    expect(content).toMatch(/\ncoin,ETH,.*,0\.119,357\.00\n/u);
    expect(headerLines(content)).toContain(t('credit', { sources: 'mixed', fx: 'none' }));
  });

  it("a USD plan's file carries ' · FX: ECB reference rates' and fxLine, and no header cell holds a ';'", async () => {
    const plan = { payCurrency: 'USD', displayCurrency: 'USD' } as const;
    const { content } = await saved('FR', { csv: true, loadCloses: fromFixture() }, { plan });
    const lines = headerLines(content);
    expect(lines).toContain('Reference closes derived from Kraken and Bitstamp public data · FX: ECB reference rates');
    expect(lines).toContain(
      "Reference closes and the values from them are in USD, converted from euros. Each close is converted at the ECB's reference rate of its date, or on a weekend or holiday at the last rate before it.",
    );
    expect(lines[2]).toBe(
      'Amounts from your log are as you logged them and are not converted to EUR. Your pay currency is USD.',
    );
    // BTC's 60000 euros at the rate of Friday 2026-09-18, 1.5, carried to the Sunday sale: 0.02215 x 90000.
    expect(content).toContain('\nholding,1,2026-09-20,BTC,0.02215,no,,,,90000,close,1993.50,');
    expect(lines.filter((line) => line.includes(';'))).toEqual([]);
  });

  // BTC's days marked as Kraken's US dollar closes converted at the ECB's rate (`from: 'USD'`, synthetic): in a USD
  // plan the fxLine follows the coins' line and says how a weekend reads, so that line leaves its second sentence out.
  it.each([
    ['a USD plan leaves the weekend sentence to the fxLine', 'USD', ''],
    ['a EUR plan keeps it', 'EUR', ' A weekend or holiday uses the last rate before it.'],
  ] as const)('a file over converted days: %s', async (_, currency, weekend) => {
    const fromUsd = vi.fn<LoadFileCloses>(async (coins, asked) => {
      const read = await loadFileCloses(coins, asked, closesFetcher());
      const usd = (day: Dataset['days'][number]) => ({ ...day, sources: 1, only: 'kraken', from: 'USD' }) as typeof day;
      const datasets = read.datasets.map((each) =>
        each.coin === 'BTC' ? { ...each, days: each.days.map(usd) } : each,
      );
      return { ...read, datasets };
    });
    const plan = { payCurrency: currency, displayCurrency: currency } as const;
    const { content } = await saved('FR', { csv: true, loadCloses: fromUsd }, { entries: [LATER_SALE], plan });
    expect(headerLines(content)).toContain(
      `BTC: Kraken's closes in US dollars, converted to euros at the ECB's reference rate of each day.${weekend}`,
    );
  });

  it("one coin's file offline still saves: the other's cells fill and the line says not every close was read", async () => {
    const loadCloses = fromFixture([closesPath('ETH' as never)]);
    const { done, content } = await saved('FR', { csv: true, loadCloses }, { entries: [LATER_SALE] });
    expect(done).toBe(true);
    expect(content).toContain('\nholding,1,2026-09-20,BTC,0.02215,no,,,,60000,close,1329.00,');
    const lines = headerLines(content);
    const unavailable =
      'Not every reference close could be read when this file was saved, so the value cells that need one are empty. Save the file again to fill them.';
    expect(lines.slice(lines.indexOf(t('format')) + 1, -1)).toEqual([
      unavailable,
      'Empty value cells for ETH: no reference close dated 2026-10-10 was available when this file was saved.',
    ]);
  });

  it("a USD plan whose rates could not be read names them, and every coin's empty cells", async () => {
    const plan = { payCurrency: 'USD', displayCurrency: 'USD' } as const;
    const loadCloses = fromFixture([ratesPath('USD')]);
    const { done, content } = await saved('FR', { csv: true, loadCloses }, { plan, entries: [LATER_SALE] });
    expect(done).toBe(true);
    const lines = headerLines(content);
    expect(lines.slice(lines.indexOf(t('format')) + 1, -1)).toEqual([
      'Not every reference close or ECB rate could be read when this file was saved, so the value cells that need one are empty. Save the file again to fill them.',
      'Empty value cells for BTC: no reference close dated 2026-09-20 was available when this file was saved.',
      'Empty value cells for ETH: no reference close dated 2026-10-10 was available when this file was saved.',
    ]);
    expect(lines.some((line) => line.startsWith('Reference closes'))).toBe(false);
  });

  it('the NL file of a year still running says value_on_12-31 and its total stay empty, and leaves them so', async () => {
    const { content } = await saved('NL', { csv: true, loadCloses: fromFixture() }, { entries: [BEFORE_YEAR] });
    expect(headerLines(content)).toContain(
      "value_on_01-01 values units_on_01-01 at each coin's reference close dated 2025-12-31, as at 00:00 UTC on the next day. value_on_12-31 and its total stay empty until the year has ended. The values are estimates to be checked and cover only the coins in this log. Reference closes are reference values, not prices traded at. A value is 0.00 where you held none, and a total is empty when one of its values is.",
    );
    const rows = content.split('\n').filter((line) => /^(coin|total),/u.test(line));
    expect(rows).toHaveLength(3);
    for (const row of rows) expect(row.endsWith(',,')).toBe(true);
    expect(content).toContain('\ncoin,BTC,0.002,100.00,');
  });

  it.each([
    ['FR', frFile],
    ['NL', nlFile],
  ])('with csv off the loader is never called and the %s file is today’s', async (country, expected) => {
    const loadCloses = fromFixture();
    expect((await saved(country, { csv: false, loadCloses })).content).toBe(expected);
    expect(loadCloses).not.toHaveBeenCalled();
  });

  it("never asks the loader for a deleted entry's coin outside the plan", async () => {
    const deleted = { ...entry(3, 'extra', '2026-03-05', 'XYZ', '50', '1'), deletedAt: '2026-03-06T10:00:00.000Z' };
    const loadCloses = fromFixture();
    await saved('FR', { csv: true, loadCloses }, { entries: [LATER_SALE, deleted as Entry] });
    expect(loadCloses).toHaveBeenCalledExactlyOnceWith(['BTC', 'ETH'], 'EUR');
  });

  // The log's coins are the live entries' coins in the plan's order: a plan coin with none is not asked for.
  const SOL = { id: 'SOL', name: 'Solana', geckoId: 'solana', decimals: 9 } as Plan['coins'][number];
  const withSol = (coins: Plan['coins']) => [...coins, SOL];
  it.each([
    ['has no entry', []],
    [
      'has only a deleted entry',
      [{ ...entry(4, 'extra', '2026-03-05', 'SOL', '50', '1'), deletedAt: '2026-03-06T10:00:00.000Z' }],
    ],
  ])('never asks the loader for a plan coin that %s', async (_, extra) => {
    const loadCloses = fromFixture();
    const coins = withSol((fixtureSnapshot().plan as Plan).coins);
    await saved('FR', { csv: true, loadCloses }, { plan: { coins }, entries: [LATER_SALE, ...(extra as Entry[])] });
    expect(loadCloses).toHaveBeenCalledExactlyOnceWith(['BTC', 'ETH'], 'EUR');
  });

  it("asks the loader for the log's coins in the plan's coin order", async () => {
    const loadCloses = fromFixture();
    const coins = [...(fixtureSnapshot().plan as Plan).coins].reverse();
    await saved('NL', { csv: true, loadCloses }, { plan: { coins }, entries: [BEFORE_YEAR] });
    expect(loadCloses).toHaveBeenCalledExactlyOnceWith(['ETH', 'BTC'], 'EUR');
  });

  it('a per-lot country never loads closes', async () => {
    const loadCloses = fromFixture();
    const { content } = await saved('PT', { csv: true, loadCloses });
    expect(content).toBe(ptFile);
    expect(loadCloses).not.toHaveBeenCalled();
    expect(headerLines(content)[2]).toBe(
      'Amounts from your log are as you logged them and are not converted. Your pay currency is EUR.',
    );
  });
});
