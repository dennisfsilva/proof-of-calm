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
import { cents, places, sentence, widestFills } from './strip-data';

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

/** The days of all `ranges`, each once. `purchases` is the whole sample's. */
export function chartDays(ranges: Ranges, purchases: readonly HeldPurchase[]): readonly DrawnDay[] {
  const days = new Map<number, DrawnDay>();
  for (const { view, drawing } of ranges)
    for (const [index, { date, value, against }] of view.points.entries()) {
      const { bought, held } = heldOnDay(purchases, date);
      if (isZero(against)) throw new Error(`nothing was invested on ${date}: the sentence would have no percentage`);
      if (held === 0 || (held === 1 && bought > 1))
        throw new Error(`the page has no words for ${held} held on ${date}`);
      // Where each band ends is rounded, and not each band, so the ends are never off by more than half a thousandth.
      let under = 0;
      const ends = drawing.shape.bands.map(({ values }) => {
        under += values[index] ?? 0;
        return Math.round((under / (drawing.shape.points[index]?.value || 1)) * 1000);
      });
      const parts = ends.map((end, band) => end - (ends[band - 1] ?? 0));
      const day = epochDay(date);
      days.set(day, { day, worth: cents(value), against: cents(against), held, sold: bought - held, parts });
    }
  return [...days.values()].sort((one, other) => one.day - other.day);
}

/** The three lines over a sample's strip while somebody reads a day of its chart. `say`: which of the sentences. */
function lines(language: PageLanguage, say: string, fill?: Readonly<Record<string, string>>) {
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
      <div data-line="above" className="wrap-break-word text-lead leading-6.5">
        {sentence(t('dayStanding.above', { day: '{day}' }), fill)}
      </div>
      {/* The figure at rest, by the same rule: more than nine letters are smaller (`figureSize` of sample.tsx). */}
      <div
        data-line="worth"
        className="-ml-[0.03em] whitespace-nowrap font-serif font-strong text-[length:min(var(--type-figure),clamp(15.3cqi,19.6cqi-(var(--letters,9)-9)*4.3cqi,19.6cqi))] lining-nums leading-(--type-figure-leading) tracking-(--type-figure-tracking)"
      >
        {places('{worth}', fill)}
      </div>
      <div
        data-line="below"
        className="wrap-break-word text-pretty font-serif text-[length:1.125rem] lining-nums leading-7 tracking-[-0.012em]"
      >
        {places(before, fill)}
        {bold && <b className="font-strong">{places(bold, fill)}</b>}
        {places(after, fill)}
      </div>
    </>
  );
}

/**
 * The texts whose room holds every day's, for `Readout`: the widest of each sentence. Each line breaks by itself, so all
 * of them get the widest date, and any figure, which never breaks and has its largest size where a script gave it none.
 */
export function widestDays(days: readonly ChartDay[], language: PageLanguage): readonly ReactNode[] {
  const words = days.map(chartDayWords(localesFor(language, null).ui));
  const [dated] = widestFills(words.map(({ fill: { day } }) => ({ day })));
  const same = { worth: words[0]?.fill.worth ?? '', ...dated };
  return [...new Set(words.map(({ say }) => say))].flatMap((say) =>
    widestFills(words.filter((each) => each.say === say).map(({ fill }) => ({ ...fill, ...same }))).map((fill) =>
      lines(language, say, fill),
    ),
  );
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
      data-years={JSON.stringify(all.drawing.shape.bands.map(({ years }) => years))}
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
          {lines(language, say)}
        </div>
      ))}
      <div data-say="aloud">{places(t('chart.aloud', { day: '{day}', against: '{invested}', worth: '{worth}' }))}</div>
    </template>
  );
}
