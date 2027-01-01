import { sampleRows } from '@proofofcalm/app/lib/sample';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { wholeSiteData } from '../../../scripts/whole-site-data';
import { languageAt, renderSitePage } from '../render';
import type { SiteIslands } from '../site-data';
import { LandingPage } from './landing';

// The landing page before the app opens (docs/UX.md §3): its first screen, whose strip and sentences are written on the
// day of the build, and the headings of the parts under it.

/** The day the e2e builds pin, before the sample's newest purchase, and the day after the app opens. */
const EARLY = '2026-10-20' as CalendarDate;
const LATER = '2027-04-02' as CalendarDate;
const LANGUAGES = ['en', 'pt-PT'] as const;

const site = await wholeSiteData(EARLY);
const page = (language: PageLanguage, today = EARLY) =>
  renderToStaticMarkup(createElement(LandingPage, { language, data: { ...site, today } }));

const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replaceAll('\u{a0}', ' ')
    .replace(/\s+/g, ' ')
    .trim();
/** What every element of a kind says, in the page's order. */
const each = (html: string, tag: string) =>
  [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>(.*?)</${tag}>`, 'gs'))].map(([, inner = '']) => words(inner));
/** The three sentences over the strip, of every paragraph of the first screen that speaks of a stripe: there is one. */
const told = (html: string) =>
  [...(html.split('<section')[0] ?? '').matchAll(/<p\b[^>]*>((?:(?!<\/p>).)*<b\b.*?)<\/p>/gs)].map(([, inner = '']) => {
    const [explained = '', rest = ''] = inner.split(/<b\b[^>]*>/);
    const [age = '', bought = ''] = rest.split('</b>');
    return [explained, age, bought].map(words);
  });
/** What each stripe says to a screen reader, oldest first. */
const aloud = (html: string) => each(/<ol\b.*?<\/ol>/s.exec(html)?.[0] ?? '', 'li');

describe('the landing page before the app opens', () => {
  it('opens with its title, one sentence, the way to a sample and the day the app opens', () => {
    const [en, pt] = LANGUAGES.map((language) => page(language));
    expect(each(en ?? '', 'h1')).toEqual(['Your crypto, purchase by purchase.']);
    // Where its second line does not hold them all, the last words go to a third one together.
    const last = (html = '') => /<h1\b.*?<br\/>(.*?)<\/h1>/s.exec(html)?.[1];
    expect(last(en)).toBe('purchase <span class="inline-block">by purchase.</span>');
    expect(last(pt)).toBe('compra <span class="inline-block">a compra.</span>');
    expect(each(pt ?? '', 'h1')).toEqual(['A tua cripto, compra a compra.']);
    expect(each(en ?? '', 'p').slice(0, 3)).toEqual([
      'A private record of the crypto you buy: what you paid, what it is worth, and how long you have held it.',
      'See a sample',
      'The app opens on 1 April 2027. No joke.',
    ]);
    expect(each(pt ?? '', 'p').slice(0, 3)).toEqual([
      'Um registo privado da cripto que compras: quanto pagaste, quanto vale e há quanto tempo a tens.',
      'Ver um exemplo',
      'A aplicação abre a 1 de abril de 2027. E não é mentira.',
    ]);
  });

  it('says once what a stripe is, and of one of them its age, its day and what was paid', () => {
    expect(told(page('en'))).toEqual([
      [
        'Each stripe is one purchase, a shade deeper for every year held.',
        'This one is 6 years, 7 months old.',
        'Bitcoin, bought 13 March 2020 for €1,000.00.',
      ],
    ]);
    expect(told(page('pt-PT'))).toEqual([
      [
        'Cada risca é uma compra e escurece um tom a cada ano que passa.',
        'Esta tem 6 anos e 7 meses.',
        'Bitcoin, 13 de março de 2020, por 1000,00 €.',
      ],
    ]);
  });

  it('never leaves what was paid alone on a line', () => {
    for (const [language, paid] of [
      ['en', 'for €1,000.00.'],
      ['pt-PT', 'por 1000,00 €.'],
    ] as const) {
      const kept = [...page(language).matchAll(/<span class="inline-block">([^<]*)<\/span>/g)].map(([, inner = '']) =>
        words(inner),
      );
      expect(kept).toContain(paid);
    }
  });

  it('counts the age to the day of the build', () => {
    expect(told(page('en', LATER))[0]?.[1]).toBe('This one is 7 years old.');
    expect(told(page('pt-PT', LATER))[0]?.[1]).toBe('Esta tem 7 anos.');
  });

  // The script counts what is marked (islands/landing-today.ts). The samples of the hard day stay on their own day.
  it('marks the seven ages that the script counts to the reader’s day, and holds the words for them once', () => {
    for (const language of LANGUAGES) {
      const html = page(language);
      expect([...html.matchAll(/ data-since="([^"]*)"/g)].map(([, date]) => date)).toEqual([
        '2020-03-13',
        '2015-11-23',
        '2017-12-08',
        '2019-12-15',
        '2021-12-15',
        '2023-12-15',
        '2025-12-15',
      ]);
      expect(html.match(/<template data-age-words="">/g)).toHaveLength(1);
    }
    expect(page('en')).toContain('This one is <span data-since="2020-03-13">6 years, 7 months</span> old.');
    expect(page('pt-PT')).toContain('Esta tem <span data-since="2020-03-13">6 anos e 7 meses</span>.');
  });

  it('says on paper which day it counts to, in the row of its address, and nowhere else', () => {
    for (const [language, today, day] of [
      ['en', LATER, '2 April 2027'],
      ['pt-PT', LATER, '2 de abril de 2027'],
      ['pt-PT', EARLY, '20 de outubro de 2026'],
    ] as const) {
      const [header = '', rest = ''] = page(language, today).split('</header>');
      expect(words(header)).toMatch(new RegExp(`proofofcalm\\.com/(en|pt) · ${day}$`));
      expect(rest).not.toContain('data-page-day');
    }
  });

  it('boots the landing island once the build gives it, and no script without it', () => {
    const entry = '/assets/islands/landing-ABCDEFGH.js';
    const entries = { 'holding-date': '', record: '', landing: entry };
    for (const name of ['en', 'pt'] as const) {
      const document = (islands?: SiteIslands) =>
        renderSitePage(name, { planner: [], site: [] }, { ...site, ...(islands && { islands }) }).match(
          /<script.*?<\/script>/gs,
        );
      expect(document(), name).toBeNull();
      expect(document({ boot: 'BOOT', entries }), name).toEqual([`<script data-entry="${entry}">BOOT</script>`]);
    }
  });

  it('raises that stripe', () => {
    for (const language of LANGUAGES)
      expect(page(language)).toMatch(/<g data-slot="strip-raised" data-up=""[^>]*><rect [^>]*width="[\d.]+%?"/);
  });

  it('names the strip and every stripe in it, the newest too once its day has come', () => {
    expect(page('en')).toContain('aria-label="The sample’s purchases, oldest first"');
    expect(page('pt-PT')).toContain('aria-label="As compras do exemplo, da mais antiga à mais recente"');
    expect(aloud(page('en'))).toContain('Bitcoin, held for 6 years, 7 months. Bought 13 March 2020 for €1,000.00.');
    expect(aloud(page('pt-PT'))).toContain(
      'Bitcoin, contigo há 6 anos e 7 meses. Compra de 13 de março de 2020, por 1000,00 €.',
    );
    expect(aloud(page('en', LATER)).length).toBe(aloud(page('en')).length + 1);
  });

  // The strip has no words of its own for a purchase of the day the page is built on, so no row may come later than this.
  it('is of a sample whose last purchase is behind us', () => {
    const last = sampleRows('elevenYears').findLast(({ kind }) => kind === 'buy');
    expect(last?.date).toBe('2026-11-15');
  });

  it('says under the strip that it is a sample, after the motto', () => {
    const motto = 'Proof of work. Proof of stake. Proof of calm.';
    const after = (html: string) => {
      const said = each(html, 'p');
      return said[said.indexOf(motto) + 1];
    };
    expect(after(page('en'))).toBe(
      'A sample. Your record starts with one purchase. Touch a stripe to see which purchase it is.',
    );
    expect(after(page('pt-PT'))).toBe(
      'Um exemplo. O teu registo começa com uma compra. Toca numa risca para veres que compra é.',
    );
  });

  it('has a heading for each part under it, and the button leads to the first', () => {
    const headings = (html: string) =>
      [...html.matchAll(/<section aria-labelledby="([^"]*)"[^>]*><h2 id="([^"]*)"[^>]*>(.*?)<\/h2>/gs)].map(
        ([, by, id, title = '']) => [by === id, id, words(title)],
      );
    expect(headings(page('en'))).toEqual([
      [true, 'h-hard', 'See it on a hard day'],
      [true, 'h-date', 'Try it with one date'],
      [true, 'h-plain', 'What it will do and what it won’t'],
      [true, 'h-private', 'It stays with you'],
      [true, 'h-maker', 'Who makes it'],
    ]);
    expect(headings(page('pt-PT'))).toEqual([
      [true, 'h-hard', 'Vê como fica num dia difícil'],
      [true, 'h-date', 'Experimenta com uma data'],
      [true, 'h-plain', 'O que vai fazer e o que não vai'],
      [true, 'h-private', 'Fica contigo'],
      [true, 'h-maker', 'Quem o faz'],
    ]);
    for (const language of LANGUAGES)
      expect([...page(language).matchAll(/href="#([^"]*)"/g)].map(([, id]) => id)).toEqual(['h-hard']);
  });

  it('has the motto over its foot, without the two tools, and nothing the policy drops', () => {
    for (const language of LANGUAGES) {
      const html = page(language);
      expect(html.slice(html.indexOf('<footer'))).toContain('Proof of calm.');
      expect(html).not.toMatch(/aria-label="(For the tax return|Para o IRS)"/);
      expect(html).not.toMatch(/\sstyle=|<script/);
    }
  });

  it('is written in the language of its address, which has nothing after it', () => {
    expect(['en', 'pt', 'en/pricing', 'pt/preco', 'privacy'].map(languageAt)).toEqual([
      'en',
      'pt-PT',
      'en',
      'pt-PT',
      'en',
    ]);
  });
});
