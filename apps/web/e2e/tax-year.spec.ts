import { readFile } from 'node:fs/promises';
import { expect, type Page } from '@playwright/test';
import {
  FIXTURE_DATES,
  type FixturePhase,
  fixtureNowMs,
  fixtureSnapshot,
} from '@proofofcalm/app/lib/services/fixtures';
import type { Entry, Plan } from '@proofofcalm/core';
import deCountries from '../../../packages/app/src/messages/de/countries.json' with { type: 'json' };
import deSettings from '../../../packages/app/src/messages/de/settings.json' with { type: 'json' };
import countries from '../../../packages/app/src/messages/en/countries.json' with { type: 'json' };
import france from '../../../packages/content/jurisdictions/fr.json' with { type: 'json' };
import britain from '../../../packages/content/jurisdictions/gb.json' with { type: 'json' };
import netherlands from '../../../packages/content/jurisdictions/nl.json' with { type: 'json' };
import portugal from '../../../packages/content/jurisdictions/pt.json' with { type: 'json' };
import { seedPlan } from './seed';
import { cspViolations, recordCspViolations, test } from './support';
import { routeTaxYearCloses } from './tax-year-closes';

// The tax-year export under Settings → Currency & data → Your data on the viewport matrix (docs/DOMAIN.md §3.13):
// the fixture plan under Portugal (FIFO per venue, the 365-day rule) downloads the running year's per-lot file,
// under the United Kingdom (a pooled lot rule) the running 2026 to 2027 year's raw listing, under France (the
// portfolio-wide model) the cessions file and under the Netherlands (the snapshot model) the snapshot file, these two
// valued at the synthetic reference closes of tax-year-closes.ts (the `-valued` files), each
// a UTF-8 byte order mark, then the file in packages/app/src/features/settings/fixtures: its rows and the app's own
// header words byte for byte, and what a profile fills (the country's name, the review line, the lot note, the
// holding rule's length, the conditions, the rows' holding dates) built from the profile file the app loads, which a content review may
// change (docs/ENGINEERING.md §2), through no code the spec tests: the spec reads the JSON and quotes each cell
// itself. Portugal's plan holds the profile's holding rule, as a change of country would derive it. The local run
// sends no UK geolocation, so ADR-0029's 451 route does not apply. The Tax year select opens with no CSP violation,
// and on the sell clock the latest ended year is chosen and downloads. On a German screen the Netherlands' file opens
// with the German header lines of the merged German messages and keeps the English valued file's columns and rows.

test.use({ serviceWorkers: 'block' });

const fixture = fixtureSnapshot();
const plan = fixture.plan as Plan;

