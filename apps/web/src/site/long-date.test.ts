import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { wholeSiteData } from '../../scripts/whole-site-data';
import { longDate } from './long-date';
import { renderSitePage, sitePages } from './render';

const NBSP = String.fromCharCode(0xa0);

describe('longDate', () => {
  it('writes the whole name of the month in both languages, joined by spaces that do not break', () => {
    const day = '2027-01-08' as CalendarDate;
    expect(longDate('en')(day)).toBe(['8', 'January', '2027'].join(NBSP));
    expect(longDate('pt-PT')(day)).toBe(['8', 'de', 'janeiro', 'de', '2027'].join(NBSP));
  });

  it('keeps the day of the calendar wherever the computer stands', () => {
    const zone = process.env.TZ;
    try {
      for (const TZ of ['Pacific/Pago_Pago', 'Pacific/Kiritimati']) {
        process.env.TZ = TZ;
        expect(longDate('en')('2026-12-31' as CalendarDate), TZ).toBe(['31', 'December', '2026'].join(NBSP));
      }
    } finally {
      if (zone === undefined) delete process.env.TZ;
      else process.env.TZ = zone;
    }
  });
});

/** The days of a text that keep their no-break spaces, so that no line can break inside them. */
const joinedDays = (html: string) =>
  html.match(new RegExp(`\\d${NBSP}(?:de${NBSP})?\\p{L}+[.]?${NBSP}(?:de${NBSP})?\\d{4}`, 'gu')) ?? [];
/**
 * The landing page's days that are no running text: the names in its strips, the labels of its charts (drawn, and as its script gets
 * them), the rows of its purchases, and the opening day, kept on one line on purpose. That each fits with the text at twice its size: e2e/front.spec.ts and
 * e2e/site-frame.spec.ts.
 */
const LANDING_LABELS =
  /<text.*?<\/text>| data-ranges="[^"]*"|<ol role="list" data-slot="strip-list".*?<\/ol>|<li data-slot="row".*?<\/li>|<span class="whitespace-nowrap">.*?<\/span>/gs;
/** The text without its links and the words that touch one: those keep their no-break spaces (`unbroken`, long-text.tsx). */
const awayFromLinks = (html: string) => html.replaceAll(/[^ <>]*<a [^>]*>.*?<\/a>[^ <>]*/gs, '');

describe('a day in the running text of a page', () => {
  it('is looked for beside no link and in none, where it stays joined', () => {
    const day = longDate('en')('2027-01-08' as CalendarDate);
    const link = '<a href="/law">the law</a>';
    for (const beside of [
      `${link}${NBSP}of${NBSP}${day}, then`,
      `on ${day}${NBSP}(${link})`,
      `<a href="/law">${day}</a>`,
    ]) {
      expect(joinedDays(beside), beside).toHaveLength(1);
      expect(joinedDays(awayFromLinks(beside)), beside).toEqual([]);
    }
    expect(joinedDays(awayFromLinks(`${link}. On ${day}, and ${link}`))).toHaveLength(1);
  });

  it('may break between its words where large text leaves no line for it, so none keeps its no-break spaces', async () => {
    const data = await wholeSiteData('2026-12-31' as CalendarDate);
    const pages = sitePages(data)
      .map((name) => ({ name, html: renderSitePage(name, { planner: [], site: [] }, data) }))
      .filter(({ html }) => html.includes('@container/page'));
    expect(pages.map(({ name }) => name)).toEqual(expect.arrayContaining(['risk', 'pt/risco', 'pt/ajuda']));
    for (const { name, html } of pages) {
      const [whole = ''] = /<main.*<\/main>/s.exec(html) ?? [];
      const main = name === 'en' || name === 'pt' ? whole.replaceAll(LANDING_LABELS, '') : whole;
      expect(joinedDays(awayFromLinks(main.replaceAll(/<table.*?<\/table>/gs, ''))), name).toEqual([]);
    }
  });
});
