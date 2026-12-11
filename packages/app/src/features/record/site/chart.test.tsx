// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CalendarDate, CoinId } from '@proofofcalm/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTranslator } from 'use-intl';
import { describe, expect, it } from 'vitest';
import closes from '../../../lib/closes/messages/en.json';
import { createDateFormatter } from '../../../lib/format';
import { type PageCoin, type RecordLinks, SiteRecordPage } from './index';

const doorLinks = (prefix: string): RecordLinks['doors'] => [{ slug: 'bitpanda', href: `${prefix}door/bitpanda` }];

// The record page's long view (DOMAIN §3.14; ADR-0022), as the prerender writes it: a hidden figure the page's script
// fills, an svg no screen reader reads (the gap sentence says the figure), and the data line of LEGAL §4's row for the
// first view of past values, with §9's past-performance sentence as its second sentence in the same element.

const COINS: readonly PageCoin[] = [
  {
    id: 'BTC' as CoinId,
    name: 'Bitcoin',
    first: '2014-01-07' as CalendarDate,
    last: '2026-12-03' as CalendarDate,
    decimals: 8,
  },
];
const ROOT = resolve(import.meta.dirname, '../../../../../..');
const date = createDateFormatter('en-GB');

const render = () => {
  const html = renderToStaticMarkup(
    <SiteRecordPage
      coins={COINS}
      portugal={null}
      today={'2026-12-08' as CalendarDate}
      links={{
        risk: '/site/risk',
        otherAssets: '/en/door/other-assets',
        keep: '/en/keep',
        doors: doorLinks('/en/'),
        price: '/en/price',
        otherLanguage: '/pt/record',
      }}
      language="en"
    />,
  );
  return { html, doc: new DOMParser().parseFromString(html, 'text/html') };
};
const one = (root: ParentNode, selector: string) => {
  const found = root.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`no ${selector}`);
  return found;
};
const plain = (text: string | null | undefined) => (text ?? '').replaceAll(' ', ' ').replace(/\s+/g, ' ').trim();
const templateText = (root: ParentNode, selector: string) =>
  plain((one(root, selector) as HTMLTemplateElement).content.textContent);

/** LEGAL §4's data line for the chart and §9's condition (a): the row's past-performance sentence as its second. */
const legal = () => {
  const text = readFileSync(resolve(ROOT, 'docs/LEGAL.md'), 'utf8').replace(/\s+/g, ' ');
  const line = /the data line "(\[Source\] closes, \[first date\] to \[last date\]\.)"/.exec(text)?.[1];
  const past = /\[last date\]\. (Past performance is not a reliable indicator of future results\.)"/.exec(text)?.[1];
  if (line === undefined || past === undefined) throw new Error('LEGAL §4 has no data line for the chart');
  return { line, past };
};
/** DATA-LICENSE's mixed credit line, the one the integration read's repro calls for. */
const mixedCredit = () => {
  const text = readFileSync(resolve(ROOT, 'packages/data/DATA-LICENSE.md'), 'utf8');
  const item = text.slice(text.indexOf('- Days of both kinds:')).split('\n- ')[0] ?? '';
  return item
    .split('\n')
    .filter((each) => each.trim().startsWith('>'))
    .map((each) => each.trim().slice(1).trim())
    .join(' ');
};

