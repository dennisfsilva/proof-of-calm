import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTENT_LANGUAGES, type OverlayLanguage } from './overlay.ts';

// Every English Learn module has its translation in each overlay language, and no translation lacks its English
// module (ADR-0048, ADR-0057): a new module under learn/ fails here until its pt-PT and German files exist.

const slugsIn = (folder: string) =>
  readdirSync(new URL(`../../${folder}/`, import.meta.url))
    .filter((name) => name.endsWith('.mdx'))
    .map((name) => name.slice(0, -'.mdx'.length))
    .sort();

const LANGUAGES = CONTENT_LANGUAGES.filter((language): language is OverlayLanguage => language !== 'en');
const ENGLISH = slugsIn('learn');

describe('the Learn modules’ translations', () => {
  it('start from the English modules', () => {
    expect(ENGLISH).toContain('start-here');
    expect(LANGUAGES).toEqual(['pt-PT', 'de']);
  });

  it.each(LANGUAGES)('%s translates every English module and no other', (language) => {
    expect(slugsIn(`i18n/${language}/learn`)).toEqual(ENGLISH);
  });
});
