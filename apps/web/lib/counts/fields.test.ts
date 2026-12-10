import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNTED, OFFERS, offerOfWeek, PRICE_PAGE } from './fields';

// middleware.ts loads the built bundle, so the test reads its source: the matcher must be a literal
// array (Vercel reads it at build time) and list exactly the counted paths.
const source = readFileSync(new URL('../../middleware.ts', import.meta.url), 'utf8');
const literal = /matcher:\s*(\[[\s\S]*?\n\s*\])/.exec(source)?.[1] ?? '[]';
const matcher: string[] = JSON.parse(literal.replaceAll("'", '"').replace(/,\s*\]$/, ']'));

// A path-to-regexp matcher of the forms used there: plain segments and one `:name(regex)` group.
function toRegExp(entry: string): RegExp {
  const body = entry.replace(/:\w+\(([^)]*)\)/, '$1');
  return new RegExp(`^${body.replaceAll('/', '\\/')}$`);
}

describe('the counted paths', () => {
  it('match middleware.ts’s literal matcher one for one', () => {
    expect(matcher.length).toBeGreaterThan(0);
    const fromMatcher = matcher.map((entry) => toRegExp(entry).source).sort();
    const fromTable = [...COUNTED.map(({ pattern }) => pattern), PRICE_PAGE]
      .flatMap((pattern) =>
        pattern === PRICE_PAGE ? ['/en/price', '/pt/price'].map((path) => toRegExp(path)) : [pattern],
      )
      .map((pattern) => pattern.source)
      .sort();
    expect(fromMatcher).toEqual(fromTable);
  });

  it('pick each field from one path a language, and no field twice for a path', () => {
    const fields = COUNTED.map(({ field }) => field);
    expect(new Set(fields).size).toBe(8);
    for (const { pattern } of COUNTED) expect(pattern.source.startsWith('^\\/')).toBe(true);
  });

  it('rotate the offers by whole weeks from Monday 1970-01-05', () => {
    const week = 7 * 86_400_000;
    const monday = Date.parse('1970-01-05T00:00:00Z');
    expect([0, 1, 2, 3, -1].map((n) => offerOfWeek(monday + n * week))).toEqual([...OFFERS, OFFERS[0], OFFERS[2]]);
  });
});
