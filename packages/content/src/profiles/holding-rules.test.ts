// Every country's holding and lot rule against a table written by hand: the one test that pins a value a content review
// may change (docs/ENGINEERING.md §2, Tests and content reviews). A changed rule moves every date the product shows,
// so it takes two hands: the profile and its row here (docs/CONTENT-OPS.md §8 step 4).
import { readdirSync, readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import { type CountryProfile, CountryProfileSchema } from '../schema/jurisdiction.ts';

const FIELDS = ['holdingRule', 'holdingRuleOverrides', 'lotRule', 'lotScope'] as const;
type Rules = Pick<CountryProfile, (typeof FIELDS)[number]>;

const none = { kind: 'none' } as const;

// Written by hand from the profiles as they stood on 2026-12-28; never generate a row from its file.
const ROWS: Readonly<Record<string, Rules>> = {
  DE: {
    holdingRule: { kind: 'years', years: 1, effect: 'exempt' },
    holdingRuleOverrides: [],
    lotRule: 'fifo',
    lotScope: 'per-venue',
  },
  ES: { holdingRule: none, holdingRuleOverrides: [], lotRule: 'fifo', lotScope: 'global' },
  FR: { holdingRule: none, holdingRuleOverrides: [], lotRule: 'unspecified', lotScope: 'global' },
  GB: { holdingRule: none, holdingRuleOverrides: [], lotRule: 'pooled', lotScope: 'global' },
  IE: { holdingRule: none, holdingRuleOverrides: [], lotRule: 'fifo', lotScope: 'global' },
  IT: { holdingRule: none, holdingRuleOverrides: [], lotRule: 'lifo', lotScope: 'global' },
  NL: { holdingRule: none, holdingRuleOverrides: [], lotRule: 'unspecified', lotScope: 'global' },
  PT: {
    holdingRule: { kind: 'days', days: 365, effect: 'exempt' },
    holdingRuleOverrides: [],
    lotRule: 'fifo',
    lotScope: 'per-venue',
  },
  US: {
    holdingRule: { kind: 'years', years: 1, effect: 'lower-rate' },
    holdingRuleOverrides: [],
    lotRule: 'specific',
    lotScope: 'per-venue',
  },
  XX: { holdingRule: none, holdingRuleOverrides: [], lotRule: 'unspecified', lotScope: 'global' },
};

const WHAT_TO_DO =
  "A country's holding or lot rule differs from its row in holding-rules.test.ts, or the sentence of its " +
  "holdingRuleWords does not say the rule's number of days; the lines below say which. Read the rule's source again. If " +
  'the sentence alone is wrong, correct the sentence. If the rule did change, a session changes the row, the rule and ' +
  'every text that states it, that sentence among them, in one pull request, as docs/CONTENT-OPS.md §8 step 4 says.';

/** A rule counted in days and a sentence in words that does not say that number (a translation repeats English's). */
function unsaidDays({ code, holdingRule: rule, holdingRuleWords: words }: CountryProfile): string[] {
  if (rule.kind !== 'days' || words === undefined) return [];
  const said = (words.sentence.match(/\d[\d,]*/g) ?? []).map((figure) => Number(figure.replaceAll(',', '')));
  return said.includes(rule.days) ? [] : [`${code} holdingRuleWords: the sentence does not say ${rule.days}`];
}

/** What differs between the profiles and the rows, one line per field, country without a row or row without a file. */
function drift(profiles: readonly CountryProfile[]): string[] {
  const codes = new Set(profiles.map((profile) => profile.code));
  return [
    ...profiles.flatMap((profile) => {
      const row = ROWS[profile.code];
      if (row === undefined) return [`${profile.code}: no row`];
      const moved = FIELDS.filter((field) => !isDeepStrictEqual(profile[field], row[field])).map(
        (field) =>
          `${profile.code} ${field}: the row has ${JSON.stringify(row[field])}, the profile ${JSON.stringify(profile[field])}`,
      );
      return [...moved, ...unsaidDays(profile)];
    }),
    ...Object.keys(ROWS)
      .filter((code) => !codes.has(code))
      .map((code) => `${code}: no profile`),
  ];
}

const folder = new URL('../../jurisdictions/', import.meta.url);
const profiles = readdirSync(folder)
  .filter((name) => name.endsWith('.json'))
  .map((name) => CountryProfileSchema.parse(JSON.parse(readFileSync(new URL(name, folder), 'utf8'))));

describe('the holding and lot rules, by country', () => {
  it('every profile reads as its row', () => {
    expect(drift(profiles), WHAT_TO_DO).toEqual([]);
  });

  // On copies whose rules come from the rows and that hold no words, so a review that changes a live rule or a
  // sentence fails the test above alone.
  const copies = profiles.map(({ holdingRuleWords, ...profile }) => ({ ...profile, ...ROWS[profile.code] }));
  const changed = (code: string, change: Partial<CountryProfile>) =>
    copies.map((profile) => (profile.code === code ? { ...profile, ...change } : profile));

  it.each<[string, Partial<Rules>, string]>([
    [
      'holdingRule',
      { holdingRule: { kind: 'days', days: 366, effect: 'exempt' } },
      'PT holdingRule: the row has {"kind":"days","days":365,"effect":"exempt"}, the profile {"kind":"days","days":366,"effect":"exempt"}',
    ],
    [
      'holdingRuleOverrides',
      { holdingRuleOverrides: [{ acquiredFrom: '2027-01-01', rule: none, note: 'x' }] },
      'PT holdingRuleOverrides: the row has [], the profile [{"acquiredFrom":"2027-01-01","rule":{"kind":"none"},"note":"x"}]',
    ],
    ['lotRule', { lotRule: 'average' }, 'PT lotRule: the row has "fifo", the profile "average"'],
    ['lotScope', { lotScope: 'global' }, 'PT lotScope: the row has "per-venue", the profile "global"'],
  ])("a changed %s in a copy of Portugal's profile fails", (_field, change, line) => {
    expect(drift(changed('PT', change))).toEqual([line]);
  });

  const saying = (sentence: string) => ({
    holdingRuleWords: { sentence, conditions: ['x'], checked: '2026-12-24' },
  });

  it('a rule whose days change fails with its row and with the sentence it left behind', () => {
    const words = saying('A gain on crypto held for 365 days or more is not taxed.');
    expect(drift(changed('PT', words))).toEqual([]);
    expect(drift(changed('PT', { ...words, holdingRule: { kind: 'days', days: 366, effect: 'exempt' } }))).toEqual([
      'PT holdingRule: the row has {"kind":"days","days":365,"effect":"exempt"}, the profile {"kind":"days","days":366,"effect":"exempt"}',
      'PT holdingRuleWords: the sentence does not say 366',
    ]);
  });

  it.each(['3650 days', '1,365 days', 'a year'])('a sentence that says "%s" does not say 365', (text) => {
    expect(drift(changed('PT', saying(`Held for ${text}.`)))).toEqual([
      'PT holdingRuleWords: the sentence does not say 365',
    ]);
  });

  it.each(['DE', 'FR'])("%s's rule is not counted in days, so its sentence owes no number", (code) => {
    expect(drift(changed(code, saying('No number here.')))).toEqual([]);
  });

  it('a country without a row fails, and a row without a profile', () => {
    expect(drift(changed('PT', { code: 'ZZ' }))).toEqual(['ZZ: no row', 'PT: no profile']);
  });
});
