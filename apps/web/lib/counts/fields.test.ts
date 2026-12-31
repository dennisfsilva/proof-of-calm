import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAGES, type PageLanguage, type PageName, type PageRow } from '../site/pages';
import { COUNTED, DOOR_SLUGS, OFFERS, offerOfWeek, PRICE_PAGE, pageCounts } from './fields';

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

/** The paths counted before the page table said what is counted, each with its field. */
const EARLIER = [
  ['^/en/door/bitcoin-address$', 'door:bitcoin-address'],
  ['^/pt/door/bitcoin-address$', 'door:bitcoin-address'],
  ['^/en/door/bitpanda$', 'door:bitpanda'],
  ['^/pt/door/bitpanda$', 'door:bitpanda'],
  ['^/en/door/other-assets$', 'door:other-assets'],
  ['^/pt/door/other-assets$', 'door:other-assets'],
  ['^/en/door/my-exchange$', 'door:my-exchange'],
  ['^/pt/door/my-exchange$', 'door:my-exchange'],
  ['^/en/door/tax-figures$', 'door:tax-figures'],
  ['^/pt/door/tax-figures$', 'door:tax-figures'],
  ['^/en/door/projection$', 'door:projection'],
  ['^/pt/door/projection$', 'door:projection'],
  ['^/en/keep$', 'keep'],
  ['^/pt/keep$', 'keep'],
  ['^/data/p/[A-Z0-9]+-EUR\\.json$', 'prices'],
];
/** What the page table adds to them today: a page joins this list in the pull request that builds it. */
const PAGES_COUNTED: string[][] = [
  ['^/en$', 'page:landing:en'],
  ['^/pt$', 'page:landing:pt'],
  ['^/en/pricing$', 'page:pricing:en'],
  ['^/pt/preco$', 'page:pricing:pt'],
  ['^/en/what-to-keep$', 'page:keep:en'],
  ['^/pt/o-que-guardar-para-o-irs$', 'page:keep:pt'],
  ['^/en/crypto-tax-portugal$', 'page:guide:en'],
  ['^/pt/irs-cripto$', 'page:guide:pt'],
  ['^/pt/acoes-e-etfs/sim$', 'answer:yes'],
  ['^/pt/acoes-e-etfs/nao$', 'answer:no'],
];

const listed = (counted: typeof COUNTED) =>
  counted.map(({ pattern, field }) => [pattern.source.replaceAll('\\/', '/'), field]);
/** The table with each page built in the languages `built` names, and every other page in none. */
const table = (built: Partial<Record<PageName, readonly PageLanguage[]>>): PageRow[] =>
  PAGES.map((page) => ({ ...page, built: built[page.name] ?? [] }));
/** The table with every page built in each language it has an address in. */
const WHOLE = PAGES.map((page): PageRow => ({ ...page, built: Object.keys(page.path) as PageLanguage[] }));

describe('the counted pages of the table', () => {
  it('leave what is counted today as it was, and add only the pages that are built', () => {
    expect(listed(COUNTED)).toEqual([...EARLIER, ...PAGES_COUNTED]);
  });

  it('give nothing while they are built in no language', () => {
    expect(pageCounts(table({}))).toEqual([]);
  });

  it('give one field for a page built in one language', () => {
    expect(listed(pageCounts(table({ keep: ['pt-PT'] })))).toEqual([
      ['^/pt/o-que-guardar-para-o-irs$', 'page:keep:pt'],
    ]);
    expect(listed(pageCounts(table({ keep: ['en'] })))).toEqual([['^/en/what-to-keep$', 'page:keep:en']]);
  });

  it('are the landing page, Pricing, What to keep, the guide and the two answers, and no other page', () => {
    expect(listed(pageCounts(WHOLE))).toEqual([
      ['^/en$', 'page:landing:en'],
      ['^/pt$', 'page:landing:pt'],
      ['^/en/pricing$', 'page:pricing:en'],
      ['^/pt/preco$', 'page:pricing:pt'],
      ['^/en/what-to-keep$', 'page:keep:en'],
      ['^/pt/o-que-guardar-para-o-irs$', 'page:keep:pt'],
      ['^/en/crypto-tax-portugal$', 'page:guide:en'],
      ['^/pt/irs-cripto$', 'page:guide:pt'],
      ['^/pt/acoes-e-etfs/sim$', 'answer:yes'],
      ['^/pt/acoes-e-etfs/nao$', 'answer:no'],
    ]);
  });

  it('have a field each, none of them the name of an earlier count', () => {
    const names = pageCounts(WHOLE).map(({ field }) => field);
    expect(new Set(names).size).toBe(names.length);
    const earlier = [
      ...DOOR_SLUGS.map((slug) => `door:${slug}`),
      ...OFFERS.map((offer) => `price:${offer}`),
      'prices',
      'keep',
    ];
    expect(earlier).toHaveLength(11);
    for (const name of names) expect(earlier).not.toContain(name);
  });

  it('refuse a page the table counts that has no field', () => {
    const help = WHOLE.map((page) => (page.name === 'help' ? { ...page, counted: true } : page));
    expect(() => pageCounts(help)).toThrow(/help/);
  });
});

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

  it('pick one field each, and no path twice', () => {
    const patterns = COUNTED.map(({ pattern }) => pattern.source);
    expect(new Set(patterns).size).toBe(patterns.length);
    for (const { pattern } of COUNTED) expect(pattern.source.startsWith('^\\/')).toBe(true);
  });

  it('rotate the offers by whole weeks from Monday 1970-01-05', () => {
    const week = 7 * 86_400_000;
    const monday = Date.parse('1970-01-05T00:00:00Z');
    expect([0, 1, 2, 3, -1].map((n) => offerOfWeek(monday + n * week))).toEqual([...OFFERS, OFFERS[0], OFFERS[2]]);
  });
});
