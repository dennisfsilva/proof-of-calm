import { readFileSync } from 'node:fs';
import { RECORD_MESSAGES } from '@proofofcalm/app/features/record/site';
import type { CalendarDate } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { DOOR_SLUGS } from '../../lib/counts/fields';
import { PAGES } from '../../lib/site/pages';
import { wholeSiteData } from '../../scripts/whole-site-data';
import { renderSitePage, sitePages } from './render';

// The first public pages under /pt/ (docs/ROADMAP.md M3 Done when 10; ADR-0045 Deviations of 2026-12-09): the record
// page and its keep page in pt-PT, their prefix setting their language, their links staying under /pt/, and no other
// page under /pt/. A public page asked for in another language than its prefix's still has none.

const assets = { planner: ['<link rel="stylesheet" crossorigin href="/assets/app-CxquZUos.css">'], site: [] };
const index: unknown = JSON.parse(
  readFileSync(new URL('../../../../packages/data/prices/index.json', import.meta.url), 'utf8'),
);
const data = await wholeSiteData('2026-10-20' as CalendarDate, index);
const hrefs = (html: string) => [...html.matchAll(/ href="([^"]+)"/g)].map((match) => match[1]);

describe('the record pages under /pt/', () => {
  it('are written after the English record and keep pages, and are the only pages under /pt/ besides the doors, Pricing, What to keep, the guide, the two answers, Help, About, the legal pages, the one for a wrong address and the UK page', () => {
    const pages = sitePages(data);
    const english = pages.indexOf('en/keep');
    expect(pages.slice(english - 1, english + 3)).toEqual(['en/record', 'en/keep', 'pt/record', 'pt/keep']);
    // Pricing, What to keep, the guide, the two answers, Help, About, the five legal pages in pt-PT, the page for a wrong address and the UK page are site pages, written first (legal-pt.test.ts, head.test.ts).
    expect(pages.filter((name) => name.startsWith('pt/') && !/^pt\/(door|price)\//.test(name))).toEqual([
      'pt/preco',
      'pt/o-que-guardar-para-o-irs',
      'pt/irs-cripto',
      'pt/acoes-e-etfs/sim',
      'pt/acoes-e-etfs/nao',
      'pt/ajuda',
      'pt/sobre',
      'pt/termos',
      'pt/privacidade',
      'pt/risco',
      'pt/cookies',
      'pt/contacto',
      'pt/404',
      'pt/not-available',
      'pt/record',
      'pt/keep',
    ]);
  });

  it('render /pt/record in pt-PT, its Keep link at /pt/keep and its canonical its own address', () => {
    const html = renderSitePage('pt/record', assets, data);
    expect(html).toContain('<html lang="pt-PT"');
    expect(html).toContain('<link rel="canonical" href="https://proofofcalm.com/pt/record">');
    expect(hrefs(html)).toContain('/pt/keep');
    expect(hrefs(html)).not.toContain('/en/keep');
  });

  it('render /pt/keep in pt-PT, its way back at /pt/record, out of search because no row of the table names it', () => {
    const html = renderSitePage('pt/keep', assets, data);
    expect(html).toContain('<html lang="pt-PT"');
    expect(hrefs(html)).toContain('/pt/record');
    expect(hrefs(html)).not.toContain('/en/record');
    expect(html).toContain('<meta name="robots" content="noindex, nofollow">');
    expect(PAGES.flatMap((row) => Object.values(row.path))).not.toContain('/pt/keep');
  });

  it('keep the English pages in English with their English links', () => {
    const record = renderSitePage('en/record', assets, data);
    expect(record).toContain('<html lang="en"');
    expect(hrefs(record)).toContain('/en/keep');
    expect(hrefs(renderSitePage('en/keep', assets, data))).toContain('/en/record');
  });

  it('link each record page to its twin in the other language before the headline, named in that language', () => {
    for (const [name, href, lang, label] of [
      ['en/record', '/pt/record', 'pt-PT', 'Português'],
      ['pt/record', '/en/record', 'en', 'English'],
    ] as const) {
      const html = renderSitePage(name, assets, data);
      const link = new RegExp(`<a href="${href}"([^>]*)>${label}</a>`).exec(html);
      expect(link, name).not.toBeNull();
      expect(link?.[1], name).toMatch(new RegExp(`\\blang="${lang}"`));
      expect(link?.[1], name).toMatch(new RegExp(`\\bhreflang="${lang}"`, 'i'));
      expect(link?.index ?? Infinity, name).toBeLessThan(html.indexOf('<h1'));
    }
  });

  it('refuse a language their prefix does not give', () => {
    expect(() => renderSitePage('en/record', assets, data, 'pt-PT')).toThrow('en/record has no pt-PT page');
    expect(() => renderSitePage('pt/record', assets, data, 'en')).toThrow('pt/record has no en page');
    expect(() => renderSitePage('pt/keep', assets, data, 'de')).toThrow('pt/keep has no de page');
  });
});

