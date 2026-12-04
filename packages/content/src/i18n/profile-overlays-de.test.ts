import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import allowList from '../../sources.allow.json' with { type: 'json' };
import { headerTexts } from '../header-validate.ts';
import { COUNTRY_CODES, loadProfile, PROFILE_OVERLAYS } from '../loaders/countries.ts';
import type { CountryProfile } from '../schema/jurisdiction.ts';
import { type ContentFile, validateContent } from '../validate.ts';

// The German profile overlays' own checks. That each is whole (D1 of ADR-0057's Corrections of 2026-11-25) is held
// for every overlay language in ./profile-overlays-whole.test.ts. The codes come from PROFILE_OVERLAYS.de, so each
// later file joins these cases with its registry line alone.

const { $comment: _, ...allow } = allowList;
const ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const read = (path: string): ContentFile => ({ path, json: JSON.parse(readFileSync(`${ROOT}${path}`, 'utf8')) });
const englishOf = (code: string) => read(`packages/content/jurisdictions/${code.toLowerCase()}.json`);
const overlayOf = (code: string) => read(`packages/content/i18n/de/jurisdictions/${code.toLowerCase()}.json`);
const CODES = COUNTRY_CODES.filter((code) => PROFILE_OVERLAYS.de[code] !== undefined);

// Load (2026-11-27): worst 4,565 ms in three forced pnpm check runs; 15 s keeps it under a third.
describe('the German profile overlays', { timeout: 15_000 }, () => {
  it('start with Germany’s', () => {
    expect(CODES).toContain('DE');
  });

  it.each(CODES)("%s's overlay validates against its English file", (code) => {
    const overlay = overlayOf(code);
    const problems = validateContent([englishOf(code), overlay], { today: '2026-11-25', allow }).filter(
      (problem) => problem.path === overlay.path,
    );
    expect(problems).toEqual([]);
  });

  it.each(CODES)(
    "%s's header texts in German hold no ';', and the overlay's lot note is the one copied",
    async (code) => {
      const profile = (await loadProfile(code, 'de')) as CountryProfile;
      expect(headerTexts(profile).filter(([, text]) => text.includes(';'))).toEqual([]);
      expect(profile.lotRuleNote).toBe((overlayOf(code).json as Partial<CountryProfile>).lotRuleNote);
    },
  );
});
