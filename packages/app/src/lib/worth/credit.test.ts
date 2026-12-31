import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { creditText } from '.';
import { WORDS } from './words.testing';

const CREDITS = ['both', 'kraken', 'mixed'] as const;

/** The three lines of the licence under Credit, in its order: the days of two exchanges, of Kraken alone, of both kinds. */
const licensed = () => {
  const text = readFileSync(new URL('../../../../data/DATA-LICENSE.md', import.meta.url), 'utf8');
  const [, credit = ''] = text.replaceAll('\r\n', '\n').split('\n## Credit\n');
  const quotes = credit.split('\n## ')[0]?.match(/(?:^ {2}> .+\n)+/gmu) ?? [];
  return quotes.map((quote) =>
    quote
      .trim()
      .replace(/^> /u, '')
      .replaceAll(/\n {2}> /gu, ' '),
  );
};

describe('creditText', () => {
  it('is the line of the licence, letter by letter', () => {
    expect(CREDITS.map((credit) => creditText(WORDS.en.t, credit))).toEqual(licensed());
  });
  it('is the drawn line in Portuguese', () => {
    expect(CREDITS.map((credit) => creditText(WORDS.pt.t, credit))).toEqual([
      'Fechos de referência derivados de dados públicos da Kraken e da Bitstamp',
      'Fechos de referência: os fechos diários da própria Kraken, de dados públicos da Kraken',
      'Fechos de referência derivados de dados públicos da Kraken e da Bitstamp; nos dias em que só há o da Kraken, é esse que vale',
    ]);
  });
});
