import { sampleRows } from '@proofofcalm/app/lib/sample';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { languageAt } from '../render';
import { loadSiteData } from '../site-data';
import { LandingPage } from './landing';

// The landing page before the app opens (docs/UX.md §3): its first screen, whose strip and sentences are written on the
// day of the build, and the headings of the parts under it.

/** The day the e2e builds pin, before the sample's newest purchase, and the day after the app opens. */
const EARLY = '2026-10-20' as CalendarDate;
const LATER = '2027-04-02' as CalendarDate;
const LANGUAGES = ['en', 'pt-PT'] as const;

const site = await loadSiteData(EARLY);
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
/** The two copies of the sentences over the strip: the one that is read, and the one that keeps the room. */
const copies = (html: string) =>
  [...html.matchAll(/<p\b([^>]*)>((?:(?!<\/p>).)*<b\b.*?)<\/p>/gs)].map(([, attributes = '', inner = '']) => {
    const [explained = '', rest = ''] = inner.split(/<b\b[^>]*>/);
    const [age = '', bought = ''] = rest.split('</b>');
    return { hidden: attributes.includes('aria-hidden="true"'), says: [explained, age, bought].map(words) };
  });
/** What each stripe says to a screen reader, oldest first. */
const aloud = (html: string) => each(/<ol\b.*?<\/ol>/s.exec(html)?.[0] ?? '', 'button');
const longest = (texts: readonly string[]) => Math.max(...texts.map(({ length }) => length));

describe('the landing page before the app opens', () => {
  it('opens with its title, one sentence, the way to a sample and the day the app opens', () => {
    const [en, pt] = LANGUAGES.map((language) => page(language));
    expect(each(en ?? '', 'h1')).toEqual(['Your crypto, purchase by purchase.']);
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

  it('says what a stripe is, and of one of them its age, its day and what was paid', () => {
    expect(copies(page('en'))[0]).toEqual({
      hidden: false,
      says: [
        'Each stripe is one purchase, a shade deeper for every year held.',
        'This one is 6 years, 7 months old.',
        'Bitcoin, bought 13 March 2020 for €1,000.00.',
      ],
    });
    expect(copies(page('pt-PT'))[0]).toEqual({
      hidden: false,
      says: [
        'Cada risca é uma compra e escurece um tom a cada ano que passa.',
        'Esta tem 6 anos e 7 meses.',
        'Bitcoin, 13 de março de 2020, por 1000,00 €.',
      ],
    });
  });

  it('never leaves what was paid alone on a line, in either copy', () => {
    for (const [language, paid] of [
      ['en', ['for €1,000.00.', 'for €1,500.00.']],
      ['pt-PT', ['por 1000,00 €.', 'por 100,00 €.']],
    ] as const) {
      const kept = [...page(language).matchAll(/<span class="inline-block">([^<]*)<\/span>/g)].map(([, inner = '']) =>
        words(inner),
      );
      expect(kept).toEqual(expect.arrayContaining([...paid]));
    }
  });

  it('counts the age to the day of the build', () => {
    expect(copies(page('en', LATER))[0]?.says[1]).toBe('This one is 7 years old.');
    expect(copies(page('pt-PT', LATER))[0]?.says[1]).toBe('Esta tem 7 anos.');
  });

  it('raises that stripe', () => {
    for (const language of LANGUAGES)
      expect(page(language)).toMatch(/<g data-slot="strip-raised" data-up=""[^>]*><rect [^>]*width="[\d.]+%?"/);
  });

  it('keeps the room of the longest sentences in a copy that is not read out', () => {
    for (const [language, held, bought] of [
      ['en', /held for (.*?)\. Bought/, 'Bitcoin, bought 8 December 2017 for €1,500.00.'],
      ['pt-PT', /contigo há (.*?)\. Compra/, 'Bitcoin, 15 de fevereiro de 2021, por 100,00 €.'],
    ] as const) {
      const html = page(language);
      const [told, room, ...more] = copies(html);
      expect(more).toEqual([]);
      expect(room?.hidden).toBe(true);
      expect(room?.says[0]).toBe(told?.says[0]);
      expect(room?.says[2]).toBe(bought);
      const ages = aloud(html).map((text) => held.exec(text)?.[1] ?? '');
      expect(ages).not.toContain('');
      const age = ages.find((text) => room?.says[1]?.includes(` ${text}`) && text.length === longest(ages));
      expect(age, `${language}: the copy has one of the longest ages`).toBeDefined();
    }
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
    expect(after(page('en'))).toBe('A sample. Yours starts with one.');
    expect(after(page('pt-PT'))).toBe('Um exemplo. O teu começa com uma compra.');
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
    ]);
    expect(headings(page('pt-PT'))).toEqual([
      [true, 'h-hard', 'Vê como fica num dia difícil'],
      [true, 'h-date', 'Experimenta com uma data'],
      [true, 'h-plain', 'O que vai fazer e o que não vai'],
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
