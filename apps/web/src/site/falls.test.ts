import { COINS } from '@proofofcalm/content';
import { loadCycleDrawdowns } from '@proofofcalm/content/cycles';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../lib/site/pages';
import en from '../../messages/en.json';
import pt from '../../messages/pt-PT.json';
import { FallsTable } from './falls';

// The Risk page's dated falls (docs/LEGAL.md §5): the cycles file's rows in the page's language, then the line that
// names who published the prices.

type Rows = Parameters<typeof FallsTable>[0]['rows'];

const loaded = loadCycleDrawdowns();
if (!loaded.ok) throw new Error(loaded.error.join('\n'));
const FILE = loaded.value;

const html = (rows: Rows, language: PageLanguage = 'en') =>
  renderToStaticMarkup(createElement(FallsTable, { rows, language }));
/** Markup as the text a screen reader reads: tags dropped, no-break spaces as spaces. */
const text = (markup: string) => markup.replace(/<[^>]+>/g, '').replace(/\s/gu, ' ');
const rowsOf = (markup: string) =>
  [...(markup.match(/<tbody>(.*?)<\/tbody>/)?.[1] ?? '').matchAll(/<tr[^>]*>(.*?)<\/tr>/g)].map((row) =>
    [...(row[1] ?? '').matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map((cell) => cell[1] ?? ''),
  );
const sourceOf = (markup: string) => markup.match(/<\/table><\/div><p[^>]*>(.*?)<\/p>$/)?.[1] ?? '';

// Synthetic rows: dates and figures no row of the cycles file holds.
const row = (over: object) => ({ ...FILE[0], coin: 'BTC', high: '2012-03-09', low: '2012-10-21', fall: '61', ...over });
const rows = (...list: object[]) => list.map(row) as unknown as Rows;

const names = new Map<string, string>(COINS.map(({ id, name }) => [id, name]));
const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'],
  'pt-PT': ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'],
};
const day = (date: string, language: PageLanguage) => {
  const [year, month, dayOfMonth] = date.split('-').map(Number);
  return `${dayOfMonth} ${MONTHS[language][(month ?? 0) - 1]} ${year}`;
};

describe('the table of falls', () => {
  it.each([
    ['en', ['Coin', 'Fall', 'High', 'Low']],
    ['pt-PT', ['Moeda', 'Queda', 'Máximo', 'Mínimo']],
  ] as const)('lists every row of the cycles file in %s: coin, fall, high and low', (language, heads) => {
    const markup = html(FILE, language);
    const head = markup.match(/<thead>(.*?)<\/thead>/)?.[1] ?? '';
    // The fall, the main figure, comes right after the coin (docs/DESIGN.md §8).
    expect([...head.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map((match) => match[1])).toEqual(heads);
    expect(FILE.length).toBeGreaterThan(0);
    expect(rowsOf(markup).map((cells) => cells.map(text))).toEqual(
      FILE.map(({ coin, fall, high, low }) => [names.get(coin), `${fall}%`, day(high, language), day(low, language)]),
    );
    expect(markup).not.toMatch(/<script| style=/);
  });

  it('writes no day that can break across lines', () => {
    for (const language of ['en', 'pt-PT'] as const) {
      for (const [, , high, low] of rowsOf(html(FILE, language))) expect(`${high}${low}`).not.toContain(' ');
    }
  });

  it("reads a coin's name at each of its rows and shows it at the first", () => {
    const coins = rowsOf(html(rows({}, { high: '2014-02-03' }, { coin: 'ETH' }, { coin: 'BTC' }))).map(
      ([coin]) => coin,
    );
    expect(coins).toEqual([
      'Bitcoin',
      '<span class="sr-only">Bitcoin</span>',
      'Ethereum',
      // A coin that comes back after another one is shown again.
      'Bitcoin',
    ]);
    expect(html(FILE).match(/<th scope="row"/g)).toHaveLength(FILE.length);
  });

  it('sits in a region that takes the focus and is named by its caption', () => {
    // The page runs no script, so the region cannot wait for a measurement that it scrolls (docs/DESIGN.md §8).
    for (const [language, caption] of [
      ['en', 'Falls from each high to the lowest price after it'],
      ['pt-PT', 'Quedas de cada máximo até ao preço mais baixo depois dele'],
    ] as const) {
      const markup = html(FILE, language);
      const region = markup.match(/^<div([^>]*)><table/)?.[1] ?? '';
      const attribute = (name: string) => region.match(new RegExp(` ${name}="([^"]*)"`))?.[1];
      expect(attribute('tabindex')).toBe('0');
      expect(attribute('role')).toBe('region');
      const id = attribute('aria-labelledby') ?? '';
      expect(id).not.toBe('');
      expect(markup).toMatch(new RegExp(`<table[^>]*><caption id="${id}"[^>]*>${caption}</caption>`));
    }
  });

  it('names who published the prices of the cycles file under the table, in the approved words', () => {
    expect(sourceOf(html(FILE))).toBe(
      'Highest and lowest prices within the day, in US dollars, from Bitcoinity (Mt.\u00a0Gox), Bitstamp, Coinbase, and CoinMarketCap. The falls are Proof of Calm’s own computation.',
    );
    expect(sourceOf(html(FILE, 'pt-PT'))).toBe(
      'Preços mais altos e mais baixos dentro do dia, em dólares, da Bitcoinity (Mt.\u00a0Gox), da Bitstamp, da Coinbase e da CoinMarketCap. As quedas são um cálculo próprio do Proof of Calm.',
    );
  });

  it('names the publishers of the rows it shows and no other, each once and by name', () => {
    const some = rows({ publisher: 'Coinbase' }, { publisher: 'Bitstamp and Coinbase' }, { publisher: 'Bitstamp' });
    expect(sourceOf(html(some))).toContain('in US dollars, from Bitstamp and Coinbase. The falls');
    expect(sourceOf(html(some, 'pt-PT'))).toContain('em dólares, da Bitstamp e da Coinbase. As quedas');
    expect(sourceOf(html(rows({ publisher: 'Bitstamp' }), 'pt-PT'))).toContain('em dólares, da Bitstamp. As quedas');
  });

  it('stops at a row on daily closes, which the source line has no words for', () => {
    for (const language of ['en', 'pt-PT'] as const) {
      expect(() => html(rows({}, { publisher: 'Kraken', basis: 'close' }), language)).toThrow(
        'the fall of BTC from 2012-03-09 is between daily closes, and the source line has no words for it',
      );
    }
  });

  it('stops at a coin the catalogue does not name', () => {
    expect(() => html(rows({ coin: 'NONE' }))).toThrow('NONE is not in the coin catalogue');
  });

  // The paragraph over the table says so, and it is true only while no row starts at a high after those of 2021. The
  // pull request that adds such a row (#593) takes the sentence out of both files.
  it('is said to lack the falls since the last highs only while it does', () => {
    const lacks = FILE.every(({ high }) => high < '2022-01-01');
    expect(en.legal.risk.falls.p1.includes('The falls since the last highs are not in the table yet.')).toBe(lacks);
    expect(pt.legal.risk.falls.p1.includes('As quedas desde os últimos máximos ainda não estão na tabela.')).toBe(
      lacks,
    );
  });
});
