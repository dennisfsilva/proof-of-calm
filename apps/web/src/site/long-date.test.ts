import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { longDate } from './long-date';
import { loadSiteData, renderSitePage, sitePages } from './render';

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

describe('a day in the running text of a page', () => {
  it('may break between its words where large text leaves no line for it, so none keeps its no-break spaces', async () => {
    const data = await loadSiteData('2026-12-31' as CalendarDate);
    const pages = sitePages(data)
      .map((name) => ({ name, html: renderSitePage(name, { planner: [], site: [] }, data) }))
      .filter(({ html }) => html.includes('@container/page'));
    expect(pages.map(({ name }) => name)).toEqual(expect.arrayContaining(['risk', 'pt/risco', 'pt/ajuda']));
    const joined = new RegExp(`\\d${NBSP}(?:de${NBSP})?\\p{L}+[.]?${NBSP}(?:de${NBSP})?\\d{4}`, 'gu');
    for (const { name, html } of pages) {
      const [main = ''] = /<main.*<\/main>/s.exec(html) ?? [];
      expect(main.replaceAll(/<table.*?<\/table>/gs, '').match(joined), name).toBeNull();
    }
  });
});
