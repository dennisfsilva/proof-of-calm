import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { PAGES, type PageLanguage, type PageName } from '../../../lib/site/pages';
import { loadSiteData } from '../site-data';
import { Ending } from './end';

// The end of the landing page (docs/UX.md §3): what stays on the device and what leaves it, who makes the app, the day
// it opens and what already works.

const LANGUAGES = ['en', 'pt-PT'] as const;
const data = await loadSiteData('2026-10-20' as CalendarDate);

const WAS = new Map(PAGES.map((page) => [page.name, page.built]));
const build = (name: PageName, built: readonly PageLanguage[]) => {
  for (const page of PAGES) if (page.name === name) (page as { built: readonly PageLanguage[] }).built = built;
};
afterEach(() => {
  for (const [name, built] of WAS) build(name, built);
});

const ending = (language: PageLanguage) => renderToStaticMarkup(createElement(Ending, { language, data }));
const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/[\s\u00a0]+/g, ' ')
    .trim();
/** What every heading, paragraph and button says, in order, and where its link leads. */
const said = (html: string) =>
  [...html.matchAll(/<(h2|h3|p)\b[^>]*>(.*?)<\/\1>|<a\b[^>]*>(.*?)<\/a>/gs)].map(([all, , inner = '', button = '']) => {
    const href = /href="([^"]*)"/.exec(all)?.[1];
    return [words(inner + button), ...(href ? [href] : [])];
  });
const private_ = (html: string) => said(/<section aria-labelledby="h-private".*?<\/section>/s.exec(html)?.[0] ?? '');
const maker = (html: string) => said(/<section aria-labelledby="h-maker".*?<\/section>/s.exec(html)?.[0] ?? '');
/** What stands after both parts. */
const last = (html: string) => said(html.slice(html.lastIndexOf('</section>')));

const COUNTED = {
  en: 'And we count how often some pages of the site are opened, without cookies and without knowing who you are.',
  'pt-PT': 'E contamos quantas vezes são abertas algumas páginas do site, sem cookies e sem saber quem és.',
} as const;

