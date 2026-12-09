// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CalendarDate, CoinId } from '@proofofcalm/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createDateFormatter } from '../../../lib/format';
import { type PageCoin, SiteRecordPage } from './index';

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
      links={{ risk: '/site/risk' }}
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
  it('stands hidden between the status line and the list, with no style attribute', () => {
    const { html, doc } = render();
    expect(html).not.toContain('style=');
    const figure = one(doc, 'figure[data-chart]');
    expect(figure.hidden).toBe(true);
    expect(figure.previousElementSibling?.getAttribute('role')).toBe('status');
    expect(figure.nextElementSibling?.tagName).toBe('OL');
  });

  it('draws in an svg no screen reader reads, with both paths, the worth dot and the tick slots', () => {
    const { doc } = render();
    const svg = one(doc, 'figure[data-chart] svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('viewBox')).toMatch(/^0 0 \d+ \d+$/);
    expect(one(svg, 'path[data-put-in]').getAttribute('d')).toBe('');
    expect(one(svg, 'path[data-worth]').getAttribute('d')).toBe('');
    expect(one(svg, 'circle[data-worth-dot]').hasAttribute('hidden')).toBe(true);
    expect(svg.querySelectorAll('text[data-y-tick]').length).toBeGreaterThanOrEqual(6);
    expect(svg.querySelectorAll('text[data-x-tick]').length).toBe(2);
    for (const text of svg.querySelectorAll('text')) expect(text.textContent).toBe('');
  });

  it('names the two lines in a legend, the worth entry hidden until a worth line is drawn', () => {
    const { doc } = render();
    const figure = one(doc, 'figure[data-chart]');
    expect(plain(one(figure, '[data-legend="put-in"]').textContent)).toBe('Money put in');
    const worth = one(figure, '[data-legend="worth"]');
    expect(plain(worth.textContent)).toBe('Worth at each day’s reference close');
    expect(worth.hidden).toBe(true);
  });

  it('holds the gap sentences and the two reasons for no worth line as templates', () => {
    const { doc } = render();
    const figure = one(doc, 'figure[data-chart]');
    expect(templateText(figure, 'template[data-gap="above"]')).toBe('Worth on , above the put in.');
    expect(templateText(figure, 'template[data-gap="below"]')).toBe('Worth on , below the put in.');
    expect(templateText(figure, 'template[data-gap="even"]')).toBe('Worth on , the same as the put in.');
    expect(templateText(figure, 'template[data-gap="noUnits"]')).toBe(
      'No worth line is drawn while a purchase has no units.',
    );
    expect(templateText(figure, 'template[data-gap="noCloses"]')).toBe(
      'No worth line is drawn: no day from the first purchase on has a reference close for every coin held.',
    );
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
    expect(templateText(figure, 'template[data-source-fx]')).toBe('; FX: ECB reference rates');
  });
});
