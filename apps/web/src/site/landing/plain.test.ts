import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { SiteLanguageContext } from '../../../lib/site-messages';
import { PricingPage } from '../pricing';
import { loadSiteData } from '../site-data';
import { WhatItDoes } from './plain';

// What the app will keep, read, leave out and cost, and six purchases of the sample beside it (docs/UX.md §3).

/** The day the e2e builds pin, and the day after the app opens. */
const EARLY = '2026-10-20' as CalendarDate;
const LATER = '2027-04-02' as CalendarDate;

const site = await loadSiteData(EARLY);
const part = (language: PageLanguage, today = EARLY) =>
  renderToStaticMarkup(createElement(WhatItDoes, { language, data: { ...site, today } }));

const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/[\s\u00a0]+/g, ' ')
    .trim();
/** Each of the four headings with the paragraph under it. */
const four = (html: string) =>
  [...html.matchAll(/<h3\b[^>]*>(.*?)<\/h3><p\b[^>]*>(.*?)<\/p>/gs)].map(([, title = '', text = '']) => [
    words(title),
    words(text),
  ]);
const list = (html: string) => /<ul\b.*<\/ul>/s.exec(html)?.[0] ?? '';
const rows = (html: string) => [...list(html).matchAll(/<li\b.*?<\/li>/gs)].map(([row]) => words(row));

describe('what the app will do and what it won’t', () => {
  it('says in four paragraphs what it will keep, read, leave out and cost', () => {
    expect(four(part('en'))).toEqual([
      [
        'It will keep',
        'Every purchase, sale and transfer, with its date, its price and where it is. All of it on your device, and all of it in one file you can take with you.',
      ],
      [
        'It will read',
        'At first, the files you can export from Kraken and Trade Republic. The rest you will type in: what you paid and the day are enough to begin.',
      ],
      [
        'It will leave out',
        'Price alerts. Your phone has enough to say. News, market movers and rewards for opening the app every day: they will find you anyway. And your exchange login, which is none of our business.',
      ],
      [
        'It will cost',
        'Nothing. The record itself will be free. Later there may be one thing to buy, once: Plus, about €39. Pricing',
      ],
    ]);
    expect(four(part('pt-PT'))).toEqual([
      [
        'Vai guardar',
        'Todas as compras, vendas e transferências, com a data, o preço e o sítio onde estão. Tudo no teu dispositivo, e tudo num ficheiro que podes levar contigo.',
      ],
      [
        'Vai ler',
        'De início, os ficheiros que a Kraken e a Trade Republic te deixam exportar. O resto vais escrever tu: para começar, basta o que pagaste e o dia.',
      ],
      [
        'Vai deixar de fora',
        'Alertas de preço. O teu telemóvel já fala que chegue. Notícias, as maiores subidas e descidas do dia e prémios por abrires a aplicação todos os dias: hão de encontrar-te na mesma. E o acesso à tua corretora, que não é da nossa conta.',
      ],
      [
        'Vai custar',
        'Nada. O registo em si vai ser grátis. Mais tarde poderá haver uma só coisa para comprar, uma única vez: o Plus, cerca de 39 €. Ver o preço',
      ],
    ]);
  });

  it('shows the purchases after what it will keep, whose picture they are, and before the other three answers', () => {
    for (const language of ['en', 'pt-PT'] as const) {
      const html = part(language);
      const list = html.indexOf('<ul');
      const answers = [...html.matchAll(/<h3\b/g)].map(({ index }) => index > list);
      expect(answers).toEqual([false, true, true, true]);
    }
  });

  it('names one price, the one on Pricing, where its link leads, and never leaves it alone on a line', () => {
    for (const [language, path, about, whole] of [
      ['en', '/en/pricing', 'about €39', 'about €39.'],
      ['pt-PT', '/pt/preco', 'cerca de 39 €', 'cerca de 39\u{a0}€.'],
    ] as const) {
      const html = part(language);
      const pricing = createElement(SiteLanguageContext, { value: language }, createElement(PricingPage));
      expect(words(renderToStaticMarkup(pricing))).toContain(about);
      expect([...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)).toEqual([path]);
      expect([...html.matchAll(/<span class="whitespace-nowrap">(.*?)<\/span>/g)].map(([, inner]) => inner)).toEqual([
        whole,
      ]);
    }
  });

  it('shows six purchases of the sample, the oldest first, each with its age, its day and what was paid', () => {
    expect(rows(part('en'))).toEqual([
      '10 years, 10 months €50.00 23 Nov 2015',
      '8 years, 10 months €1,500.00 8 Dec 2017',
      '6 years, 10 months €75.00 15 Dec 2019',
      '4 years, 10 months €100.00 15 Dec 2021',
      '2 years, 10 months €100.00 15 Dec 2023',
      '10 months €100.00 15 Dec 2025',
    ]);
    expect(rows(part('pt-PT'))).toEqual([
      '10 anos e 10 meses 50,00 € 23 nov. 2015',
      '8 anos e 10 meses 1500,00 € 8 dez. 2017',
      '6 anos e 10 meses 75,00 € 15 dez. 2019',
      '4 anos e 10 meses 100,00 € 15 dez. 2021',
      '2 anos e 10 meses 100,00 € 15 dez. 2023',
      '10 meses 100,00 € 15 dez. 2025',
    ]);
  });

  it('counts each age to the day of the build, the first band as long as its place', () => {
    expect(rows(part('en', LATER)).map((row) => row.replace(/ €.*/, ''))).toEqual([
      '11 years, 4 months',
      '9 years, 3 months',
      '7 years, 3 months',
      '5 years, 3 months',
      '3 years, 3 months',
      '1 year, 3 months',
    ]);
    for (const today of [EARLY, LATER]) {
      const lengths = [...part('en', today).matchAll(/<rect width="([\d.]+)%"/g)].map(([, width]) => Number(width));
      expect(lengths).toHaveLength(6);
      expect(lengths[0]).toBe(100);
      expect(lengths).toEqual(lengths.toSorted((a, b) => b - a));
    }
  });

  it('says over them how many they are and that they are a sample, which names them, and no sheet of paper cuts one in two', () => {
    for (const [language, count, named, sample] of [
      ['en', 'Six', 'purchases and what each one cost.', 'Sample data, not yours.'],
      ['pt-PT', 'Seis', 'compras e quanto custou cada uma.', 'Dados de exemplo, não são os teus.'],
    ] as const) {
      const html = part(language);
      const over = [...(html.split('<ul')[0] ?? '').matchAll(/<p id="([^"]*)"[^>]*>(.*?)<\/p>/g)];
      expect(over.map(([, , line = '']) => words(line))).toEqual([`${count} ${named}`, sample]);
      expect(html).toContain(`aria-labelledby="${over.map(([, id]) => id).join(' ')}"`);
      // The number is a typed word, and the purchases come from a list of days.
      const numbers = ['en', 'pt-PT'].map((_, at) =>
        [
          ['Five', 'Cinco'],
          ['Six', 'Seis'],
          ['Seven', 'Sete'],
        ].map((of) => of[at]),
      );
      expect(rows(html)).toHaveLength((numbers[language === 'en' ? 0 : 1]?.indexOf(count) ?? 0) + 5);
      expect(html.match(/<li [^>]*class="print:break-inside-avoid"/g)).toHaveLength(6);
    }
  });
});
