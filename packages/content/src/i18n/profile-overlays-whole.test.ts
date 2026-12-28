import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COUNTRY_CODES, PROFILE_OVERLAYS, type ProfileCode } from '../loaders/countries.ts';
import { CONTENT_LANGUAGES, isRecord, isTranslatable, type OverlayLanguage, type Segment } from './overlay.ts';

// D1 of ADR-0057's Corrections of 2026-11-25, extended to pt-PT on 2026-12-04: a profile overlay is whole. Its
// profile is marked with the overlay's language as a whole object (`contentLanguageOf`), so every text it can
// translate is in that language: an English string left at a translatable path would show in translated markup. The
// codes come from PROFILE_OVERLAYS, not COUNTRY_CODES alone, so a country joins these cases with its registry line.

const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const readJson = (path: string): unknown => JSON.parse(readFileSync(`${ROOT}${path}`, 'utf8'));
const englishOf = (code: string) => readJson(`packages/content/jurisdictions/${code.toLowerCase()}.json`);
const overlayOf = (language: OverlayLanguage, code: string) =>
  readJson(`packages/content/i18n/${language}/jurisdictions/${code.toLowerCase()}.json`);

const LANGUAGES = CONTENT_LANGUAGES.filter((language): language is OverlayLanguage => language !== 'en');
const CASES = LANGUAGES.flatMap((language) =>
  COUNTRY_CODES.filter((code) => PROFILE_OVERLAYS[language][code] !== undefined).map(
    (code): [OverlayLanguage, ProfileCode] => [language, code],
  ),
);

/** Each translatable path where the English file holds a string and the overlay none (`card.caveats.3`). */
function missingTexts(english: unknown, overlay: unknown, at: readonly Segment[] = []): string[] {
  if (typeof english === 'string')
    return isTranslatable('jurisdiction', at) && typeof overlay !== 'string' ? [at.join('.')] : [];
  if (Array.isArray(english))
    return english.flatMap((item, index) =>
      missingTexts(item, Array.isArray(overlay) ? overlay[index] : undefined, [...at, index]),
    );
  if (!isRecord(english)) return [];
  return Object.entries(english).flatMap(([key, value]) =>
    missingTexts(value, isRecord(overlay) ? overlay[key] : undefined, [...at, key]),
  );
}

describe('the profile overlays', () => {
  it('cover every overlay language, each starting with its own country', () => {
    expect(LANGUAGES).toEqual(['pt-PT', 'de']);
    expect(CASES).toContainEqual(['pt-PT', 'PT']);
    expect(CASES).toContainEqual(['de', 'DE']);
  });

  it.each(CASES)('%s %s holds a string at every translatable path its English file holds', (language, code) => {
    expect(missingTexts(englishOf(code), overlayOf(language, code))).toEqual([]);
  });

  it('names a path the overlay leaves out, a condition, a rate note and the name', () => {
    const overlay = structuredClone(overlayOf('de', 'DE')) as {
      name?: string;
      holdingRuleConditions: string[];
      card: { rates: { note?: string }[] };
    };
    overlay.holdingRuleConditions = overlay.holdingRuleConditions.slice(0, 1);
    delete overlay.card.rates[2]?.note;
    delete overlay.name;
    expect(missingTexts(englishOf('DE'), overlay)).toEqual(['name', 'holdingRuleConditions.1', 'card.rates.2.note']);
    expect(missingTexts({ status: { version: '1', changeNotice: 'x' } }, {})).toEqual(['status.changeNotice']);
  });

  it('wants the holding rule’s sentence and each of its conditions, never the day they were checked', () => {
    const profile = { holdingRuleWords: { sentence: 'x', conditions: ['y', 'z'], checked: '2026-10-16' } };
    const sentence = 'holdingRuleWords.sentence';
    const second = 'holdingRuleWords.conditions.1';
    expect(missingTexts(profile, {})).toEqual([sentence, 'holdingRuleWords.conditions.0', second]);
    expect(missingTexts(profile, { holdingRuleWords: { conditions: ['y', null] } })).toEqual([sentence, second]);
    expect(missingTexts(profile, { holdingRuleWords: { sentence: 'x', conditions: ['y', 'z'] } })).toEqual([]);
  });
});
