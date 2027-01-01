import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PAGES, type PageLanguage, type PageName, type PageRow, pagePath } from '../../lib/site/pages';
import { SiteFrame } from './frame';

// The header and the foot of the public site (docs/UX.md §3): what they link, and what they leave out.

/** Whether the landing page is the front page of its language (lib/site/pages.ts): off today, and turned on by a case. */
const front = vi.hoisted(() => ({ isLanding: false }));
vi.mock('../../lib/site/pages', async (original) => {
  const pages = await original<typeof import('../../lib/site/pages')>();
  return { ...pages, frontPage: (language: string) => pages.frontPage(language, front.isLanding) };
});

const WAS = new Map(PAGES.map((page) => [page.name, page.built]));
const build = (built: (page: PageRow) => readonly PageLanguage[]) => {
  for (const page of PAGES) (page as { built: readonly PageLanguage[] }).built = built(page);
};
afterEach(() => {
  front.isLanding = false;
  build((page) => WAS.get(page.name) ?? []);
});
/** The table as it stands, the guide aside: these cases hold before the guide is built and after. */
const buildAllButTheGuide = () => build((page) => (page.name === 'guide' ? [] : (WAS.get(page.name) ?? [])));
/** Every page in each language it has an address in, as the site is once it is whole. */
const buildAll = () => build((page) => Object.keys(page.path) as PageLanguage[]);

type Link = { href: string; label: string; attributes: string };
const frame = (page: PageName | null, language: PageLanguage, motto = false) =>
  renderToStaticMarkup(createElement(SiteFrame, { page, language, motto, children: 'between' }));
const linksOf = (html: string): Link[] =>
  [...html.matchAll(/<a\b([^>]*)>(.*?)<\/a>/g)].map(([, attributes = '', inner = '']) => ({
    attributes,
    href: /\bhref="([^"]*)"/.exec(attributes)?.[1] ?? '',
    label: inner.replace(/<svg.*<\/svg>/, ''),
  }));
/** The page's navs in order: the name of each and its links. */
const navs = (html: string): [name: string, links: Link[]][] =>
  [...html.matchAll(/<nav aria-label="([^"]*)"[^>]*>(.*?)<\/nav>/g)].map(([, name = '', inner = '']) => [
    name,
    linksOf(inner),
  ]);
const labels = (html: string) => navs(html).map(([name, links]) => [name, links.map(({ label }) => label)]);
const otherOf = (page: PageName | null, language: PageLanguage) =>
  navs(frame(page, language)).map(([, links]) => links.at(-1));

