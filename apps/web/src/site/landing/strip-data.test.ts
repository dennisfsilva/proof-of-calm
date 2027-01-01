// @vitest-environment jsdom
import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { SAMPLE_DAY, samplePurchases } from '@proofofcalm/app/lib/sample';
import { stripeText, stripeWords } from '@proofofcalm/app/lib/worth';
import { addDays, ageOn, type CalendarDate, epochDay } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import { readStripData } from '../islands/landing-strips';
import { readAgeWords } from '../islands/landing-today';
import { AgeWords } from './age-words';
import { StripData, stripeFills, widestFills, yearOfFills } from './strip-data';

// What the page gives its script about a strip (docs/UX.md §3): every purchase in one attribute and the app's sentences
// around it. What the script says of a stripe is compared with what the app's own functions say.

const LANGUAGES = ['en', 'pt-PT'] as const;
const day = (date: string) => date as CalendarDate;

const wordsOf = (language: PageLanguage) => {
  const locales = localesFor(language, null);
  return { worth: appTranslator('worth', language), format: createFormatters(locales.numbers, locales.ui) };
};
const dataOf = () => {
  const data = document.querySelector<HTMLTemplateElement>('template[data-strip]');
  if (!data) throw new Error('no data');
  return data;
};

beforeEach(() => {
  document.body.innerHTML = '';
});