describe('the end of the landing page', () => {
  it('says what stays, with what the app will ask for straight after it, then what leaves and what that asks of you', () => {
    expect(private_(ending('en'))).toEqual([
      ['It stays with you'],
      ['Your record will stay in your browser. It will not be sent to us.'],
      ['The app will ask our server for the prices of your coins, and never say how much you have or when you bought.'],
      ['What leaves this device'],
      [
        'Nothing you type on this page is sent to us. As with any website, the company that hosts it sees your IP address.',
      ],
      [COUNTED.en],
      ['The privacy notice has the full list.', '/privacy'],
      ['What that will ask of you'],
      ['A backup now and then. We will have no copy, so we could never give yours back.'],
    ]);
    expect(private_(ending('pt-PT'))).toEqual([
      ['Fica contigo'],
      ['O teu registo vai ficar no teu navegador. Não nos vai ser enviado.'],
      [
        'A aplicação vai pedir ao nosso servidor os preços das tuas moedas, e nunca lhe dirá quanto tens nem quando compraste.',
      ],
      ['O que sai deste dispositivo'],
      [
        'Nada do que escreves nesta página nos é enviado. Como em qualquer site, a empresa que o aloja vê o teu endereço IP.',
      ],
      [COUNTED['pt-PT']],
      ['O aviso de privacidade tem a lista completa.', '/pt/privacidade'],
      ['O que isso te vai pedir'],
      ['Uma cópia de segurança de vez em quando. Não vamos ter nenhuma, por isso nunca te poderíamos devolver a tua.'],
    ]);
  });

  it('sets the first sentence of a part large and alone, and straight under it the second in running text', () => {
    for (const language of LANGUAGES) {
      const html = ending(language);
      const [stays, makes] = ['h-private', 'h-maker'].map((id) => {
        const part = new RegExp(`<section aria-labelledby="${id}".*?</section>`, 's').exec(html)?.[0] ?? '';
        expect(part.match(/<p class="[^"]*\bfont-serif\b/g), `one large sentence under ${id}`).toHaveLength(1);
        return /<\/h2><div[^>]*><div[^>]*><p class="([^"]*\bfont-serif\b[^"]*)">(?:(?!<\/p>).)*<\/p><p class="([^"]*)">[^<]*<\/p>/
          .exec(part)
          ?.slice(1);
      });
      expect(stays, 'the two sentences, with nothing between them').toHaveLength(2);
      expect(stays).toEqual(makes);
    }
  });

  // Counsel's condition for leaving the sentence on the question to About and Privacy (docs/LEGAL.md §4).
  it('names no question that is counted, whatever is built, and links the full list straight after "some pages"', () => {
    for (const language of LANGUAGES)
      for (const guide of [[], LANGUAGES] as const)
        for (const answers of [[], ['pt-PT']] as const) {
          build('guide', guide);
          build('answer-yes', answers);
          const lines = private_(ending(language));
          expect(lines).toContainEqual([COUNTED[language]]);
          const after = lines.findIndex(([line]) => line === COUNTED[language]) + 1;
          expect(lines[after]?.[1]).toBe(language === 'en' ? '/privacy' : '/pt/privacidade');
          expect(words(ending(language))).not.toMatch(/ETF/);
        }
  });

  it('breaks the promise between its two sentences, and the last line between its halves', () => {
    for (const [language, promise, line] of [
      [
        'en',
        ['Your record will stay in your browser. ', 'It will not be sent to us.'],
        ['Your record starts ', 'with one purchase.'],
      ],
      [
        'pt-PT',
        ['O teu registo vai ficar no teu navegador. ', 'Não nos vai ser enviado.'],
        ['O teu registo começa ', 'com uma compra.'],
      ],
    ] as const)
      for (const halves of [promise, line]) expect(ending(language)).toContain(`>${halves.join('<br/>')}<`);
  });

  it('says who makes it, and leads to About', () => {
    expect(maker(ending('en'))).toEqual([
      ['Who makes it'],
      ['Proof of Calm is made by one person.'],
      ['No investors, no advertisers and no token, so nobody needs you to open it more often.'],
      ['Who that is', '/en/about'],
    ]);
    expect(maker(ending('pt-PT'))).toEqual([
      ['Quem o faz'],
      ['O Proof of Calm é feito por uma só pessoa.'],
      ['Sem investidores, sem anunciantes e sem token, por isso ninguém precisa que o abras mais vezes.'],
      ['Quem é essa pessoa', '/pt/sobre'],
    ]);
  });

  it('ends with the day the app opens, a button to keep it, and What to keep alone while the guide waits', () => {
    build('guide', []);
    expect(last(ending('en'))).toEqual([
      ['Your record starts with one purchase.'],
      ['The app opens on 1 April 2027.'],
      ['Add 1 April to a calendar', '/1-april-2027.ics'],
      [expect.stringMatching(/^A small file\./)],
      ['What already works'],
      ['What to keep', '/en/what-to-keep'],
      ['The files and dates from each exchange, before you need them, as a list you can tick.'],
    ]);
    expect(last(ending('pt-PT'))).toEqual([
      ['O teu registo começa com uma compra.'],
      ['A aplicação abre a 1 de abril de 2027.'],
      ['Pôr o 1 de abril no calendário', '/1-de-abril-de-2027.ics'],
      [expect.stringMatching(/^Um ficheiro pequeno\./)],
      ['O que já funciona'],
      ['O que guardar', '/pt/o-que-guardar-para-o-irs'],
      ['Os ficheiros e as datas de cada corretora, antes que façam falta, numa lista para ires marcando.'],
    ]);
    for (const language of LANGUAGES) expect(ending(language).match(/<li\b/g)).toHaveLength(1);
  });

  it('lists the guide to tax too, in each language it is built in', () => {
    for (const language of LANGUAGES) expect(ending(language).match(/<li\b/g)).toHaveLength(2);
    expect(last(ending('en')).slice(-2)).toEqual([
      ['The guide to tax in Portugal', '/en/crypto-tax-portugal'],
      ['How Portugal taxes crypto, with the sources.'],
    ]);
    expect(last(ending('pt-PT')).slice(-2)).toEqual([
      ['O guia do IRS', '/pt/irs-cripto'],
      ['Como a cripto paga IRS em Portugal, com as fontes.'],
    ]);
    build('guide', ['pt-PT']);
    expect(ending('en')).not.toContain('The guide to tax in Portugal');
  });

  it('says the last line as a paragraph on the field, in the ink that is read on it', () => {
    for (const language of LANGUAGES)
      expect(ending(language)).toMatch(/<div class="(?=[^"]*\bbg-field )[^"]*\btext-on-age-0\b[^"]*"><p /);
  });

  it('winks at the day on no part but the first screen', () => {
    for (const language of LANGUAGES) expect(words(ending(language))).not.toMatch(/joke|mentira/);
  });
});
