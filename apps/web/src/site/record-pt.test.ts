import { readFileSync } from 'node:fs';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { NOINDEX_PAGES, PUBLIC_PREFIXES } from '../../lib/site/indexing';
import { loadSiteData, renderSitePage, sitePages } from './render';

// The first public pages under /pt/ (docs/ROADMAP.md M3 Done when 10; ADR-0045 Deviations of 2026-12-09): the record
// page and its keep page in pt-PT, their prefix setting their language, their links staying under /pt/, and no other
// page under /pt/. A public page asked for in another language than its prefix's still has none.

const assets = ['<link rel="stylesheet" crossorigin href="/assets/app-CxquZUos.css">'];
const index: unknown = JSON.parse(
  readFileSync(new URL('../../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
);
const data = await loadSiteData('2026-10-20' as CalendarDate, undefined, index);
const hrefs = (html: string) => [...html.matchAll(/ href="([^"]+)"/g)].map((match) => match[1]);

describe('the record pages under /pt/', () => {
  it('are written after the English record and keep pages, and are the only pages under /pt/ besides the doors', () => {
    const pages = sitePages(data);
    const english = pages.indexOf('en/keep');
    expect(pages.slice(english - 1, english + 3)).toEqual(['en/record', 'en/keep', 'pt/record', 'pt/keep']);
    expect(pages.filter((name) => name.startsWith('pt/') && !/^pt\/(door|price)\//.test(name))).toEqual([
      'pt/record',
      'pt/keep',
    ]);
    expect(PUBLIC_PREFIXES).toEqual(['/en/', '/pt/']);
  });

  it('render /pt/record in pt-PT, its Keep link at /pt/keep and its canonical its own address', () => {
    const html = renderSitePage('pt/record', assets, data);
    expect(html).toContain('<html lang="pt-PT">');
    expect(html).toContain('<link rel="canonical" href="https://proofofcalm.com/pt/record">');
    expect(hrefs(html)).toContain('/pt/keep');
    expect(hrefs(html)).not.toContain('/en/keep');
  });

  it('render /pt/keep in pt-PT, its way back at /pt/record, out of search whatever the switch says', () => {
    const html = renderSitePage('pt/keep', assets, data);
    expect(html).toContain('<html lang="pt-PT">');
    expect(hrefs(html)).toContain('/pt/record');
    expect(hrefs(html)).not.toContain('/en/record');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(NOINDEX_PAGES).toContain('/pt/keep');
  });

  it('keep the English pages in English with their English links', () => {
    const record = renderSitePage('en/record', assets, data);
    expect(record).toContain('<html lang="en">');
    expect(hrefs(record)).toContain('/en/keep');
    expect(hrefs(renderSitePage('en/keep', assets, data))).toContain('/en/record');
  });

  it('refuse a language their prefix does not give', () => {
    expect(() => renderSitePage('en/record', assets, data, 'pt-PT')).toThrow('en/record has no pt-PT page');
    expect(() => renderSitePage('pt/record', assets, data, 'en')).toThrow('pt/record has no en page');
    expect(() => renderSitePage('pt/keep', assets, data, 'de')).toThrow('pt/keep has no de page');
  });
});