// The record page's own description (#773's brand finding; ADR-0045, 2026-12-11): its meta description and link preview describe the
// record, never the manifest's planner sentence, which the head falls back to for a page without one.
const MANIFEST_DESCRIPTION = 'A planner and log for buying crypto on a fixed monthly schedule.';

describe('the record page’s description', () => {
  for (const { name, description } of [
    {
      name: 'en/record',
      description:
        'On this device, write down each crypto purchase with its date, the amount paid and the units, and see how long you have held it.',
    },
    {
      name: 'pt/record',
      description:
        'Neste dispositivo, registe cada compra de cripto com a data, o montante pago e as unidades, e veja o tempo de detenção de cada uma.',
    },
  ] as const) {
    it(`is ${name}'s meta description and og:description, not the manifest's`, () => {
      const html = renderSitePage(name, assets, data);
      expect(html).toContain(`<meta name="description" content="${description}">`);
      expect(html).toContain(`<meta property="og:description" content="${description}">`);
      expect(html).not.toContain(MANIFEST_DESCRIPTION);
    });
  }
});

// The not-built list as record.tsx links it (#772's fix round): every door and the price page under the page's own
// prefix, the doors in DOOR_SLUGS's order, each with its label, so a link sent back to /en/ fails on /pt/record.
const ENTITIES: Readonly<Record<string, string>> = { amp: '&', quot: '"', '#x27': "'" };
const decode = (html: string) => html.replace(/&(amp|quot|#x27);/g, (_, name: string) => ENTITIES[name] ?? '');

describe('the not-built list, as record.tsx links it', () => {
  for (const { name, prefix, language } of [
    { name: 'en/record', prefix: '/en/', language: 'en' },
    { name: 'pt/record', prefix: '/pt/', language: 'pt-PT' },
  ] as const) {
    it(`links every door and the price page under ${prefix} on ${name}, in DOOR_SLUGS's order, with their labels`, () => {
      const html = renderSitePage(name, assets, data);
      const list = /<section data-doors=""[^>]*>([\s\S]*?)<\/section>/.exec(html)?.[1] ?? '';
      const links = [...list.matchAll(/<a href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map(([, href, label]) => ({
        href,
        label: decode(label ?? ''),
      }));
      const words = RECORD_MESSAGES[language].doors;
      expect(links).toEqual([
        ...DOOR_SLUGS.map((slug) => ({ href: `${prefix}door/${slug}`, label: words.label[slug] })),
        { href: `${prefix}price`, label: words.price.link },
      ]);
    });
  }
});

// The footer's Home link under the page's own prefix (brand's B5 at M3's stage audit; ADR-0045, 2026-12-09): `/` is
// the English record page alone, so on a page under /pt/ Início leads to /pt/record, and an English page keeps `/`.
const home = (html: string) => {
  const nav = /<footer[\s\S]*?<nav[^>]*>([\s\S]*?)<\/nav>/.exec(html)?.[1] ?? '';
  const [, href, label] = /<a href="([^"]+)"[^>]*>([^<]*)<\/a>/.exec(nav) ?? [];
  return { href, label };
};

describe('the footer’s Home link', () => {
  it('leads to /pt/record from every page under /pt/', () => {
    // The UK page's foot leads nowhere (ADR-0029), and a page in the public site's look, which asks for no look, has
    // that site's frame, whose name of the product leads there (frame.test.ts).
    const pages = sitePages(data).filter(
      (name) => name.startsWith('pt/') && renderSitePage(name, assets, data).includes('data-look="planner"'),
    );
    expect(pages).toEqual(expect.arrayContaining(['pt/record', 'pt/keep']));
    expect(pages.length).toBeGreaterThan(2);
    for (const name of pages) {
      expect(home(renderSitePage(name, assets, data)), name).toEqual({ href: '/pt/record', label: 'Início' });
    }
  });

  it('leads to / from the English pages', () => {
    for (const name of ['index', 'en/learn', 'en/record', 'en/keep', `en/door/${DOOR_SLUGS[0]}`] as const) {
      expect(home(renderSitePage(name, assets, data)), name).toEqual({ href: '/', label: 'Home' });
    }
  });
});
