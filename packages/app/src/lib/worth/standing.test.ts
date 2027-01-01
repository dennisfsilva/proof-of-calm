import { readFileSync } from 'node:fs';
import type { CalendarDate, Money, Percent } from '@proofofcalm/core';
import { date, money } from '@proofofcalm/core/testing';
import { DatasetSchema } from '@proofofcalm/data';
import { describe, expect, it } from 'vitest';
import { HARD_DAYS, SAMPLE_DAY, type SampleName, sampleFigures, sampleRows } from '../sample';
import { dayStandingText, dayTail, standingText } from '.';
import { LANGUAGES, WORDS } from './words.testing';

// Every sentence stands here letter by letter, its no-break spaces as escapes.

const published = (coin: string) =>
  DatasetSchema.parse(
    JSON.parse(readFileSync(new URL(`../../../../data/prices/${coin}-EUR.json`, import.meta.url), 'utf8')),
  ).days;
const CLOSES = { BTC: published('BTC'), ETH: published('ETH') };

const known = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) throw new Error('No figure');
  return value;
};

/** A sample at rest, in both languages. */
function sampleOn(name: SampleName, day: CalendarDate) {
  const { worth, invested, bought, strip, weeks } = sampleFigures(name, day, CLOSES);
  const figures = {
    value: known(worth.value),
    difference: known(worth.difference),
    percent: worth.percent,
    invested,
    bought,
    held: strip.stripes.length,
    since: weeks === null ? known(sampleRows(name)[0]).date : null,
  };
  return LANGUAGES.map((lang) => standingText(WORDS[lang].t, WORDS[lang].format, figures));
}

const { approved, standIn } = HARD_DAYS;

