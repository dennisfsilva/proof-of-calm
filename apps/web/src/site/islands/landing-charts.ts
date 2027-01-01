import { scriptWorth } from '@proofofcalm/ui/lib/script-worth';
import type { WorthShape } from '@proofofcalm/ui/lib/worth-layout';
import type { WorthWords } from '@proofofcalm/ui/lib/worth-words';
import { type ChartDay, chartDayWords } from './day-standing';
import { startRanges } from './landing-ranges';
import type { CountTo } from './landing-today';
import { fillPlaces, type Said, startReadout } from './readout';

// The charts of the landing page's samples (docs/UX.md §3 and §10): drawn again at their real width, and read by a
// finger, a mouse or the keys, as far back as the row under each says (landing-ranges.ts). The days and the sentences are
// the page's own (landing/chart-data.tsx).

/** A range as the page sends it: its first day, its axis' upper end in cents, and its days by their places. */
type Range = { from: number; top: number; days: number[]; words: WorthWords };

/** Every range that a page's template holds, each with its drawing and its words. */
export function readChartData(data: HTMLTemplateElement) {
  const { chart = '[]', steps = '[]', years = '[]', ranges = '[]', today, locale } = data.dataset;
  const wordsOf = chartDayWords(locale);
  let [day, against, worth, step] = [0, 0, 0, 0];
  const changes = (JSON.parse(steps) as [number, number][]).map(([after, more]) => {
    day += after;
    against += more;
    return { day, against };
  });
  day = 0;
  const days = (JSON.parse(chart) as number[][]).map(([after = 0, more = 0, held = 0, sold = 0, ...parts]) => {
    day += after;
    worth += more;
    while ((changes[step + 1]?.day ?? Number.POSITIVE_INFINITY) <= day) step++;
    const left = parts.reduce((rest, part) => rest - part, 1000);
    return { day, worth, against: changes[step]?.against ?? 0, held, sold, parts: [...parts, left] };
  });

  const sentence = (name: string): Element => {
    const words = data.content.querySelector(`[data-say="${name}"]`);
    if (!words) throw new Error(`the page has no sentence for a day: ${name}`);
    return words;
  };

  return (JSON.parse(ranges) as Range[]).map(({ from, top, days: taken, words }) => {
    let at = 0;
    const points = taken.flatMap((after) => {
      at += after;
      return days[at] ?? [];
    });
    const to = Number(today);
    const shape: WorthShape = {
      from: Math.min(from, to - 1),
      to,
      top: 1,
      points: points.map(({ day, worth }) => ({ day, value: worth / top })),
      // An age that had nothing in the range has no band in it, as in the core.
      bands: (JSON.parse(years) as number[])
        .map((years, band) => ({
          years,
          values: points.map(({ worth, parts }) => ((parts[band] ?? 0) / 1000) * (worth / top)),
        }))
        .filter(({ values }) => values.some((value) => value > 0)),
      // What had been invested when the range begins counts from its first day.
      steps: changes
        .filter((_, index) => (changes[index + 1]?.day ?? to + 1) > from)
        .map(({ day, against }) => ({ day: Math.max(day, from), against: against / top })),
    };
    const point = (index: number): ChartDay => {
      const found = points[index];
      if (!found) throw new Error(`the chart has no day ${index}`);
      return found;
    };
    return {
      shape,
      words,
      day: (index: number) => String(point(index).day),
      say(index: number): string {
        const aloud = sentence('aloud');
        fillPlaces(aloud, wordsOf(point(index)).fill);
        return aloud.textContent ?? '';
      },
      /** The sentence of one day with its words: the page's own element, filled anew for each. */
      said(index: number): Said & { sentence: Element } {
        const { day } = point(index);
        const { say, fill } = wordsOf(point(index));
        const words = sentence(say);
        fillPlaces(words, fill);
        return { sentence: words, fill, day };
      },
    };
  });
}

function startChart(data: HTMLTemplateElement): void {
  const box = data.previousElementSibling;
  const root = box?.querySelector<HTMLElement>('[data-slot="worth-chart"]');
  const place = data.parentElement?.querySelector<HTMLElement>('[data-readout]');
  const row = data.nextElementSibling;
  if (!root || !place || !(row instanceof HTMLElement)) throw new Error('the page has no chart for its data');
  const readout = startReadout(place, 'day', () => drawn.rest());
  // Each range says its own days: its first one is another day than the whole record's.
  const [all, ...shorter] = readChartData(data).map(({ said, ...given }) => ({
    ...given,
    show: (index: number | null) => readout(index === null ? null : said(index)),
  }));
  if (!all) throw new Error('the page has no range for its chart');
  const drawn = scriptWorth(root, all);
  // No more a picture: inside is a slider of the same name, which a box with this role would hide.
  for (const name of ['role', 'aria-label']) box?.removeAttribute(name);
  startRanges(row, (place) => {
    // By itself the chart keeps its day where two ranges begin on the same one.
    drawn.rest();
    drawn.change(shorter[place - 1] ?? all);
  });
}

/** Starts each chart in a task of its own. A sample stays on its one day, so no later day counts anything here. */
export function startCharts(): CountTo {
  for (const data of document.querySelectorAll<HTMLTemplateElement>('template[data-chart]'))
    setTimeout(() => startChart(data));
  return () => {};
}
