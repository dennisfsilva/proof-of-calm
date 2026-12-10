import { describe, expect, it } from 'vitest';

// One idea, one word (docs/CONTENT-STYLE.md §9 and §10): a term a glossary row replaced stays out of every feature's
// and lib's message files in that language, in upper or lower case. Each entry names the row that keeps the other
// word. packages/content's one-word.test.ts holds the same list over the translated content files.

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

const files = import.meta.glob<unknown>(['../../features/*/messages/*.json', '../*/messages/*.json'], {
  eager: true,
  import: 'default',
});

/** Each `file: term (row)` of `language` whose message files still hold a retired term. */
function retiredIn(language: string): string[] {
  const lower = (text: string) => text.toLocaleLowerCase(language);
  const own = Object.entries(files).filter(([path]) => path.endsWith(`/${language}.json`));
  return own.flatMap(([path, tree]) => {
    const text = lower(JSON.stringify(tree));
    return (RETIRED[language] ?? [])
      .filter(([term]) => text.includes(lower(term)))
      .map(([term, row]) => `${path}: ${term} (${row})`);
  });
}

describe('one idea, one word in the messages', () => {
  it('reads every language the list names', () => {
    for (const language of Object.keys(RETIRED)) {
      expect(Object.keys(files).some((path) => path.endsWith(`/${language}.json`))).toBe(true);
    }
  });

  it.each(Object.keys(RETIRED))('keeps every retired %s term out of the message files', (language) => {
    expect(retiredIn(language)).toEqual([]);
  });
});