describe('standingText', () => {
  it('says the three weeks without the month they began in', () => {
    expect(sampleOn('weeks', SAMPLE_DAY.weeks)).toEqual([
      {
        above: 'Your crypto is worth',
        worth: '€83.37',
        below: {
          before: '',
          bold: '€41.63 less',
          after: ' (−33.3%) than the €125.00 you have invested over 3\u00a0purchases.',
        },
      },
      {
        above: 'A tua cripto vale',
        worth: '83,37\u00a0€',
        below: {
          before: 'São ',
          bold: '41,63\u00a0€ a menos',
          after: ' (−33,3%) do que os 125,00\u00a0€ que investiste em 3\u00a0compras.',
        },
      },
    ]);
  });

  it('says the three years on both hard days', () => {
    const english = ' you have invested over 27\u00a0purchases since January\u00a02024.';
    const portuguese = ' que investiste em 27\u00a0compras desde janeiro\u00a0de\u00a02024.';
    expect(sampleOn('threeYears', standIn)).toEqual([
      {
        above: 'Your crypto is worth',
        worth: '€5,508.21',
        below: { before: '', bold: '€686.93 less', after: ` (−11.1%) than the €6,195.14${english}` },
      },
      {
        above: 'A tua cripto vale',
        worth: '5508,21\u00a0€',
        below: {
          before: 'São ',
          bold: '686,93\u00a0€ a menos',
          after: ` (−11,1%) do que os 6195,14\u00a0€${portuguese}`,
        },
      },
    ]);
    expect(sampleOn('threeYears', approved)).toEqual([
      {
        above: 'Your crypto is worth',
        worth: '€4,131.74',
        below: { before: '', bold: '€2,063.40 less', after: ` (−33.3%) than the €6,195.14${english}` },
      },
      {
        above: 'A tua cripto vale',
        worth: '4131,74\u00a0€',
        below: {
          before: 'São ',
          bold: '2063,40\u00a0€ a menos',
          after: ` (−33,3%) do que os 6195,14\u00a0€${portuguese}`,
        },
      },
    ]);
  });

  it('says the eleven years by the purchases still held, and how many were made', () => {
    const english =
      ' you have invested in the 182\u00a0purchases you still hold, of 205 made since November\u00a02015.';
    const portuguese =
      ' que investiste nas 182\u00a0compras que ainda tens, das 205 feitas desde novembro\u00a0de\u00a02015.';
    expect(sampleOn('elevenYears', standIn)).toEqual([
      {
        above: 'Your crypto is worth',
        worth: '€180,655.84',
        below: { before: '', bold: '€164,132.92 more', after: ` (+993.4%) than the €16,522.92${english}` },
      },
      {
        above: 'A tua cripto vale',
        worth: '180\u00a0655,84\u00a0€',
        below: {
          before: 'São ',
          bold: '164\u00a0132,92\u00a0€ a mais',
          after: ` (+993,4%) do que os 16\u00a0522,92\u00a0€${portuguese}`,
        },
      },
    ]);
    expect(sampleOn('elevenYears', approved)).toEqual([
      {
        above: 'Your crypto is worth',
        worth: '€137,485.49',
        below: { before: '', bold: '€120,962.57 more', after: ` (+732.1%) than the €16,522.92${english}` },
      },
      {
        above: 'A tua cripto vale',
        worth: '137\u00a0485,49\u00a0€',
        below: {
          before: 'São ',
          bold: '120\u00a0962,57\u00a0€ a mais',
          after: ` (+732,1%) do que os 16\u00a0522,92\u00a0€${portuguese}`,
        },
      },
    ]);
  });

  type Rest = Parameters<typeof standingText>[2];
  const REST: Rest = {
    value: money('125'),
    difference: money('0'),
    percent: '0' as Percent,
    invested: money('125'),
    bought: 3,
    held: 3,
    since: null,
  };
  const below = (given: Partial<Rest>) =>
    LANGUAGES.map((lang) => standingText(WORDS[lang].t, WORDS[lang].format, { ...REST, ...given })?.below);

  it('says no difference without a direction, a percentage or anything bold', () => {
    expect(below({})).toEqual([
      { before: 'Exactly the €125.00 you have invested over 3\u00a0purchases.', bold: '', after: '' },
      { before: 'Exatamente os 125,00\u00a0€ que investiste em 3\u00a0compras.', bold: '', after: '' },
    ]);
    expect(below({ bought: 1200, held: 1100, since: date('2024-03-01') })).toEqual([
      {
        before:
          'Exactly the €125.00 you have invested in the 1,100\u00a0purchases you still hold, of 1,200 made since March\u00a02024.',
        bold: '',
        after: '',
      },
      {
        before:
          'Exatamente os 125,00\u00a0€ que investiste nas 1100\u00a0compras que ainda tens, das 1200 feitas desde março\u00a0de\u00a02024.',
        bold: '',
        after: '',
      },
    ]);
  });

  it('has no brackets when nothing was paid', () => {
    const free = { value: money('80'), difference: money('80'), percent: null, invested: money('0') };
    expect(below(free)).toEqual([
      { before: '', bold: '€80.00 more', after: ' than the €0.00 you have invested over 3\u00a0purchases.' },
      {
        before: 'São ',
        bold: '80,00\u00a0€ a mais',
        after: ' do que os 0,00\u00a0€ que investiste em 3\u00a0compras.',
      },
    ]);
  });

  it.each([
    [1, 1],
    [3, 1],
    [3, 0],
  ])('has no words for %i made and %i held', (bought, held) => {
    expect(below({ bought, held })).toEqual([undefined, undefined]);
  });
});

