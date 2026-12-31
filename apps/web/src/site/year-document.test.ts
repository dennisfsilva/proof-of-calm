import { type SampleRow, sampleRows } from '@proofofcalm/app/lib/sample';
import type { CalendarDate, Units } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
    title: 'Record of 2025',
    span: (count: number) => `${count} entries, 1 January to 31 December`,
    head: ['Date', 'Entry', 'Units', 'EUR'],
    first: ['2025-01-17', 'Bought', '0.073794 ETH', '250.00'],
    sale: ['2025-08-14', 'Sold', '0.150000 ETH', '584.47'],
    last: ['2025-08-15', 'Bought', '0.000996 BTC', '100.00'],
  },
  'pt-PT': {
    sample: 'Dados de exemplo, não são os teus.',
    title: 'Registo de 2025',
    span: (count: number) => `${count} movimentos, de 1 de janeiro a 31 de dezembro`,
    head: ['Data', 'Tipo', 'Unidades', 'EUR'],
    first: ['2025-01-17', 'Compra', '0,073794 ETH', '250,00'],
    sale: ['2025-08-14', 'Venda', '0,150000 ETH', '584,47'],
    last: ['2025-08-15', 'Compra', '0,000996 BTC', '100,00'],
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
    expect(parts(sheet(language), 'p').map(plain)).toEqual([
      words.sample,
      words.title,
      words.span(11),
      'Proof of Calm · 1 / 2',
    ]);
  });

  it('shows the first seven entries of the year, each in the words and figures of the language', () => {
    const [head, ...rows] = rowsOf(sheet(language));
    expect(head).toEqual(words.head);
    expect(rows.map(([day]) => day)).toEqual(
      of2025()
        .slice(0, 7)
        .map(({ date }) => date),
    );
    expect([rows[0], rows[5], rows[6]]).toEqual([words.first, words.sale, words.last]);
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

  it('counts its entries and its pages from the rows', () => {
    const [first] = of2025();
    const more = Array.from({ length: 4 }, (_, day) => ({ ...first, date: `2025-12-2${day}` }) as SampleRow);
    vi.mocked(sampleRows).mockReturnValue([...read('threeYears'), ...more]);
    const said = parts(sheet(language), 'p').map(plain);
    expect(said.slice(2)).toEqual([words.span(15), 'Proof of Calm · 1 / 3']);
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
