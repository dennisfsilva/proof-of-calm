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
  "A country's holding or lot rule differs from its row in holding-rules.test.ts. Read the rule's source again; if the " +
  "rule did change, change the row and the profile in one session's pull request and raise the profile's status.version " +
  '(docs/CONTENT-OPS.md §8 step 4)';

/** What differs between the profiles and the rows, one line per field, country without a row or row without a file. */
function drift(profiles: readonly CountryProfile[]): string[] {
  const codes = new Set(profiles.map((profile) => profile.code));
  return [
    ...profiles.flatMap((profile) => {
      const row = ROWS[profile.code];
      if (row === undefined) return [`${profile.code}: no row`];
      return FIELDS.filter((field) => !isDeepStrictEqual(profile[field], row[field])).map(
        (field) =>
          `${profile.code} ${field}: the row has ${JSON.stringify(row[field])}, the profile ${JSON.stringify(profile[field])}`,
      );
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

  // On copies whose rules come from the rows, so a review that changes a live rule fails the test above alone.
  const copies = profiles.map((profile) => ({ ...profile, ...ROWS[profile.code] }));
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

  it('a country without a row fails, and a row without a profile', () => {
    expect(drift(changed('PT', { code: 'ZZ' }))).toEqual(['ZZ: no row', 'PT: no profile']);
  });
});
