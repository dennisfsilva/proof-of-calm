import { HARD_DAYS, SAMPLE_DAY, type SampleName, sampleFigures, sampleRows } from '@proofofcalm/app/lib/sample';
import type { CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PageLanguage } from '../../../lib/site/pages';
import { sampleCloses } from '../../../scripts/sample-closes';
import { loadSiteData, type SiteData } from '../site-data';
import { HardDay } from './hard-day';

// "See it on a hard day" (docs/UX.md §3): three samples, one of them shown, each on the day it is told of. This file alone
// holds their figures. Which one shows, and how it fits: e2e/front.spec.ts.

/** The hard day of a test: null is the one that is shown. */
const hard = vi.hoisted(() => ({ day: null as CalendarDate | null }));
vi.mock('@proofofcalm/app/lib/sample', async (original) => {
  const sample = await original<typeof import('@proofofcalm/app/lib/sample')>();
  return {
    ...sample,
    get HARD_DAY() {
      return hard.day ?? sample.HARD_DAY;
    },
    get SAMPLE_DAY() {
      return hard.day === null
        ? sample.SAMPLE_DAY
        : { ...sample.SAMPLE_DAY, threeYears: hard.day, elevenYears: hard.day };
    },
  };
});
afterEach(() => {
  hard.day = null;
});

const SAMPLES = ['weeks', 'threeYears', 'elevenYears'] as const satisfies readonly SampleName[];
const LANGUAGES = ['en', 'pt-PT'] as const;
const data = await loadSiteData('2026-12-20' as CalendarDate, undefined, undefined, {}, sampleCloses());
const { closes } = data;
if (closes === undefined) throw new Error('no closes');
const part = (language: PageLanguage, site: SiteData = data) =>
  renderToStaticMarkup(createElement(HardDay, { language, data: site }));

const words = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replaceAll('&#x27;', "'")
    .replace(/[\u{a0}\u{202f}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const each = (html: string, tag: string) =>
  [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>(.*?)</${tag}>`, 'gs'))].map(([, inner = '']) => words(inner));
/** The markup of one sample, from its box to the next one's. */
const panelOf = (html: string, name: SampleName) => {
  const [, ...panels] = html.split(/(?=<div data-sample=)/);
  const found = panels.filter((panel) => panel.startsWith(`<div data-sample="${name}"`));
  expect(found).toHaveLength(1);
  return found[0] ?? '';
};
/** What one sample says over the buttons. */
const said = (html: string, name: SampleName) => {
  const paragraph = /<p\b.*?<\/p>/s.exec(html)?.[0] ?? '';
  return words(
    new RegExp(`<span data-sample="${name}">((?:(?!<span data-sample).)*)</span> `, 's').exec(paragraph)?.[1] ?? '',
  );
};
const named = (html: string, role: string) => {
  const name = new RegExp(`role="${role}" aria-label="([^"]*)"`).exec(html)?.[1];
  return name === undefined ? undefined : words(name);
};

