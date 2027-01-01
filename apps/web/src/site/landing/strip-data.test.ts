// @vitest-environment jsdom
import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { SAMPLE_DAY, samplePurchases } from '@proofofcalm/app/lib/sample';
import { type StripeText, stripeText, stripeWords } from '@proofofcalm/app/lib/worth';
import { ageOn, type CalendarDate } from '@proofofcalm/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import { readStripData } from '../islands/landing-strips';
import { readAgeWords } from '../islands/landing-today';
import { AgeWords } from './age-words';
import { StripData, widestTexts } from './strip-data';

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

  it('is in a template, which shows nothing, with no script and no style', () => {
    const html = renderToStaticMarkup(createElement(StripData, { stripes: stripes, today: null, language: 'en' }));
    expect(html).toMatch(/^<template data-strip="\[.*<\/template>$/s);
    expect(html).not.toMatch(/<script|\sstyle=/);
  });
});

describe('the widest texts', () => {
  const text = (aloud: string): StripeText => ({ name: '', age: '', bought: '', aloud });

  it('are the three widest by their letters, and the longest', () => {
    const [wide, wider, widest, longest, short] = ['mmmmmm', 'mmmmmmm', 'mmmmmmmm', 'iiiiiiiiiiii', 'ii'].map(text);
    const all = [short, wide, longest, widest, wider] as StripeText[];
    expect(widestTexts(all)).toEqual([widest, wider, wide, longest]);
  });

  it('are each there once', () => {
    const [one, two] = [text('mmmm'), text('ii')];
    expect(widestTexts([two, one, text('mmmm')])).toEqual([one, two]);
  });
});