describe('the record page’s chart', () => {
  it('stands hidden between the country chips and the list’s counted-to line, with no style attribute', () => {
    const { html, doc } = render();
    expect(html).not.toContain('style=');
    const figure = one(doc, 'figure[data-chart]');
    expect(figure.hidden).toBe(true);
    // The status line sits above the form's fields, so the chart no longer follows it (page.tsx).
    expect(figure.previousElementSibling?.tagName).toBe('FIELDSET');
    expect(figure.nextElementSibling?.matches('[data-held-to]')).toBe(true);
    expect(figure.nextElementSibling?.nextElementSibling?.tagName).toBe('OL');
  });

  it('draws both paths in a viewBox svg no screen reader reads', () => {
    const { doc } = render();
    const svg = one(doc, 'figure[data-chart] svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('viewBox')).toMatch(/^0 0 \d+ \d+$/);
    expect(one(svg, 'path[data-put-in]').getAttribute('d')).toBe('');
    expect(one(svg, 'path[data-worth]').getAttribute('d')).toBe('');
    expect(svg.querySelectorAll('text, circle')).toHaveLength(0);
  });

  it('lays the tick labels and the worth dot over the plot in an svg with no viewBox, at 12 px and 8 px across', () => {
    const { doc } = render();
    const [lines, labels] = doc.querySelectorAll<SVGSVGElement>('figure[data-chart] svg');
    if (lines === undefined || labels === undefined) throw new Error('no labels svg');
    expect(labels.parentElement).toBe(lines.parentElement);
    expect(labels.getAttribute('aria-hidden')).toBe('true');
    expect(labels.hasAttribute('viewBox')).toBe(false);
    expect(labels.getAttribute('class')?.split(' ')).toEqual(expect.arrayContaining(['absolute', 'inset-0']));
    expect(lines.parentElement?.classList.contains('relative')).toBe(true);
    // The viewBox the script divides by is the lines' own.
    expect(`0 0 ${labels.dataset.viewWidth} ${labels.dataset.viewHeight}`).toBe(lines.getAttribute('viewBox'));
    const dot = one(labels, 'circle[data-worth-dot]');
    expect(dot.hasAttribute('hidden')).toBe(true);
    expect(dot.getAttribute('r')).toBe('4');
    const ticks = [...labels.querySelectorAll('text')];
    expect(labels.querySelectorAll('text[data-y-tick]').length).toBeGreaterThanOrEqual(6);
    expect(labels.querySelectorAll('text[data-x-tick]').length).toBe(2);
    for (const text of ticks) {
      expect(text.textContent).toBe('');
      expect(text.getAttribute('class')?.split(' ')).toEqual(['nums', 'text-12', 'fill-ink-2']);
      expect(text.getAttribute('x') ?? text.getAttribute('y')).toMatch(/^\d+(\.\d+)?%$/);
    }
  });

  it('names the two lines in a legend, the worth entry hidden until a worth line is drawn', () => {
    const { doc } = render();
    const figure = one(doc, 'figure[data-chart]');
    expect(plain(one(figure, '[data-legend="put-in"]').textContent)).toBe('Money put in');
    const worth = one(figure, '[data-legend="worth"]');
    expect(plain(worth.textContent)).toBe("Worth of the units listed, at each day's reference close");
    expect(worth.hidden).toBe(true);
  });

  it('holds the gap sentences and the three reasons for no worth line as templates', () => {
    const { doc } = render();
    const figure = one(doc, 'figure[data-chart]');
    expect(templateText(figure, 'template[data-gap="above"]')).toBe('Worth on , above the put in by that day.');
    expect(templateText(figure, 'template[data-gap="below"]')).toBe('Worth on , below the put in by that day.');
    expect(templateText(figure, 'template[data-gap="even"]')).toBe('Worth on , the same as the put in by that day.');
    expect(templateText(figure, 'template[data-gap="noUnits"]')).toBe(
      'The chart draws no worth line while a purchase has no units: type them on its line below.',
    );
    expect(templateText(figure, 'template[data-gap="noCloses"]')).toBe(
      'No worth line yet: the reference closes end on , and the line starts with the next close for every coin held.',
    );
    const end = (one(figure, 'template[data-gap="noCloses"]') as HTMLTemplateElement).content;
    expect([...end.querySelectorAll<HTMLElement>('[data-slot]')].map((slot) => slot.dataset.slot)).toEqual(['last']);
    // The record's coins end on different days: the line names the coins whose closes end first, and that day.
    expect(templateText(figure, 'template[data-gap="noClosesOf"]')).toBe(
      'No worth line yet: the reference closes for end on , and the line starts with the next close for every coin held.',
    );
    const of = (one(figure, 'template[data-gap="noClosesOf"]') as HTMLTemplateElement).content;
    expect([...of.querySelectorAll<HTMLElement>('[data-slot]')].map((slot) => slot.dataset.slot)).toEqual([
      'coins',
      'last',
    ]);
    // A bought coin's file with no day has no end date to name.
    expect(templateText(figure, 'template[data-gap="noClosesNone"]')).toBe(
      'No worth line yet: a coin listed has no reference close so far.',
    );
    const none = (one(figure, 'template[data-gap="noClosesNone"]') as HTMLTemplateElement).content;
    expect(none.querySelectorAll('[data-slot]')).toHaveLength(0);
  });

  it('writes the data line as one element: LEGAL §4’s row, then §9’s past-performance sentence', () => {
    const { doc } = render();
    const figure = one(doc, 'figure[data-chart]');
    const line = one(figure, 'figcaption [data-chart-data]');
    expect(line.hidden).toBe(true);
    expect(line.querySelectorAll('a')).toHaveLength(0);
    const source = templateText(figure, 'template[data-source="mixed"]');
    expect(source).toBe(mixedCredit());
    const [first, last] = ['2025-03-01', '2026-12-03'].map((day) => date(day as CalendarDate));
    const slots: Record<string, string> = { source, first: first ?? '', last: last ?? '' };
    for (const slot of line.querySelectorAll<HTMLElement>('[data-slot]'))
      slot.textContent = slots[slot.dataset.slot ?? ''] ?? '';
    // The credit line names the closes itself, so LEGAL's "[Source] closes" is DATA-LICENSE's line for the days drawn.
    const { line: row, past } = legal();
    const expected = `${row
      .replace('[Source] closes', source)
      .replace('[first date]', first ?? '')
      .replace('[last date]', last ?? '')} ${past}`;
    expect(plain(line.textContent)).toBe(plain(expected));
  });

  it('puts the FX part after the dates, so they never read as the span of the ECB’s rates', () => {
    const { doc } = render();
    const figure = one(doc, 'figure[data-chart]');
    const line = one(figure, 'figcaption [data-chart-data]');
    const fx = templateText(figure, 'template[data-source-fx]');
    expect(fx).toBe('; FX: ECB reference rates');
    const slots: Record<string, string> = { source: 'Source', first: 'first', last: 'last', fx };
    for (const slot of line.querySelectorAll<HTMLElement>('[data-slot]'))
      slot.textContent = slots[slot.dataset.slot ?? ''] ?? '';
    expect(plain(line.textContent)).toBe(
      'Source, first to last; FX: ECB reference rates. Past performance is not a reliable indicator of future results.',
    );
  });

  it('holds the line naming the coins converted from US dollars hidden, in the app’s words', () => {
    const { doc } = render();
    const usd = one(doc, 'figure[data-chart] figcaption [data-chart-usd]');
    expect(usd.hidden).toBe(true);
    expect(usd.previousElementSibling?.hasAttribute('data-chart-data')).toBe(true);
    expect([...usd.querySelectorAll<HTMLElement>('[data-slot]')].map((slot) => slot.dataset.slot)).toEqual(['coins']);
    // The app's own line for a span of days in euros, as the simulator and the tax-year header fill it.
    const t = createTranslator({ locale: 'en', messages: { closes }, namespace: 'closes' });
    const app = t('usdLine', { coins: 'Bitcoin', count: Number.POSITIVE_INFINITY, span: 'each', next: 'none' });
    expect(`Bitcoin${plain(usd.textContent)}`).toBe(plain(app));
    expect(plain(usd.textContent)).toBe(
      ": Kraken's closes in US dollars, converted to euros at the ECB's reference rate of each day. A weekend or holiday uses the last rate before it.",
    );
  });
});
