import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { SAMPLE_DAY, type SampleFigures, type SampleName, sampleEntries } from '@proofofcalm/app/lib/sample';
import { chartWords } from '@proofofcalm/app/lib/worth';
import {
  type CalendarDate,
  defined,
  epochDay,
  type HeldPurchase,
  heldOnDay,
  heldRecord,
  isZero,
} from '@proofofcalm/core';
import type { ReactNode } from 'react';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import { type ChartDay, chartDayWords } from '../islands/day-standing';
import { cents, places, sentence, stacked, widestFills } from './strip-data';

// What a chart's page holds for its script (islands/landing-charts.ts): each of its days once, the ranges that take some
// of them, the app's sentences for one day, and the room those take over the strip.

type Ranges = SampleFigures['ranges'];
/** With each age band's part of its worth, in thousandths, the oldest first. */
type DrawnDay = ChartDay & { readonly parts: readonly number[] };

/** Every purchase of a sample, those sold since too, by the rules its figures are made with. */
export const samplePurchasesOf = (name: SampleName): readonly HeldPurchase[] =>
  heldRecord(sampleEntries(name, SAMPLE_DAY[name]), { lotScope: 'per-venue', lotRule: 'fifo' }, 'EUR').coins.flatMap(
    ({ purchases }) => purchases,
  );

/** The ages of the bands of all `ranges`, the oldest first: a shorter one leaves out those that had nothing in it. */
export const bandYears = (ranges: Ranges): readonly number[] =>
  [...new Set(ranges.flatMap(({ drawing }) => drawing.shape.bands.map(({ years }) => years)))].sort((a, b) => b - a);

/** The days of all `ranges`, each once, with a part for each of `bandYears`. `purchases` is the whole sample's. */
export function chartDays(ranges: Ranges, purchases: readonly HeldPurchase[]): readonly DrawnDay[] {
  const days = new Map<number, DrawnDay>();
  const years = bandYears(ranges);
  for (const { view, drawing } of ranges)
    for (const [index, { date, value, against }] of view.points.entries()) {
      const { bought, held } = heldOnDay(purchases, date);
      if (isZero(against)) throw new Error(`nothing was invested on ${date}: the sentence would have no percentage`);
      if (held === 0 || (held === 1 && bought > 1))
        throw new Error(`the page has no words for ${held} held on ${date}`);
      // Where each band ends is rounded, and not each band, so the ends are never off by more than half a thousandth.
      let under = 0;
      const ends = years.map((age) => {
        under += drawing.shape.bands.find((band) => band.years === age)?.values[index] ?? 0;
        return Math.round((under / (drawing.shape.points[index]?.value || 1)) * 1000);
      });
      const parts = ends.map((end, band) => end - (ends[band - 1] ?? 0));
      const day = epochDay(date);
      days.set(day, { day, worth: cents(value), against: cents(against), held, sold: bought - held, parts });
    }
  return [...days.values()].sort((one, other) => one.day - other.day);
}

type Fill = Readonly<Record<string, string>>;
type Lines = Readonly<Record<'above' | 'worth' | 'below', ReactNode>> & { readonly small?: boolean };

const aboveOf = (language: PageLanguage, fill?: Fill) =>
  sentence(appTranslator('worth', language)('dayStanding.above', { day: '{day}' }), fill);

/**
 * The sentence under the figure. `say`: which of them. Its places are there with the words as well: a browser rounds the
 * width of each, and a line that is just full would break elsewhere without them.
 */
function belowOf(language: PageLanguage, say: string, fill?: Fill) {
  const t = appTranslator('worth', language);
  const [way, tail] = say.split(' ') as ['less' | 'more' | 'same', 'one' | 'over' | 'held'];
  const below = t.markup(`dayStanding.${way}`, {
    ...{ difference: '{difference}', percent: '{percent}', invested: '{invested}' },
    tail: t(`dayTail.${tail}`, { held: '{held}' }),
    b: (bold) => `<b>${bold}</b>`,
  });
  const [before = '', bold = '', after = ''] = below.split(/<\/?b>/);
  return (
    <>
      {places(before, fill)}
      {bold && <b className="font-strong">{places(bold, fill)}</b>}
      {places(after, fill)}
    </>
  );
}

/** A figure of more letters than this is smaller, at rest too (`figureSize` of sample.tsx), by as much for 10 as for 12. */
const LARGE = 9;
const WORTH =
  '-ml-[0.03em] whitespace-nowrap font-serif font-strong text-[length:min(var(--type-figure),clamp(15.3cqi,19.6cqi-(var(--letters,9)-9)*4.3cqi,19.6cqi))] lining-nums leading-(--type-figure-leading) tracking-(--type-figure-tracking)';

