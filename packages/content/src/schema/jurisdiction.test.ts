// A profile field's length limit counts what a reader sees (docs/JURISDICTIONS.md §2).
import { describe, expect, it } from 'vitest';
import { CountryProfileSchema, TaxableEventSchema } from './jurisdiction.ts';

const fits = (note: string) => TaxableEventSchema.safeParse({ event: 'spending', taxable: 'yes', note }).success;
const JOINER = '\u2060';

describe('a profile field length limit (docs/JURISDICTIONS.md §2)', () => {
  it('passes 240 characters with two word joiners added', () => {
    expect(fits(`${'a'.repeat(119)}${JOINER}${'a'.repeat(121)}${JOINER}`)).toBe(true);
  });

  it('refuses 241 characters without a joiner', () => {
    expect(fits('a'.repeat(240))).toBe(true);
    expect(fits('a'.repeat(241))).toBe(false);
  });

  it('counts a no-break space as one character', () => {
    expect(fits(`${'a'.repeat(239)}\u00a0`)).toBe(true);
    expect(fits(`${'a'.repeat(240)}\u00a0`)).toBe(false);
  });

  it('passes a field over the limit only through its word joiners', () => {
    const joined = `${'a'.repeat(238)}${JOINER}${JOINER}${JOINER}`;
    expect(joined.length).toBe(241);
    expect(fits(joined)).toBe(true);
    expect(fits(`${'a'.repeat(241)}${JOINER}`)).toBe(false);
  });
});

describe('the holding rule in words (docs/JURISDICTIONS.md §2)', () => {
  const words = {
    sentence: 'Gains on coins held for a year are free of tax.',
    conditions: ['Only where the buyer lives in the EU.', 'The gain still goes in the annual return.'],
    checked: '2026-10-16',
  };
  const field = CountryProfileSchema.shape.holdingRuleWords;
  const reads = (overrides: Record<string, unknown>) => field.safeParse({ ...words, ...overrides }).success;

  it('reads a sentence, its conditions and the day they were checked', () => {
    expect(field.parse(words)).toEqual(words);
  });

  it('holds 160 characters in the sentence and 400 in each condition, a word joiner uncounted', () => {
    expect(reads({ sentence: `${'a'.repeat(160)}${JOINER}` })).toBe(true);
    expect(reads({ sentence: 'a'.repeat(161) })).toBe(false);
    expect(reads({ conditions: ['short', `${'a'.repeat(400)}${JOINER}`] })).toBe(true);
    expect(reads({ conditions: ['short', 'a'.repeat(401)] })).toBe(false);
  });

  it('wants all three, at least one condition, a calendar date and no other key', () => {
    for (const key of Object.keys(words)) expect(reads({ [key]: undefined }), key).toBe(false);
    expect(reads({ conditions: [] })).toBe(false);
    expect(reads({ checked: '16 October 2026' })).toBe(false);
    expect(reads({ note: 'x' })).toBe(false);
  });
});
