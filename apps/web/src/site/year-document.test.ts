import { type SampleRow, sampleRows } from '@proofofcalm/app/lib/sample';
import type { CalendarDate, Units } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { siteTranslator } from '../../lib/site-messages';
import { YearDocument } from './year-document';

// The first page of a year as a document, on Pricing (docs/UX.md §3): the sample's own entries of 2025, counted here
// from its rows and never typed.

const { sampleRows: read } =
  await vi.importActual<typeof import('@proofofcalm/app/lib/sample')>('@proofofcalm/app/lib/sample');
vi.mock('@proofofcalm/app/lib/sample', () => ({ sampleRows: vi.fn() }));
beforeEach(() => {
  vi.mocked(sampleRows).mockImplementation(read);
});

const WORDS = {
  en: {
    sample: 'Sample data, not yours.',
    title: 'Crypto record of 2025',
    span: (purchases: number) => `${purchases} purchases and 1 sale, 1 January to 31 December`,
    page: (pages: number) => `Proof of Calm · Page 1 of ${pages}`,
    head: ['Date', 'Type', 'Units', 'EUR'],
    days: ['17 Jan 2025', '15 Apr 2025', '15 May 2025', '15 Jun 2025', '15 Jul 2025', '14 Aug 2025', '15 Aug 2025'],
    first: ['17 Jan 2025', 'Bought', '0.073794 ETH', '250.00'],
    sale: ['14 Aug 2025', 'Sold', '0.150000 ETH', '584.47'],
    last: ['15 Aug 2025', 'Bought', '0.000996 BTC', '100.00'],
  },
  'pt-PT': {
    sample: 'Dados de exemplo, não são os teus.',
    title: 'Registo de cripto de 2025',
    span: (purchases: number) => `${purchases} compras e 1 venda, de 1 de janeiro a 31 de dezembro`,
    page: (pages: number) => `Proof of Calm · Página 1 de ${pages}`,
    head: ['Data', 'Tipo', 'Unidades', 'EUR'],
    days: ['17/01/2025', '15/04/2025', '15/05/2025', '15/06/2025', '15/07/2025', '14/08/2025', '15/08/2025'],
    first: ['17/01/2025', 'Compra', '0,073794 ETH', '250,00'],
    sale: ['14/08/2025', 'Venda', '0,150000 ETH', '584,47'],
    last: ['15/08/2025', 'Compra', '0,000996 BTC', '100,00'],
  },
} as const;