describe('the data of a strip', () => {
  const { stripes } = samplePurchases('elevenYears', day('2026-10-20')).strip;
  const newest = stripes.at(-1)?.date ?? day('');

  for (const language of LANGUAGES)
    it(`says every stripe as the app does, on any day, in ${language}`, () => {
      document.body.innerHTML = renderToStaticMarkup([
        createElement(StripData, { key: 'data', stripes: stripes, today: null, language: language }),
        createElement(AgeWords, { key: 'words', language: language }),
      ]);
      const { worth, format } = wordsOf(language);
      // The day of the newest purchase too, when it was made today.
      for (const today of [newest, day('2026-10-20'), day('2031-02-28')]) {
        const read = readStripData(dataOf(), today, readAgeWords(document));
        expect(read.stripes).toHaveLength(stripes.length);
        for (const [index, stripe] of stripes.entries()) {
          const { name, age, bought, aloud } = stripeText(worth, format, stripe, today);
          const said = read.say(index);
          const line = (of: string) => said.querySelector(`[data-line="${of}"]`)?.textContent;
          expect([line('name'), line('age'), line('bought')]).toEqual([name, age, bought]);
          expect(said.textContent).toBe(aloud);
          const face = read.stripes[index];
          expect(face?.year).toBe(stripe.year);
          expect(face?.years).toBe(ageOn(stripe.date, today).years);
          expect(face?.share).toBeCloseTo(Number(stripe.share), 6);
        }
      }
    });

  it('holds the words that the few stripes of three weeks say in the picture, and that strip’s own day', () => {
    const today = SAMPLE_DAY.weeks;
    const { strip } = samplePurchases('weeks', today);
    for (const language of LANGUAGES) {
      const { worth, format } = wordsOf(language);
      const faces = stripeWords(worth, format, strip.stripes, today);
      document.body.innerHTML = renderToStaticMarkup([
        createElement(StripData, {
          key: 'data',
          stripes: strip.stripes,
          today: today,
          language: language,
          words: faces,
        }),
        createElement(AgeWords, { key: 'words', language: language }),
      ]);
      const { stripes: read, say } = readStripData(dataOf(), day('2030-01-01'), readAgeWords(document));
      expect(read.map(({ words }) => words)).toEqual(faces);
      expect(say(0).textContent).toBe(stripeText(worth, format, strip.stripes[0] as never, today).aloud);
    }
  });

  it('marks the stripe that stands taller', () => {
    const raised = stripes[40];
    document.body.innerHTML = renderToStaticMarkup([
      createElement(StripData, { key: 'data', stripes: stripes, today: null, language: 'en', raised: raised?.id }),
      createElement(AgeWords, { key: 'words', language: 'en' }),
    ]);
    const read = readStripData(dataOf(), day('2026-10-20'), readAgeWords(document));
    expect(read.stripes.findIndex(({ id }) => id === read.raised)).toBe(40);
  });

  it('counts the stripes bought by a day, those of the day itself among them', () => {
    const { strip } = samplePurchases('weeks', SAMPLE_DAY.weeks);
    document.body.innerHTML = renderToStaticMarkup([
      createElement(StripData, { key: 'data', stripes: strip.stripes, today: SAMPLE_DAY.weeks, language: 'en' }),
      createElement(AgeWords, { key: 'words', language: 'en' }),
    ]);
    const { boughtBy } = readStripData(dataOf(), day('2030-01-01'), readAgeWords(document));
    for (const { date } of strip.stripes) {
      const [before, by] = [-1, 0].map((by) => strip.stripes.filter((one) => one.date <= addDays(date, by)).length);
      expect([boughtBy(epochDay(date) - 1), boughtBy(epochDay(date))]).toEqual([before, by]);
    }
    expect(boughtBy(epochDay(SAMPLE_DAY.weeks))).toBe(strip.stripes.length);
  });

  it('is in a template, which shows nothing, with no script and no style', () => {
    const html = renderToStaticMarkup(createElement(StripData, { stripes: stripes, today: null, language: 'en' }));
    expect(html).toMatch(/^<template data-strip="\[.*<\/template>$/s);
    expect(html).not.toMatch(/<script|\sstyle=/);
  });
});

describe('the words that hold the room', () => {
  const fill = (coin: string, age: string, day: string, paid: string) => ({ coin, age, day, paid });

  // Where a line breaks depends on each word, so the widest sentence of the strip is not enough.
  it('are those of each stripe that no other is as wide as in every place', () => {
    const march = fill('Bitcoin', '6 years', '13 March 2020', '€1,000.00');
    const september = fill('Ether', '10 years, 10 months', '28 September 2022', '€50.00');
    const may = fill('Ether', '9 years', '28 May 2022', '€50.00');
    expect(widestFills([may, march, september])).toEqual([march, september]);
    expect(widestFills([september, may, march])).toEqual([september, march]);
  });

  // The reader's day comes after the build's, and the script counts the ages to it.
  it('are chosen from every age of the year after the build, whatever day a month ends on', () => {
    const fill = stripeFills('en');
    const built = day('2027-08-31');
    const { stripes } = samplePurchases('elevenYears', built).strip;
    const year = new Set(yearOfFills(stripes, built, 'en').map(({ age, day }) => `${age}, ${day}`));
    const left = Array.from({ length: 366 }, (_, after) => addDays(built, after)).flatMap((today) =>
      stripes
        .map((stripe) => fill(stripe, today))
        .map(({ age, day }) => `${age}, ${day}`)
        .filter((words) => !year.has(words)),
    );
    expect(left).toEqual([]);
  });

  it('are there once when several are as wide', () => {
    const [one, two] = [
      fill('Ether', '9 years', '26 May 2022', '€57.00'),
      fill('Ether', '6 years', '29 May 2022', '€75.00'),
    ];
    expect(widestFills([one, two, one])).toEqual([one]);
  });

  // No digit of the serif is much narrower than another, a 1 neither, and the sum of a text's places tells nothing.
  it('are measured as the type draws them, digit by digit', () => {
    const day = (difference: string, percent: string, invested: string, held: string) => ({
      ...{ difference, percent, invested, held },
    });
    const narrow = day('326\u00a0396,08\u00a0€', '+2327,6%', '14\u00a0022,92\u00a0€', '159');
    const wide = day('240\u00a0005,06\u00a0€', '+1470,4%', '16\u00a0322,92\u00a0€', '180');
    expect(widestFills([narrow, wide])).toEqual([narrow, wide]);
    expect(widestFills([{ held: '177' }, { held: '100' }, { held: '111' }])).toEqual([{ held: '100' }]);
  });
});