describe('the frame of the public site', () => {
  it('leaves out a link whose page is not built, and a nav with no link', () => {
    buildAllButTheGuide();
    expect(labels(frame(null, 'en'))).toEqual([
      ['This site', ['Pricing', 'Help', 'Português']],
      ['For the tax return', ['What to keep']],
      ['More pages', ['Pricing', 'Help', 'About', 'Risk', 'Contact', 'Privacy', 'Português']],
    ]);
    expect(labels(frame(null, 'pt-PT'))).toEqual([
      ['Este site', ['Preço', 'Ajuda', 'English']],
      ['Para o IRS', ['O que guardar']],
      ['Mais páginas', ['Preço', 'Ajuda', 'Sobre', 'Risco', 'Contacto', 'Privacidade', 'English']],
    ]);
    buildAll();
    expect(labels(frame(null, 'en'))).toEqual([
      ['This site', ['Pricing', 'Help', 'Português']],
      ['For the tax return', ['What to keep', 'The guide to tax in Portugal']],
      ['More pages', ['Pricing', 'Help', 'About', 'Risk', 'Contact', 'Privacy', 'Português']],
    ]);
    expect(labels(frame(null, 'pt-PT'))).toEqual([
      ['Este site', ['Preço', 'Ajuda', 'English']],
      ['Para o IRS', ['O que guardar', 'O guia do IRS']],
      ['Mais páginas', ['Preço', 'Ajuda', 'Sobre', 'Risco', 'Contacto', 'Privacidade', 'English']],
    ]);
  });

  it('links each page at its address in the language of the page', () => {
    const risk = (language: PageLanguage) => linksOf(frame(null, language)).find(({ href }) => /ris[kc]/.test(href));
    expect(risk('en')).toMatchObject({ href: '/risk', label: 'Risk' });
    expect(risk('pt-PT')).toMatchObject({ href: '/pt/risco', label: 'Risco' });
    for (const language of ['en', 'pt-PT'] as const) expect(risk(language)?.attributes).not.toMatch(/hreflang/i);
  });

  it('links the same page in the other language, and the front page where that page is not built', () => {
    const link = (href: string, language: string) =>
      expect.objectContaining({ href, attributes: expect.stringMatching(new RegExp(` lang="${language}"`)) });
    // The nav of the header and the last one of the foot end with it.
    const ends = (page: PageName | null, language: PageLanguage) => {
      const others = otherOf(page, language);
      return [others[0], others.at(-1)];
    };
    expect(ends('privacy', 'en')).toEqual([link('/pt/privacidade', 'pt-PT'), link('/pt/privacidade', 'pt-PT')]);
    expect(ends('privacy', 'pt-PT')).toEqual([link('/privacy', 'en'), link('/privacy', 'en')]);
    expect(ends('risk', 'en')).toEqual([link('/pt/risco', 'pt-PT'), link('/pt/risco', 'pt-PT')]);
    expect(ends('keep', 'en')[0]).toEqual(link('/pt/o-que-guardar-para-o-irs', 'pt-PT'));
    expect(ends('pricing', 'en')).toEqual([link('/pt/preco', 'pt-PT'), link('/pt/preco', 'pt-PT')]);
    // A page that is not built has no page in the other language to lead to.
    build((page) => (page.name === 'pricing' ? [] : page.built));
    expect(otherOf('pricing', 'en')[0]).toEqual(link('/pt/record', 'pt-PT'));
    expect(otherOf(null, 'en')[0]).toEqual(link('/pt/record', 'pt-PT'));
    expect(otherOf(null, 'pt-PT')[0]).toEqual(link('/', 'en'));
    for (const each of [...ends(null, 'en'), ...ends('risk', 'en')])
      expect(each?.attributes).toMatch(/hreflang="pt-PT"/i);
  });

  it('names no other language on a page that has no address in it, and no nav is left empty', () => {
    buildAllButTheGuide();
    for (const answer of ['answer-yes', 'answer-no'] as const) {
      const html = frame(answer, 'pt-PT');
      expect(html, answer).not.toMatch(/hreflang|English/i);
      expect(labels(html), answer).toEqual([
        ['Este site', ['Preço', 'Ajuda']],
        ['Para o IRS', ['O que guardar']],
        ['Mais páginas', ['Preço', 'Ajuda', 'Sobre', 'Risco', 'Contacto', 'Privacidade']],
      ]);
    }
    buildAll();
    expect(labels(frame('answer-yes', 'pt-PT'))[0]).toEqual(['Este site', ['Preço', 'Ajuda']]);
  });

  it('hides the header’s row where a phone shows none of its links, and Pricing alone keeps it', () => {
    const row = (page: PageName, language: PageLanguage) =>
      /<nav [^>]*class="([^"]*)"/.exec(frame(page, language))?.[1]?.split(' ');
    buildAllButTheGuide();
    build((page) => (page.name === 'pricing' ? [] : page.built));
    expect(row('answer-yes', 'pt-PT')).toContain('max-[56.25rem]:hidden');
    expect(row('help', 'pt-PT')).not.toContain('max-[56.25rem]:hidden');
    build((page) => (page.name === 'pricing' ? ['en', 'pt-PT'] : page.built));
    expect(row('answer-yes', 'pt-PT')).not.toContain('max-[56.25rem]:hidden');
  });

  it('marks the page being read', () => {
    buildAll();
    const marked = (page: PageName | null, language: PageLanguage) =>
      linksOf(frame(page, language)).flatMap(({ attributes, label }) =>
        attributes.includes('aria-current="page"') ? [label] : [],
      );
    expect(marked('pricing', 'en')).toEqual(['Pricing', 'Pricing']);
    expect(marked('guide', 'pt-PT')).toEqual(['O guia do IRS']);
    expect(marked('contact', 'pt-PT')).toEqual(['Contacto']);
    // The name leads to the record page, so the landing page marks it only from the day it is the front page itself.
    expect(marked('landing', 'en')).toEqual([]);
    front.isLanding = true;
    expect(marked('landing', 'en')).toEqual(['Proof of Calm']);
    expect(marked(null, 'en')).toEqual([]);
  });

  it('sets the page being read apart in the header alone; in the foot it looks like any other link', () => {
    buildAll();
    const looks = navs(frame('pricing', 'en')).map(([, links]) =>
      links.map(({ attributes }) => /class="([^"]*)"/.exec(attributes)?.[1]),
    );
    expect(looks[0]?.[0]).toContain('aria-[current=page]:font-strong');
    const foot = looks.at(-1)?.slice(0, -1) ?? [];
    expect(foot).toHaveLength(6);
    expect(new Set(foot).size).toBe(1);
    expect(foot[0]).not.toContain('aria-[current');
  });

  it('stands no mark between two links', () => {
    buildAll();
    for (const language of ['en', 'pt-PT'] as const) {
      const rows = [...frame(null, language).matchAll(/<nav[^>]*>(.*?)<\/nav>/g)].map(([, inner = '']) => inner);
      expect(rows).toHaveLength(3);
      for (const row of rows) expect(row.replace(/<a\b.*?<\/a>/g, '')).toBe('');
    }
  });

  it('gives every link of the header and the foot room at its sides, so a short word is a target as well', () => {
    buildAll();
    for (const language of ['en', 'pt-PT'] as const) {
      const [header, ...foot] = navs(frame(null, language)).map(([, links]) =>
        links.map(({ attributes }) => /\bclass="([^"]*)"/.exec(attributes)?.[1]?.split(' ')),
      );
      for (const classes of [...(header ?? []), ...foot.flat()])
        expect(classes).toEqual(expect.arrayContaining(['-mx-2', 'px-2']));
      // The header's gap is 12 px on the narrowest screens: two neighbours at 8 px each would lie over each other.
      for (const classes of header ?? [])
        expect(classes).toEqual(expect.arrayContaining(['max-[372px]:-mx-1.5', 'max-[372px]:px-1.5']));
    }
  });

  it('leads the name to the front page of its language', () => {
    const name = (language: PageLanguage) => linksOf(frame('contact', language))[0];
    expect(name('en')).toMatchObject({ href: '/', label: 'Proof of Calm' });
    expect(name('pt-PT')).toMatchObject({ href: '/pt/record', label: 'Proof of Calm' });
    buildAll();
    expect(name('en')?.href).toBe('/');
    front.isLanding = true;
    expect(name('en')?.href).toBe(pagePath('landing', 'en'));
    expect(name('pt-PT')?.href).toBe(pagePath('landing', 'pt-PT'));
  });

  it('leaves the two tools out of the foot where the page has them just above it', () => {
    buildAll();
    const landing = renderToStaticMarkup(
      createElement(SiteFrame, { page: 'landing', language: 'en', tools: false, children: 'between' }),
    );
    expect(labels(landing)).toEqual([
      ['This site', ['Pricing', 'Help', 'Português']],
      ['More pages', ['Pricing', 'Help', 'About', 'Risk', 'Contact', 'Privacy', 'Português']],
    ]);
  });

  it('ends with what the product is not, and the motto only where it is asked for', () => {
    const foot = (html: string) => html.slice(html.indexOf('<footer'));
    expect(foot(frame(null, 'en'))).toContain(
      'Not an exchange, a wallet or an adviser. Crypto can lose almost all its value.',
    );
    expect(foot(frame(null, 'pt-PT'))).toContain('Não é uma corretora, uma carteira nem um consultor.');
    expect(frame('landing', 'pt-PT')).not.toContain('Proof of work');
    const [, motto = ''] = /<p lang="en"[^>]*>(.*?)<\/p>/.exec(frame('landing', 'pt-PT', true)) ?? [];
    expect(motto.replace(/<[^>]*>/g, '')).toBe('Proof of work. Proof of stake. Proof of calm.');
  });

  it('gives the header of a page that asks for it the address of the page, from the table, for paper alone', () => {
    const line = (page: PageName | null, language: PageLanguage, source = false) => {
      const html = renderToStaticMarkup(createElement(SiteFrame, { page, language, source, children: 'between' }));
      const [header = '', rest = ''] = html.split('</header>');
      const printed = /<div class="hidden [^"]*\bprint:block\b[^"]*">(.*?)<\/div>/;
      expect(rest).not.toMatch(printed);
      return printed.exec(header)?.[1];
    };
    expect(line('landing', 'en', true)).toBe('proofofcalm.com/en');
    expect(line('landing', 'pt-PT', true)).toBe('proofofcalm.com/pt');
    expect(line('guide', 'en', true)).toBe('proofofcalm.com/en/crypto-tax-portugal');
    expect(line('guide', 'pt-PT', true)).toBe('proofofcalm.com/pt/irs-cripto');
    expect(line('help', 'en', true)).toBe('proofofcalm.com/en/help');
    expect(line('help', 'pt-PT', true)).toBe('proofofcalm.com/pt/ajuda');
    expect(line('about', 'en', true)).toBe('proofofcalm.com/en/about');
    expect(line('about', 'pt-PT', true)).toBe('proofofcalm.com/pt/sobre');
    expect(line('pricing', 'en', true)).toBe('proofofcalm.com/en/pricing');
    expect(line('pricing', 'pt-PT', true)).toBe('proofofcalm.com/pt/preco');
    // The owner approved the sheets of What to keep and of the legal pages without it.
    for (const page of ['keep', 'privacy', null] as const) expect(line(page, 'en')).toBeUndefined();
  });

  it('says after the address which day the page counts to, where the page gives one, marked for its script', () => {
    const line = (language: PageLanguage) => {
      const day = '2027-01-01' as CalendarDate;
      const props = { page: 'landing', language, source: true, day, children: 'between' } as const;
      const [header = ''] = renderToStaticMarkup(createElement(SiteFrame, props)).split('</header>');
      return /<div class="hidden [^"]*\bprint:block\b[^"]*">(.*?)<\/div>/.exec(header)?.[1]?.replaceAll('\u{a0}', ' ');
    };
    const marked = (day: string) => `<span data-page-day="" class="whitespace-nowrap">${day}</span>`;
    expect(line('en')).toBe(`proofofcalm.com/en · ${marked('1 January 2027')}`);
    expect(line('pt-PT')).toBe(`proofofcalm.com/pt · ${marked('1 de janeiro de 2027')}`);
  });
});