describe('the samples on a hard day', () => {
  it.each([
    [
      'en',
      {
        weeks: [
          'Sample data, not yours.',
          'Your crypto is worth',
          '€83.37',
          '€41.63 less (−33.3%) than the €125.00 you have invested over 3 purchases.',
          'The oldest purchase is 23 days old.',
          'A stripe for each purchase: wider for more money, deeper for longer held.',
          "Reference closes: Kraken's own daily closes, from Kraken public data",
        ],
        threeYears: [
          'Sample data, not yours.',
          'Your crypto is worth',
          '€5,508.21',
          '€686.93 less (−11.1%) than the €6,195.14 you have invested over 27 purchases since January 2024.',
          'The oldest purchase is 2 years, 10 months old. 15 of the 27 are at least a year old.',
          'A stripe for each purchase: wider for more money, deeper for longer held.',
          "Reference closes: Kraken's own daily closes, from Kraken public data",
        ],
        elevenYears: [
          'Sample data, not yours.',
          'Your crypto is worth',
          '€180,655.84',
          '€164,132.92 more (+993.4%) than the €16,522.92 you have invested in the 182 purchases you still hold, of 205 made since November 2015.',
          'The oldest purchase is 10 years, 11 months old. 170 of the 182 are at least a year old.',
          'A stripe for each purchase: wider for more money, deeper for longer held.',
          "Reference closes: Kraken's own daily closes, from Kraken public data",
        ],
      },
    ],
    [
      'pt-PT',
      {
        weeks: [
          'Dados de exemplo, não são os teus.',
          'A tua cripto vale',
          '83,37 €',
          'São 41,63 € a menos (−33,3%) do que os 125,00 € que investiste em 3 compras.',
          'A compra mais antiga tem 23 dias.',
          'Uma risca por compra: mais dinheiro, mais larga; mais tempo, mais escura.',
          'Fechos de referência: os fechos diários da própria Kraken, de dados públicos da Kraken',
        ],
        threeYears: [
          'Dados de exemplo, não são os teus.',
          'A tua cripto vale',
          '5508,21 €',
          'São 686,93 € a menos (−11,1%) do que os 6195,14 € que investiste em 27 compras desde janeiro de 2024.',
          'A compra mais antiga tem 2 anos e 10 meses. 15 das 27 já fizeram um ano.',
          'Uma risca por compra: mais dinheiro, mais larga; mais tempo, mais escura.',
          'Fechos de referência: os fechos diários da própria Kraken, de dados públicos da Kraken',
        ],
        elevenYears: [
          'Dados de exemplo, não são os teus.',
          'A tua cripto vale',
          '180 655,84 €',
          'São 164 132,92 € a mais (+993,4%) do que os 16 522,92 € que investiste nas 182 compras que ainda tens, das 205 feitas desde novembro de 2015.',
          'A compra mais antiga tem 10 anos e 11 meses. 170 das 182 já fizeram um ano.',
          'Uma risca por compra: mais dinheiro, mais larga; mais tempo, mais escura.',
          'Fechos de referência: os fechos diários da própria Kraken, de dados públicos da Kraken',
        ],
      },
    ],
  ] as const)('shows each of the three whole, in %s', (language, expected) => {
    const html = part(language);
    for (const name of SAMPLES) expect(each(panelOf(html, name), 'p'), name).toEqual(expected[name]);
  });

  it('draws the strip of each, and the chart of a record or the calendar of its first weeks', () => {
    for (const [language, samples, list, chart, calendar] of [
      [
        'en',
        ['Three weeks', 'Three years', 'Eleven years'],
        'the purchases, oldest first',
        'what the purchases have been worth, over time',
        'January and February 2026',
      ],
      [
        'pt-PT',
        ['Três semanas', 'Três anos', 'Onze anos'],
        'as compras, da mais antiga à mais recente',
        'o valor das compras ao longo do tempo',
        'Janeiro e fevereiro de 2026',
      ],
    ] as const) {
      const html = part(language);
      for (const [name, held, sample] of [
        ['weeks', 3, samples[0]],
        ['threeYears', 27, samples[1]],
        ['elevenYears', 182, samples[2]],
      ] as const) {
        const panel = panelOf(html, name);
        expect(panel).toContain(`<ol role="list" data-slot="strip-list" aria-label="${sample}: ${list}"`);
        expect(each(/<ol\b.*?<\/ol>/s.exec(panel)?.[0] ?? '', 'li')).toHaveLength(held);
        const weeks = name === 'weeks';
        expect(named(panel, 'img')).toBe(weeks ? undefined : `${sample}: ${chart}`);
        expect(named(panel, 'group')).toBe(weeks ? calendar : undefined);
        expect(panel.includes('data-slot="worth-chart"')).toBe(!weeks);
      }
      const weeks = panelOf(html, 'weeks');
      // Few enough to say what each one is, which takes the place of the years.
      expect(weeks).toContain('data-slot="strip-sum"');
      expect(weeks).toContain(language === 'en' ? '>€50<' : '>50\u{a0}€<');
      expect(words(weeks)).toContain(
        language === 'en' ? '6 February, the day of this sample' : '6 de fevereiro, o dia deste exemplo',
      );
    }
  });

  it.each([
    ['en', 'How far back', ['All', '5Y 5 years', '3Y 3 years', '1Y 1 year', '6M 6 months', '1M 1 month']],
    ['pt-PT', 'Período', ['Tudo', '5A 5 anos', '3A 3 anos', '1A 1 ano', '6M 6 meses', '1M 1 mês']],
  ] as const)('offers how far back a chart goes, as far as its record does, in %s', (language, label, every) => {
    const html = part(language);
    for (const [name, spoken] of [
      ['weeks', []],
      ['threeYears', [every[0], ...every.slice(3)]],
      ['elevenYears', every],
    ] as const) {
      const panel = panelOf(html, name);
      // After the chart's data, which the script begins from, and before whose closes they are.
      const [, row = ''] = /<\/template>(<div data-ranged=.*<\/div>)<p\b/s.exec(panel) ?? [];
      expect(each(row, 'button'), name).toEqual(spoken);
      if (spoken.length === 0) continue;
      expect(row).toContain(`aria-label="${label}"`);
      expect([...row.matchAll(/aria-pressed="(\w+)"/g)].map(([, pressed]) => pressed)).toEqual(
        spoken.map((_, index) => String(index === 0)),
      );
      // Nobody meets a button that does nothing: not before the script, not without one and not on paper.
      expect(/^<div data-ranged="" class="([^"]*)"/.exec(row)?.[1]?.split(' ')).toEqual(
        expect.arrayContaining(['invisible', 'data-ready:visible', 'noscript:hidden', 'print:hidden']),
      );
      const ranges = /data-ranges="([^"]*)"/.exec(panel)?.[1]?.replaceAll('&quot;', '"') ?? '[]';
      expect(JSON.parse(ranges)).toHaveLength(spoken.length);
    }
  });

  it('says of each what day it is told of, and under every one of them that the year was chosen', () => {
    const [en, pt] = LANGUAGES.map((language) => part(language));
    expect(SAMPLES.map((name) => said(en ?? '', name))).toEqual([
      '6 February 2026: three purchases in, and a third under.',
      '21 November 2026: almost three years in, and 11% under.',
      '21 November 2026, the same day as in Three years: almost eleven years in, and worth less than half of what it was at its highest.',
    ]);
    expect(SAMPLES.map((name) => said(pt ?? '', name))).toEqual([
      '6 de fevereiro de 2026: três compras, e já valem menos um terço do que custaram.',
      '21 de novembro de 2026: quase três anos a comprar, e tudo vale menos 11% do que custou.',
      '21 de novembro de 2026, o mesmo dia do exemplo de três anos: quase onze anos a comprar, e tudo vale menos de metade do que valeu no máximo.',
    ]);
    const own = (html: string) =>
      each(html.replace(/<span data-sample=(?:(?!<\/p>).)*<\/span> /s, ''), 'p').slice(0, 2);
    expect(own(en ?? '')).toEqual([
      'We chose a hard year for the sample on purpose.',
      'The stripes know nothing of prices. On the worst day they look as they did on the best.',
    ]);
    expect(own(pt ?? '')).toEqual([
      'Foi de propósito que escolhemos um ano difícil para o exemplo.',
      'As riscas não querem saber de preços. No pior dia estão como no melhor.',
    ]);
  });

  it('follows the hard day, in its sentences and in whose closes it names', () => {
    hard.day = HARD_DAYS.approved;
    const [en, pt] = LANGUAGES.map((language) => part(language));
    expect(SAMPLES.slice(1).map((name) => said(en ?? '', name))).toEqual([
      '6 December 2026: three years in, and a third under.',
      '6 December 2026, the same day as in Three years: eleven years in, and worth less than half of what it was at its highest.',
    ]);
    expect(SAMPLES.slice(1).map((name) => said(pt ?? '', name))).toEqual([
      '6 de dezembro de 2026: três anos a comprar, e tudo vale menos um terço do que custou.',
      '6 de dezembro de 2026, o mesmo dia do exemplo de três anos: onze anos a comprar, e tudo vale menos de metade do que valeu no máximo.',
    ]);
    const credit = (html: string, name: SampleName) => each(panelOf(html, name), 'p').at(-1);
    expect(SAMPLES.map((name) => credit(en ?? '', name))).toEqual([
      "Reference closes: Kraken's own daily closes, from Kraken public data",
      "Reference closes derived from Kraken and Bitstamp public data, or Kraken's own close where it is the only one",
      "Reference closes derived from Kraken and Bitstamp public data, or Kraken's own close where it is the only one",
    ]);
    expect(credit(pt ?? '', 'threeYears')).toContain('Bitstamp');
  });

  it('says a loss that the figures bear out', () => {
    const percent = (name: SampleName, day: CalendarDate) => Number(sampleFigures(name, day, closes).worth.percent);
    const third = -100 / 3;
    expect(Math.abs(percent('weeks', SAMPLE_DAY.weeks) - third)).toBeLessThan(0.5);
    expect(Math.abs(percent('threeYears', HARD_DAYS.approved) - third)).toBeLessThan(0.5);
    expect(Math.round(percent('threeYears', HARD_DAYS.standIn))).toBe(-11);
  });

  it.each([
    ['approved', 36],
    ['standIn', 47],
  ] as const)('says of eleven years less than half of its highest, and no sale had a part in it: %s', (which, left) => {
    const day = HARD_DAYS[which];
    const { ranges, worth } = sampleFigures('elevenYears', day, closes);
    const highest = ranges.find(({ range }) => range === 'all')?.view.highest;
    if (!highest) throw new Error('no highest day');
    const percent = (Number(worth.value) / Number(highest.value)) * 100;
    expect(Math.round(percent)).toBe(left);
    expect(percent).toBeLessThan(50);
    const since = sampleRows('elevenYears').filter(({ date }) => date >= highest.date && date <= day);
    expect(since.filter(({ kind }) => kind === 'sell')).toEqual([]);
  });

  it('is changed by three radio buttons of one name, with three years chosen', () => {
    for (const [language, label, names] of [
      ['en', 'Choose a sample', ['Three weeks', 'Three years', 'Eleven years']],
      ['pt-PT', 'Escolher um exemplo', ['Três semanas', 'Três anos', 'Onze anos']],
    ] as const) {
      const choice = /<fieldset\b.*<\/fieldset>/s.exec(part(language))?.[0] ?? '';
      expect(each(choice, 'legend')).toEqual([label]);
      expect(each(choice, 'label')).toEqual(names);
      const radios = [...choice.matchAll(/<input\b[^>]*>/g)].map(([input]) => input);
      expect(radios.map((radio) => /\bid="([^"]*)"/.exec(radio)?.[1])).toEqual(SAMPLES.map((name) => `sample-${name}`));
      for (const radio of radios) expect(radio).toMatch(/type="radio".*name="sample"|name="sample".*type="radio"/);
      expect(radios.map((radio) => /\schecked=""/.test(radio))).toEqual([false, true, false]);
    }
  });

  it('names each sample over its figures for a browser that cannot hide the others', () => {
    const html = part('en');
    expect(SAMPLES.map((name) => each(panelOf(html, name), 'h3')[0])).toEqual([
      'Three weeks',
      'Three years',
      'Eleven years',
    ]);
  });

  it('stops the build where a close is missing, and where there are none', () => {
    const until = (day: string) => ({ ...closes, ETH: closes.ETH.filter(({ date }) => date < day) });
    expect(() => part('en', { ...data, closes: until('2026-11-20') })).toThrow('No ETH close of 2026-11-20');
    const { closes: _, ...without } = data;
    expect(() => part('en', without)).toThrow('closes');
  });
});
