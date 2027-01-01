import { localesFor } from '@proofofcalm/app/lib/i18n';
import { SAMPLE_DAY, sampleFigures } from '@proofofcalm/app/lib/sample';
import { ageText } from '@proofofcalm/app/lib/worth';
import { addDays, ageOn, type CalendarDate } from '@proofofcalm/core';
import { DatasetSchema } from '@proofofcalm/data';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import { sampleCloses } from '../../../scripts/sample-closes';
import { type ChartDay, chartDayWords } from '../islands/day-standing';
import { longDate } from '../long-date';
import { chartDays, samplePurchasesOf, widestDays } from './chart-data';
import { SIZES, widthsOf } from './letter-widths';

// The widths themselves are held to the typefaces by e2e/landing-charts.spec.ts, where a browser sets them.

const LANGUAGES = ['en', 'pt-PT'] as const;
const files = sampleCloses();
const closes = { BTC: DatasetSchema.parse(files.BTC).days, ETH: DatasetSchema.parse(files.ETH).days };

/** The words of each sentence under the figure in what `widestDays` gives for `days`, with their widths. */
const sentencesOf = (days: readonly ChartDay[], language: PageLanguage) =>
  widestDays(days, language).map((text) => {
    const [, below = ''] = renderToStaticMarkup(text).split(/<div data-line="below"[^>]*>/);
    return below.split('</div>').flatMap((sentence) => {
      const parts = sentence.replace(/<\/?(div|span)[^>]*>/g, '').split(/<\/?b[^>]*>/);
      if (parts.join('') === '') return [];
      return [
        parts.flatMap((part, index) =>
          part
            .split(' ')
            .filter((word) => word !== '')
            // The sentence's own words are the same for each day, so that any width does for their letters.
            .map((word) =>
              widthsOf(word.replace(/[^\d\u00a0.,€%+\u2212]/g, '0')).filter(
                (_, at) => at % 3 === (index === 1 ? 1 : 0),
              ),
            ),
        ),
      ];
    });
  });

/**
 * How many lines these words take where a line holds `room` thousandths of the text's size, set one after the other as a
 * browser does. `way`: 0 for the widths as they are, or 1 and up for whole px at each of `SIZES`.
 */
function linesOf(words: readonly (readonly number[])[], room: number, way: number): number {
  const size = way === 0 ? 1 : (SIZES[way - 1] ?? 0) / 1000;
  const space = way === 0 ? 300 : Math.round(300 * size);
  let [lines, used] = [1, 0];
  for (const widths of words) {
    const word = widths[way] ?? Number.NaN;
    if (used > 0 && used + space + word > room * size) [lines, used] = [lines + 1, word];
    else used += (used > 0 ? space : 0) + word;
  }
  return lines;
}

// 0.59, 0.627 and 0.497 of the size: at 18 px 10.62, 11.286 and 8.946 px, which are 11, 11 and 9 on a screen of one dot.
it('a word is as wide as its letters, in thousandths and in whole px', () => {
  expect(widthsOf('0').slice(0, 6)).toEqual([590, 627, 497, 11, 11, 9]);
  expect(widthsOf('00').slice(0, 6)).toEqual([1180, 1254, 994, 22, 22, 18]);
  expect(widthsOf('0')).toHaveLength(3 + 3 * SIZES.length);
  expect(() => widthsOf('0$')).toThrow('«$»');
});

describe.each(LANGUAGES)('the widths of the words in %s', (language) => {
  it('are known for every age and every day that a strip can say', () => {
    const t = appTranslator('worth', language);
    const dayOf = longDate(language);
    const born = '2015-11-23' as CalendarDate;
    const words = new Set(
      Array.from({ length: 365 * 13 }, (_, after) => addDays(born, after)).flatMap((day) =>
        `${ageText(t, ageOn(born, day))} ${dayOf(day)}`.split(/\s/),
      ),
    );
    for (const word of words) expect(Math.min(...widthsOf(word)), word).toBeGreaterThan(0);
  });

  it.each(['threeYears', 'elevenYears'] as const)('pick sentences that no day of %s takes more lines than', (name) => {
    const { ranges } = sampleFigures(name, SAMPLE_DAY[name], closes);
    const all = ranges.filter(({ range }) => range === 'all');
    const days = chartDays(all, samplePurchasesOf(name));
    const words = chartDayWords(localesFor(language, null).ui);
    // From four of the widest words in a line to the whole sentence in one.
    const rooms = Array.from({ length: 1800 }, (_, step) => [8_000 + Math.floor(step / 6) * 200, step % 6] as const);
    const more: string[] = [];
    for (const small of [false, true]) {
      const some = days.filter((day) => words(day).fill.worth.length > 9 === small);
      const kept = sentencesOf(some, language).flat();
      const most = rooms.map(([room, way]) => Math.max(...kept.map((one) => linesOf(one, room, way))));
      for (const day of some)
        for (const [own = []] of sentencesOf([day], language))
          for (const [at, [room, way]] of rooms.entries())
            if (linesOf(own, room, way) > (most[at] ?? 0))
              more.push(`${words(day).fill.day} where a line holds ${room} (${way})`);
      expect(kept.length, 'and they are fewer than the days').toBeLessThan(Math.max(some.length, 2));
    }
    expect(more).toEqual([]);
  });
});