/** A BTC entry beside the fixture's, as the component test adds it (synthetic amounts). */
const extra = (n: number, kind: Entry['kind'], date: string) =>
  ({
    ...(fixture.entries[0] as Entry),
    id: `c0000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
    kind,
    date,
    coin: 'BTC',
    amount: '100',
    units: '0.002',
  }) as Entry;
// A BTC sale on 2026-10-10, a day ETH has no close; a BTC purchase before 2026, held on its eve; a clock after 2026.
const LATER_SALE = extra(1, 'sell', '2026-10-10');
const BEFORE_YEAR = extra(2, 'extra', '2025-12-05');
const YEAR_ENDED = Date.UTC(2027, 0, 15, 10);

async function openData(
  page: Page,
  patch: Partial<Plan>,
  phase: FixturePhase = 'buy',
  { nowMs = fixtureNowMs(phase), entries = fixture.entries }: { nowMs?: number; entries?: typeof fixture.entries } = {},
) {
  await routeTaxYearCloses(page);
  await page.clock.setFixedTime(new Date(nowMs));
  await seedPlan(page, { ...fixture, plan: { ...plan, ...patch }, entries });
  await page.goto('/settings');
  await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
  await page.getByRole('tab', { name: 'Currency & data' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Your data' })).toBeVisible();
}

const yearSelect = (page: Page) => page.getByRole('combobox', { name: 'Tax year' });

/**
 * Exports the year the select shows and returns the file's suggested name and its text after the UTF-8 byte order
 * mark the saved bytes open with (docs/DOMAIN.md §3.13).
 */
async function exportYear(page: Page) {
  const event = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export tax-year CSV' }).click();
  const file = await event;
  const bytes = await readFile(await file.path());
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  return { name: file.suggestedFilename(), text: bytes.subarray(3).toString('utf8') };
}

type HoldingRuleFile = { readonly kind: string; readonly days?: number; readonly years?: number };
/** The fields of a profile file the header and the holding columns read, as the JSON holds them. */
type ProfileFile = {
  readonly name: string;
  readonly status: { readonly lastReviewed: string };
  readonly lotRuleNote: string;
  readonly holdingRule: HoldingRuleFile;
  readonly holdingRuleOverrides: readonly { readonly acquiredFrom: string; readonly rule: HoldingRuleFile }[];
  readonly holdingRuleConditions: readonly string[];
  readonly sources: readonly { readonly key: string; readonly url: string }[];
  readonly ruleSources: { readonly lotRule: string; readonly holdingRule: string };
};
const PROFILES: Record<'PT' | 'GB' | 'FR' | 'NL', ProfileFile> = {
  PT: portugal,
  GB: britain,
  FR: france,
  NL: netherlands,
};
type Code = keyof typeof PROFILES;

/**
 * One cell as docs/DOMAIN.md §3.13 states the file's quoting: a `'` before the text and before every piece of it
 * after a `;` or a line break that starts with `=`, `+`, `-`, `@`, a tab or a CR, then quoted per RFC 4180 when it
 * holds a double quote, a comma or a line break.
 */
function cell(text: string): string {
  let safe = '';
  for (let at = 0; at < text.length; at += 1) {
    const opensPiece = at === 0 || ';\r\n'.includes(text.charAt(at - 1));
    if (opensPiece && '=+-@\t\r'.includes(text.charAt(at))) safe += "'";
    safe += text.charAt(at);
  }
  return /[",\r\n]/u.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** The text of a cell of the app's own words, which start with no trigger: its RFC 4180 quotes taken off. */
const unquoted = (line: string) => (line.startsWith('"') ? line.slice(1, -1).replaceAll('""', '"') : line);

/** The holding rule's length as the header words it: `365 days`, `1 year`. */
function ruleLength(rule: ProfileFile['holdingRule']): string {
  const count = rule.kind === 'years' ? rule.years : rule.days;
  return `${count} ${rule.kind === 'years' ? 'year' : 'day'}${count === 1 ? '' : 's'}`;
}

const DAY_MS = 86_400_000;
const shift = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * A purchase's eligible_from as docs/DOMAIN.md §3.7 states it, under the latest override dated on or before it, else
 * the rule: n days after it, or the day after its nth anniversary with 29 February taken as 28 February.
 */
function eligibleOn(acquired: string, profile: ProfileFile): string {
  const overrides = profile.holdingRuleOverrides.filter((override) => override.acquiredFrom <= acquired);
  const rule =
    overrides.reduce<{ acquiredFrom: string; rule: HoldingRuleFile } | null>(
      (chosen, override) => (chosen === null || override.acquiredFrom >= chosen.acquiredFrom ? override : chosen),
      null,
    )?.rule ?? profile.holdingRule;
  if (rule.kind === 'days') return shift(acquired, rule.days ?? 0);
  const year = Number(acquired.slice(0, 4)) + (rule.years ?? 0);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const rest = acquired.slice(4) === '-02-29' && !leap ? '-02-28' : acquired.slice(4);
  return shift(`${year}${rest}`, 1);
}

/**
 * The rows with eligible_from and past_holding_rule built from the profile's rule (docs/DOMAIN.md §3.13 "Holding"):
 * past when eligible_from is on or before the row's disposed_on, or the year end's date (the "as of" day of a running
 * year, else the year's last day); the cells the file leaves empty stay empty.
 */
function heldRows(header: string, body: string, profile: ProfileFile): string {
  const lines = body.split('\n');
  const columns = (lines[0] ?? '').split(',');
  const at = (name: string) => columns.indexOf(name);
  const asOf = (/as of (\d{4}-\d{2}-\d{2})\./u.exec(header) ??
    /tax year ends on (\d{4}-\d{2}-\d{2})\./u.exec(header))?.[1];
  return lines
    .map((line, index) => {
      if (index === 0 || line === '') return line;
      if (line.includes('"')) throw new Error(`a quoted row the spec does not split: ${line}`);
      const row = line.split(',');
      const acquired = row[at('acquired')] ?? '';
      if (acquired === '' || row[at('eligible_from')] === '') return line;
      const eligible = eligibleOn(acquired, profile);
      row[at('eligible_from')] = eligible;
      const on = row[at('disposed_on')] || asOf;
      if (on === undefined) throw new Error('a year-end row with no as-of date in the file');
      if (row[at('past_holding_rule')] !== '') row[at('past_holding_rule')] = eligible <= on ? 'yes' : 'no';
      return row.join(',');
    })
    .join('\n');
}

/** The URL of the source a rule names, from the profile's own list. */
const sourceOf = (profile: ProfileFile, rule: 'lotRule' | 'holdingRule') =>
  profile.sources.find((source) => source.key === profile.ruleSources[rule])?.url;

/** Where each expected file holds the lines its literal profile filled: the lot note, the holding line, the conditions. */
const PROFILE_LINES: Record<Code, { lotNote?: number; holding?: number; conditions?: readonly [number, number] }> = {
  PT: { lotNote: 5, holding: 6, conditions: [7, 11] },
  GB: { lotNote: 5 },
  FR: {},
  NL: {},
};

/**
 * The expected file of `code` with what its profile fills built from the profile file: the name in the title, the
 * review line (the sources as the app lists them, the lot rule's first, without repeats), the lot note, the holding
 * rule's name and length, the conditions, and the rows' eligible_from and past_holding_rule where the file has a
 * holding line; the app's words and the other cells stay as written.
 */
async function expected(code: Code, name: string) {
  const file = await readFile(
    new URL(`../../../packages/app/src/features/settings/fixtures/${name}`, import.meta.url),
    'utf8',
  );
  const profile = PROFILES[code];
  const sources = [...new Set([sourceOf(profile, 'lotRule'), sourceOf(profile, 'holdingRule')])];
  const { lotNote, holding, conditions } = PROFILE_LINES[code];
  const split = file.indexOf('\n\n');
  const header = file.slice(0, split).split('\n');
  const title = unquoted(header[0] ?? '').split(' · ');
  title[1] = profile.name;
  header[0] = cell(title.join(' · '));
  header[3] = cell(
    `Rules ${countries[code].for} reviewed on ${profile.status.lastReviewed} · general information, not advice · Sources: ${sources.join(', ')}`,
  );
  if (lotNote !== undefined) header[lotNote] = cell(profile.lotRuleNote);
  if (holding !== undefined) {
    header[holding] = cell(
      unquoted(header[holding] ?? '').replace(
        /^eligible_from: the first day past the holding rule .+? \(\d+ (?:day|year)s?\)\./u,
        `eligible_from: the first day past the holding rule ${countries[code].for} (${ruleLength(profile.holdingRule)}).`,
      ),
    );
  }
  if (conditions !== undefined) {
    header.splice(conditions[0], conditions[1] - conditions[0], ...profile.holdingRuleConditions.map(cell));
  }
  const head = header.join('\n');
  const body = file.slice(split + 2);
  return `${head}\n\n${holding === undefined ? body : heldRows(head, body, profile)}`;
}

// A native select once broke WebKit's hashed CSP on this screen, so the Tax year select opens under the recorder.
test('the Tax year select opens with no CSP violation', async ({ page }) => {
  await page.addInitScript(recordCspViolations);
  await openData(page, {});
  await yearSelect(page).click();
  await expect(page.getByRole('option', { name: '2026 (still running)' })).toBeVisible();
  expect(await page.evaluate(cspViolations)).toEqual([]);
});

// On the sell clock the plan spans 2026 to the running 2030: the latest ended year is chosen on opening.
test('at 2030-03-15 the latest ended year, 2029, is chosen and its file downloads', async ({ page }) => {
  await openData(page, {}, 'sell');
  await expect(yearSelect(page)).toHaveText(/^2029\b/u);
  const file = await exportYear(page);
  expect(file.name).toBe(`proof-of-calm-tax-year-2029-PT-${FIXTURE_DATES.sell}.csv`);
  expect(file.text.split('\n')[0]).toBe(`Proof of Calm tax-year file · ${portugal.name} · 2029-01-01 to 2029-12-31`);
});

test('the PT fixture downloads the expected CSV', async ({ page }) => {
  // The plan keeps the profile's rule, so a review that changes it adds no line for a plan rule of its own.
  await openData(page, { holdingRule: portugal.holdingRule as Plan['holdingRule'] });
  await expect(yearSelect(page)).toContainText('2026 (still running)');
  await yearSelect(page).click();
  await page.getByRole('option', { name: '2026 (still running)' }).click();
  const file = await exportYear(page);
  expect(file.name).toBe(`proof-of-calm-tax-year-2026-PT-${FIXTURE_DATES.buy}.csv`);
  expect(file.text).toBe(await expected('PT', 'tax-year-2026-PT.csv'));
});

test('the GB fixture downloads the expected CSV', async ({ page }) => {
  await openData(page, {
    country: 'GB' as Plan['country'],
    payCurrency: 'GBP',
    displayCurrency: 'GBP',
    holdingRule: { kind: 'none' },
  });
  await yearSelect(page).click();
  await expect(page.getByRole('option')).toHaveText(['2026 to 2027 (still running)', '2025 to 2026']);
  await page.getByRole('option', { name: '2026 to 2027 (still running)' }).click();
  const file = await exportYear(page);
  expect(file.name).toBe(`proof-of-calm-tax-year-2026-27-GB-${FIXTURE_DATES.buy}.csv`);
  expect(file.text).toBe(await expected('GB', 'tax-year-2026-27-GB.csv'));
});

// Over the synthetic reference closes (tax-year-closes.ts), France's running year with a later BTC sale and the
// Netherlands' ended 2026 with a BTC purchase before it download their `-valued` files; France shows the line on how
// far the closes reach under the button.
const VALUED = [
  { country: 'FR', entry: LATER_SALE, nowMs: fixtureNowMs('buy'), year: '2026 (still running)', on: FIXTURE_DATES.buy },
  { country: 'NL', entry: BEFORE_YEAR, nowMs: YEAR_ENDED, year: '2026', on: '2027-01-15' },
] as const;

for (const { country, entry, nowMs, year, on } of VALUED) {
  test(`the ${country} fixture with reference closes downloads the expected CSV`, async ({ page }) => {
    await openData(page, { country: country as Plan['country'] }, 'buy', {
      nowMs,
      entries: [...fixture.entries, entry],
    });
    if (country === 'FR') {
      await expect(
        page.getByText(/^The file's values are estimates from reference closes dated up to 31\sDec\s2026, /u),
      ).toBeVisible();
    }
    await yearSelect(page).click();
    await page.getByRole('option', { name: year, exact: true }).click();
    const file = await exportYear(page);
    expect(file.name).toBe(`proof-of-calm-tax-year-2026-${country}-${on}.csv`);
    expect(file.text).toBe(await expected(country, `tax-year-2026-${country}-valued.csv`));
  });
}

/** `LANGUAGE_STORAGE_KEY` of `packages/app/src/lib/i18n/language.ts`, whose index Node cannot import (JSON). */
const LANGUAGE_STORAGE_KEY = 'poc.language';
/** A header message with its plain arguments filled; the lines read here hold no select or plural. */
const fill = (message: string, values: Readonly<Record<string, string>>) =>
  message.replaceAll(/\{(\w+)\}/gu, (whole, name: string) => values[name] ?? whole);

// D10 in German (docs/DOMAIN.md §3.13): on a German screen the header's lines come from the merged German messages,
// the country in its German `for` form (`für die Niederlande`), while the columns and the rows stay the file's own.
test('in German the NL file opens with the German header lines and keeps the rows', async ({ page }) => {
  await page.addInitScript((key) => window.localStorage.setItem(key, 'de'), LANGUAGE_STORAGE_KEY);
  await routeTaxYearCloses(page);
  await page.clock.setFixedTime(new Date(YEAR_ENDED));
  await seedPlan(page, {
    ...fixture,
    plan: { ...plan, country: 'NL' as Plan['country'] },
    entries: [...fixture.entries, BEFORE_YEAR],
  });
  await page.goto('/settings');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.locator('main#main')).not.toHaveAttribute('aria-busy', 'true');
  await page.getByRole('tab', { name: deSettings.tabs.data, exact: true }).click();
  await expect(page.getByRole('heading', { level: 2, name: deSettings.data.heading })).toBeVisible();
  const words = deSettings.data.taxYear;
  await page.getByRole('combobox', { name: words.label }).click();
  await page.getByRole('option', { name: '2026', exact: true }).click();
  const event = page.waitForEvent('download');
  await page.getByRole('button', { name: words.export }).click();
  const bytes = await readFile(await (await event).path());
  const text = bytes.subarray(3).toString('utf8');
  const english = await expected('NL', 'tax-year-2026-NL-valued.csv');
  const split = text.indexOf('\n\n');
  const header = text.slice(0, split).split('\n').map(unquoted);
  const sources = [...new Set([sourceOf(netherlands, 'lotRule'), sourceOf(netherlands, 'holdingRule')])];
  const file = words.file;
  expect(header.slice(0, 4)).toEqual([
    fill(file.title, { product: 'Proof of Calm', country: deCountries.NL.name, from: '2026-01-01', to: '2026-12-31' }),
    file.owned,
    fill(file.currency, { currency: 'EUR' }),
    fill(file.reviewedSources, {
      countryFor: deCountries.NL.for,
      date: netherlands.status.lastReviewed,
      sources: sources.join(', '),
    }),
  ]);
  expect(header[3]).toMatch(/^Regeln für die Niederlande, Stand: /u);
  expect(header).toContain(file.format);
  const englishSplit = english.indexOf('\n\n');
  expect(header).toHaveLength(english.slice(0, englishSplit).split('\n').length);
  expect(text.slice(split)).toBe(english.slice(englishSplit));
});