describe('dayStandingText', () => {
  type Day = Parameters<typeof dayStandingText>[2];
  const day = (difference: string, percent: string | null, against: string, [bought, held]: [number, number]): Day => ({
    date: date('2025-03-03'),
    value: money('1512.40'),
    difference: difference as Money,
    percent: percent as Percent | null,
    against: money(against),
    bought,
    held,
  });
  const said = (given: Day) => LANGUAGES.map((lang) => dayStandingText(WORDS[lang].t, WORDS[lang].format, given));

  it('says a day with one purchase so far', () => {
    expect(said(day('12.4', '0.8267', '1500', [1, 1]))).toEqual([
      {
        above: 'On 3\u00a0March\u00a02025 it was worth',
        worth: '€1,512.40',
        below: {
          before: '',
          bold: '€12.40 more',
          after: ' (+0.8%) than the €1,500.00 you had invested with one purchase.',
        },
      },
      {
        above: 'A 3\u00a0de\u00a0março\u00a0de\u00a02025 valia',
        worth: '1512,40\u00a0€',
        below: {
          before: 'Eram ',
          bold: '12,40\u00a0€ a mais',
          after: ' (+0,8%) do que os 1500,00\u00a0€ que tinhas investido numa só compra.',
        },
      },
    ]);
  });

  it('says a day with several', () => {
    expect(said(day('-120.5', '-3.4429', '3500', [14, 14])).map((readout) => readout?.below)).toEqual([
      {
        before: '',
        bold: '€120.50 less',
        after: ' (−3.4%) than the €3,500.00 you had invested over 14\u00a0purchases.',
      },
      {
        before: 'Eram ',
        bold: '120,50\u00a0€ a menos',
        after: ' (−3,4%) do que os 3500,00\u00a0€ que tinhas investido em 14\u00a0compras.',
      },
    ]);
  });

  it('says a day after some were sold whole by those still held', () => {
    expect(said(day('9120.55', '61.007', '14950', [170, 160])).map((readout) => readout?.below)).toEqual([
      {
        before: '',
        bold: '€9,120.55 more',
        after: ' (+61.0%) than the €14,950.00 you had invested in the 160\u00a0purchases you still held.',
      },
      {
        before: 'Eram ',
        bold: '9120,55\u00a0€ a mais',
        after: ' (+61,0%) do que os 14\u00a0950,00\u00a0€ que tinhas investido nas 160\u00a0compras que ainda tinhas.',
      },
    ]);
  });

  it('says a day without a difference, and one on which nothing had been paid', () => {
    expect(said(day('0', '0', '1500', [1, 1])).map((readout) => readout?.below)).toEqual([
      { before: 'Exactly the €1,500.00 you had invested with one purchase.', bold: '', after: '' },
      { before: 'Exatamente os 1500,00\u00a0€ que tinhas investido numa só compra.', bold: '', after: '' },
    ]);
    expect(said(day('1512.4', null, '0', [2, 2])).map((readout) => readout?.below)).toEqual([
      { before: '', bold: '€1,512.40 more', after: ' than the €0.00 you had invested over 2\u00a0purchases.' },
      {
        before: 'Eram ',
        bold: '1512,40\u00a0€ a mais',
        after: ' do que os 0,00\u00a0€ que tinhas investido em 2\u00a0compras.',
      },
    ]);
  });

  it('has no words for a day with one left of several, or with none', () => {
    expect([said(day('1', '1', '100', [3, 1])), said(day('0', null, '0', [1, 0]))].flat()).toEqual(Array(4).fill(null));
  });
});

describe('dayTail', () => {
  const tails = (bought: number, held: number) =>
    LANGUAGES.map((lang) => dayTail(WORDS[lang].t, WORDS[lang].format, { bought, held }));

  it('is the end of the sentence of a day', () => {
    expect(tails(1, 1)).toEqual(['with one purchase', 'numa só compra']);
    expect(tails(14, 14)).toEqual(['over 14\u00a0purchases', 'em 14\u00a0compras']);
    expect(tails(1300, 1200)).toEqual([
      'in the 1,200\u00a0purchases you still held',
      'nas 1200\u00a0compras que ainda tinhas',
    ]);
  });
  it('is none where the words are not written', () => {
    expect([tails(3, 1), tails(3, 0), tails(0, 0)].flat()).toEqual(Array(6).fill(null));
  });
});