const sheet = (language: 'en' | 'pt-PT') => renderToStaticMarkup(createElement(YearDocument, { language }));
const plain = (html: string) => html.replace(/<[^>]*>/g, '').replaceAll('\u00a0', ' ');
const parts = (html: string, tag: string) =>
  [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>(.*?)</${tag}>`, 'gs'))].map(([, inner = '']) => inner);
const rowsOf = (html: string) => parts(html, 'tr').map((row) => parts(row, 't[hd]').map(plain));
const of2025 = () => read('threeYears').filter(({ date }) => date.startsWith('2025-'));

describe.each(['en', 'pt-PT'] as const)('the sample of a year as a document in %s', (language) => {
  const words = WORDS[language];

  it('says first that it is a sample, then its year, its entries and its page', () => {
    expect(of2025()).toHaveLength(11);
    expect(parts(sheet(language), 'p').map(plain)).toEqual([words.sample, words.title, words.span(10), words.page(2)]);
  });

  it('shows the first seven entries of the year, each in the words and figures of the language', () => {
    const [head, ...rows] = rowsOf(sheet(language));
    expect(head).toEqual(words.head);
    expect(rows.map(([day]) => day)).toEqual(words.days);
    expect([rows[0], rows[5], rows[6]]).toEqual([words.first, words.sale, words.last]);
  });

  it('writes a day as people do on paper, and marks it as the date it is', () => {
    const days = [...sheet(language).matchAll(/<td[^>]*><time datetime="([^"]*)">([^<]*)<\/time><\/td>/gi)];
    expect(days.map(([, iso]) => iso)).toEqual(
      of2025()
        .slice(0, 7)
        .map(({ date }) => date),
    );
    expect(days.map(([, , day = '']) => plain(day))).toEqual(words.days);
  });

  it('has no currency sign beside an amount, since the column names the currency', () => {
    expect(sheet(language)).not.toContain('€');
    for (const cells of parts(sheet(language), 'tr')
      .slice(1)
      .map((row) => parts(row, 'td')))
      expect(cells[3]).toMatch(/^\d+[.,]\d\d$/);
  });

  it('keeps its table in a box with a name that a keyboard can scroll', () => {
    const html = sheet(language);
    expect(html.match(/<th scope="col"/g)).toHaveLength(4);
    const [, name, inside] =
      /<div(?=[^>]*tabindex="0")(?=[^>]*role="region")[^>]*aria-labelledby="([^"]*)"[^>]*>(.*?)<\/div>/s.exec(html) ??
      [];
    expect(inside).toMatch(/^<table\b.*<\/table>$/s);
    expect(/<table[^>]*aria-labelledby="([^"]*)"/.exec(html)?.[1]).toBe(name);
    expect(
      plain(
        html
          .split(`id="${name}"`)[1]
          ?.split('</p>')[0]
          ?.replace(/^[^>]*>/, '') ?? '',
      ),
    ).toBe(words.title);
  });

  it('keeps the year with the word before it, where its title takes two lines', () => {
    const [, title = ''] = parts(sheet(language), 'p');
    const [last] = parts(title, 'span').slice(-1);
    expect(last).toBe(language === 'en' ? 'of 2025' : 'de 2025');
  });

  it('counts its purchases, its sales and its pages from the rows', () => {
    const [first] = of2025();
    const more = Array.from({ length: 4 }, (_, day) => ({ ...first, date: `2025-12-2${day}` }) as SampleRow);
    vi.mocked(sampleRows).mockReturnValue([...read('threeYears'), ...more]);
    const said = parts(sheet(language), 'p').map(plain);
    expect(said.slice(2)).toEqual([words.span(14), words.page(3)]);
  });

  it('stops for a transfer anywhere in the year, which it has no word for, and for none of another year', () => {
    const move = (date: string): SampleRow => ({
      kind: 'move',
      date: date as CalendarDate,
      coin: 'BTC',
      amount: null,
      units: '0.01' as Units,
      place: 'Kraken',
      to: 'Ledger',
      received: '0.01' as Units,
    });
    vi.mocked(sampleRows).mockReturnValue([...read('threeYears'), move('2024-12-31')]);
    expect(() => sheet(language)).not.toThrow();
    // The last entry of the year stands on the second page: the sheet counts it all the same.
    vi.mocked(sampleRows).mockReturnValue([...read('threeYears'), move('2025-12-31')]);
    expect(() => sheet(language)).toThrow('2025-12-31');
  });
});

// The sample has ten purchases and one sale in its year, and the message holds for any other number of them.
describe.each([
  {
    language: 'en',
    cases: {
      '10 purchases and 2 sales, 1 January to 31 December': [10, 2],
      '1 purchase and 1 sale, 1 January to 31 December': [1, 1],
      '1 purchase and 0 sales, 1 January to 31 December': [1, 0],
    },
  },
  {
    language: 'pt-PT',
    cases: {
      '10 compras e 2 vendas, de 1 de janeiro a 31 de dezembro': [10, 2],
      '1 compra e 1 venda, de 1 de janeiro a 31 de dezembro': [1, 1],
      '1 compra e 0 vendas, de 1 de janeiro a 31 de dezembro': [1, 0],
    },
  },
] as const)('the line under the title in $language', ({ language, cases }) => {
  it.each(Object.entries(cases))('says "%s"', (said, [purchases, sales]) => {
    const t = siteTranslator('pricing', language);
    const words = t('sheet.span', { purchases, bought: `${purchases}`, sales, sold: `${sales}` });
    expect(plain(words)).toBe(said);
  });
});