/** The three lines over a sample's strip while somebody reads a day of its chart. */
const DayLines = ({ above, worth, below, small = false }: Lines) => (
  <>
    <div data-line="above" className="wrap-break-word text-lead leading-6.5">
      {above}
    </div>
    <div data-line="worth" className={small ? `${WORTH} [--letters:10]` : WORTH}>
      {worth}
    </div>
    <div
      data-line="below"
      className="wrap-break-word text-pretty font-serif text-[length:1.125rem] lining-nums leading-7 tracking-[-0.012em]"
    >
      {below}
    </div>
  </>
);

/**
 * The texts whose room holds every day's, for `Readout`: one for the days with the larger figure and one for the others.
 * Each line breaks by itself and the figure never does, so a text has the widest of each line, and any figure of its size.
 */
export function widestDays(days: readonly ChartDay[], language: PageLanguage): readonly ReactNode[] {
  const words = days.map(chartDayWords(localesFor(language, null).ui));
  const above = stacked(
    widestFills(words.map(({ fill: { day } }) => ({ day }))).map((fill) => aboveOf(language, fill)),
  );
  return [false, true].flatMap((small) => {
    const some = words.filter(({ fill }) => fill.worth.length > LARGE === small);
    const below = [...new Set(some.map(({ say }) => say))].flatMap((say) =>
      widestFills(
        some
          .filter((each) => each.say === say)
          .map(({ fill: { difference, percent, invested, held } }) => ({ difference, percent, invested, held })),
      ).map((fill) => belowOf(language, say, fill)),
    );
    const [any] = some;
    if (!any) return [];
    return [<DayLines key={Number(small)} {...{ above, small }} worth={any.fill.worth} below={stacked(below)} />];
  });
}

type ChartDataProps = {
  /** `chartDays` of the same `ranges`, the whole record's among them. */
  days: readonly DrawnDay[];
  ranges: Ranges;
  /** The sample's one day. */
  today: CalendarDate;
  language: PageLanguage;
};

/** Stands right after its chart and shows nothing. Attributes and no script block, so the page keeps its one script. */
export function ChartData({ days, ranges, today, language }: ChartDataProps) {
  const t = appTranslator('worth', language);
  const locales = localesFor(language, null);
  const format = createFormatters(locales.numbers, locales.ui);
  const all = ranges.find(({ range }) => range === 'all');
  if (all === undefined) throw new Error(`no chart of the whole record on ${today}`);
  const rows = days.map(({ day, worth, held, sold, parts }, index) => {
    const before = days[index - 1];
    // What is left after the last of these is the next band's, and the days of a young record have one band.
    const split = parts.slice(
      0,
      parts.findLastIndex((part) => part > 0),
    );
    return [day - (before?.day ?? 0), worth - (before?.worth ?? 0), held, sold, ...split];
  });
  const steps = all.view.steps.map(({ date, against }) => [epochDay(date), cents(against)] as const);
  const says = new Set(days.map(chartDayWords(locales.ui)).map(({ say }) => say));
  return (
    <template
      data-chart={JSON.stringify(rows)}
      // A day's amount invested is the last of these by then, so it is not sent with the day.
      data-steps={JSON.stringify(
        steps.map(([day, against], at) => [day - (steps[at - 1]?.[0] ?? 0), against - (steps[at - 1]?.[1] ?? 0)]),
      )}
      data-years={JSON.stringify(bandYears(ranges))}
      data-ranges={JSON.stringify(
        ranges.map(({ range, view, drawing }) => {
          const taken = drawing.shape.points.map(({ day }) => days.findIndex((each) => each.day === day));
          return {
            from: epochDay(view.from),
            top: cents(defined(drawing.lines.at(-1), 'line').amount),
            days: taken.map((at, index) => at - (taken[index - 1] ?? 0)),
            words: chartWords(t, format, drawing, range === 'all' ? view.from : null),
          };
        }),
      )}
      data-today={epochDay(today)}
      data-locale={locales.ui}
    >
      {[...says].map((say) => (
        <div key={say} data-say={say}>
          <DayLines above={aboveOf(language)} worth={places('{worth}')} below={belowOf(language, say)} />
        </div>
      ))}
      <div data-say="aloud">{places(t('chart.aloud', { day: '{day}', against: '{invested}', worth: '{worth}' }))}</div>
    </template>
  );
}
