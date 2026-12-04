// Belgium's profile (docs/JURISDICTIONS.md §7.2): only what no content review can change (docs/ENGINEERING.md §2,
// Tests and content reviews); the country facts are §7.2's rows, which the review compares and the owner reads.
import { CountryRulesSchema, suggestCountry } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { countryRules, loadProfile, loadProfiles, suggestionProfiles } from '../loaders/countries.ts';
import { loadRules } from '../loaders/rules.ts';

const profiles = await loadProfiles();
const profile = await loadProfile('BE');
if (profile === null) throw new Error('no profile BE');
const rules = CountryRulesSchema.parse(countryRules(profile));

describe("Belgium's profile (docs/JURISDICTIONS.md §7.2)", () => {
  it('loads with the identity fields of the design note', () => {
    expect([profile.code, profile.locales]).toEqual(['BE', ['nl-BE', 'fr-BE']]);
    expect([profile.numberFormatLocale, profile.timezones]).toEqual(['nl-BE', ['Europe/Brussels']]);
    expect(profile.taxYear).toEqual({ start: '01-01', end: '12-31' });
  });

  it('states no holding rule, matches lots first in, first out and computes per lot', () => {
    expect(profile.holdingRule).toEqual({ kind: 'none' });
    expect([profile.holdingRuleOverrides, profile.holdingRuleConditions]).toEqual([[], []]);
    expect([profile.lotRule, profile.computationModel]).toEqual(['fifo', { kind: 'per-lot' }]);
  });

  it('boots the shell on the generated rules file, which equals the rules mapped from the profile (ADR-0049)', async () => {
    expect(await loadRules('BE')).toEqual(rules);
  });
});

describe('suggestCountry with Belgium (docs/JURISDICTIONS.md §3)', () => {
  const suggest = (languages: string[], timeZone: string | null) => {
    const suggestion = suggestCountry({ languages, timeZone }, suggestionProfiles(profiles));
    const named = suggestion.country === null ? 'none' : `${suggestion.country} ${suggestion.confidence}`;
    return `${named}${suggestion.languageDiffers ? '*' : ''}`;
  };

  it.each([
    [['nl-BE'], 'Europe/Brussels', 'BE high'],
    [['fr-BE'], 'Europe/Brussels', 'BE high'],
    // Step 6: the profile lists no German-language locale, so its percentages read 10% in German too.
    [['de-BE'], 'Europe/Brussels', 'BE medium'],
    [['en-US'], 'Europe/Brussels', 'BE medium'],
    [['de-DE'], 'Europe/Brussels', 'BE low*'],
    [['fr-BE'], 'Europe/Paris', 'FR low*'],
    [['nl-BE'], 'Europe/Amsterdam', 'NL low*'],
    [['nl'], null, 'none'],
  ])('%j in %s suggests %s', (languages, timeZone, expected) => {
    expect(suggest(languages, timeZone)).toBe(expected);
  });
});
