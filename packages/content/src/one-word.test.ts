import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// One idea, one word (docs/CONTENT-STYLE.md §9 and §10): a term a glossary row replaced stays out of every translated
// file under packages/content/i18n in that language, in upper or lower case. Each entry names the row that keeps the
// other word. packages/app's lib/i18n/one-word.test.ts holds the same list over the message files.

const RETIRED: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  'pt-PT': [
    ['dólares americanos', '§9, closes.usdLine: dólares dos EUA'],
    ['cumpre o período de detenção', '§9, holding date: o primeiro dia depois do período da regra de detenção'],
    ['redução da recompensa', '§9: halving'],
  ],
  de: [
    ['Kurshistorie', '§10, price history: Kursverlauf'],
    ['Höchststand', '§10, a cycle’s high: Hoch'],
    ['Tiefststand', '§10, a cycle’s low: Tief'],
  ],
};

const I18N = new URL('../i18n/', import.meta.url);
const filesOf = (language: string) =>
  readdirSync(new URL(`${language}/`, I18N), { recursive: true, encoding: 'utf8' }).filter((name) =>
    /\.(?:json|mdx)$/u.test(name),
  );

/** Each `file: term (row)` of `language` whose translated content still holds a retired term. */
function retiredIn(language: string): string[] {
  const lower = (text: string) => text.toLocaleLowerCase(language);
  return filesOf(language).flatMap((name) => {
    const text = lower(readFileSync(new URL(`${language}/${name.replaceAll('\\', '/')}`, I18N), 'utf8'));
    return (RETIRED[language] ?? [])
      .filter(([term]) => text.includes(lower(term)))
      .map(([term, row]) => `${name}: ${term} (${row})`);
  });
}

describe('one idea, one word in the translated content', () => {
  it('reads every language the list names', () => {
    for (const language of Object.keys(RETIRED)) expect(filesOf(language).length).toBeGreaterThan(0);
  });

  it.each(Object.keys(RETIRED))('keeps every retired %s term out of the content files', (language) => {
    expect(retiredIn(language)).toEqual([]);
  });
});
