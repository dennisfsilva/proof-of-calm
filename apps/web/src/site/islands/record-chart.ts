// The record page's long view, drawn by its island (record.ts imports it, so it bundles into the record island; docs/
// DOMAIN.md §3.14; ADR-0022). It fills the prerendered figure (packages/app/src/features/record/site/chart.tsx) with
// attributes and text only: no markup is parsed and no style is set, so the hashed CSP holds. The closes come through
// the island's own map, so a coin's file is asked for once per page load while the request succeeds.
import {
  type CreditSentence,
  chartCredit,
  chartGeometry,
  type createFormatters,
  type firstEnding,
  gap,
  gapYields,
  noWorthReason,
  type PageRecord,
  percent,
  putInOn,
  putInSteps,
  tickDecimals,
  toPriceHistory,
  worthSeries,
} from '@proofofcalm/app/features/record/site/island';
import type { CalendarDate, CoinId, Decimal } from '@proofofcalm/core';
import type { Dataset } from '@proofofcalm/data';

type Fill = (template: HTMLTemplateElement | null, slots: Record<string, string>) => HTMLElement;
type Purchases = PageRecord['purchases'];
type Ending = ReturnType<typeof firstEnding>;

export type ChartParts = {
  readonly today: CalendarDate;
  readonly format: ReturnType<typeof createFormatters>;
  /** The x ticks' date (`createAxisDateFormatter`), kept out of `format`, which the app's bundles build too. */
  readonly axisDate: (date: CalendarDate) => string;
  readonly fill: Fill;
  readonly place: (holder: HTMLElement, ...filled: (Node | null)[]) => void;
  /** The coin's file from the island's map; null when the request failed, which the map then forgets. */
  readonly load: (coin: CoinId) => Promise<Dataset | null>;
  /** The coin's name as the page lists it. */
  readonly name: (coin: CoinId) => string;
};

/**
 * Returns the figure's drawing: called after every render, it draws the purchases given, and drops a stale draw. `sentence`
 * is the credit line's sentence (`creditSentence`), and `ending` the day the worth line stops on and the coins whose closes
 * end on it (`firstEnding`), which the no-closes line names unless the credit line names the same day (`gapYields`).
 */
export function recordChart(figure: HTMLElement, { today, format, axisDate, fill, place, load, name }: ChartParts) {
  const find = <T extends Element>(selector: string) => figure.querySelector(selector) as T;
  const all = (selector: string) => [...figure.querySelectorAll(selector)];
  const plot = find<SVGGElement>('[data-plot]');
  const view = { width: Number(plot.dataset.width), height: Number(plot.dataset.height) };
  const gapLine = find<HTMLElement>('[data-gap-line]');
  const dataLine = find<HTMLElement>('[data-chart-data]');
  const usdLine = find<HTMLElement>('[data-chart-usd]');
  const worthLegend = find<HTMLElement>('[data-legend="worth"]');
  const dot = find<SVGCircleElement>('[data-worth-dot]');
  // The labels' svg has no viewBox: a plot coordinate becomes a percent of the viewBox the lines are drawn in.
  const labels = find<SVGSVGElement>('[data-labels]').dataset;
  const across = (x: number) => percent(Number(labels.left) + x, Number(labels.viewWidth));
  const down = (y: number) => percent(Number(labels.top) + y, Number(labels.viewHeight));
  const money = (amount: Decimal) => format.money(amount, 'EUR');
  let drawing = 0;

  return async (purchases: Purchases, sentence: CreditSentence | null, ending: Ending) => {
    const run = ++drawing;
    figure.hidden = purchases.length === 0;
    if (purchases.length === 0) return;
    // A purchase without units leaves no worth line whatever the closes, so its record asks for no file.
    const priced = purchases.every((each) => each.units !== null);
    const loaded = priced ? await Promise.all([...new Set(purchases.map((each) => each.coin))].map(load)) : [];
    if (run !== drawing) return;
    const datasets = loaded.filter((each) => each !== null);
    const histories = new Map(datasets.map((each) => [each.coin, toPriceHistory(each)]));
    const steps = putInSteps(purchases);
    const series = worthSeries(purchases, histories, today);
    const shape = chartGeometry(steps, series, view);

    find('[data-put-in]').setAttribute('d', shape.putInPath);
    find('[data-worth]').setAttribute('d', shape.worthPath);
    dot.toggleAttribute('hidden', shape.worthDot === null);
    dot.setAttribute('cx', across(shape.worthDot?.x ?? 0));
    dot.setAttribute('cy', down(shape.worthDot?.y ?? 0));
    const decimals = tickDecimals(shape.yTicks);
    all('[data-y-tick]').forEach((text, at) => {
      const tick = shape.yTicks[at];
      text.textContent = tick ? format.money(tick.value, 'EUR', { decimals }) : '';
      text.setAttribute('y', down(tick?.y ?? 0));
    });
    // The two axis dates sit side by side and cannot wrap: the short month keeps pt-PT's apart at 125 % text. The
    // figcaption keeps the full dates.
    all('[data-x-tick]').forEach((text, at) => {
      const tick = shape.xTicks[at];
      text.textContent = tick ? axisDate(tick.date) : '';
      text.setAttribute('x', across(tick?.x ?? 0));
    });

    // The gap sentence and the data line show only while a worth line or dot is drawn; the US dollar line only while
    // the days drawn hold a converted close.
    const last = series?.at(-1);
    const credit = series && chartCredit(purchases, datasets, series);
    worthLegend.hidden = series === null;
    dataLine.hidden = series === null;
    usdLine.hidden = !credit?.fx;
    if (!series || !last || !credit) {
      const reason = noWorthReason(purchases, histories);
      const reasonSlots =
        ending === null ? {} : { last: format.date(ending.last), coins: format.list(ending.coins.map(name)) };
      // Every coin of the record is listed and ends on one day (`publishedEnd` names it): the line names that day alone.
      // Otherwise a longer-running coin's line can show an estimate from a later close, so it names the coins that end
      // first among those the page lists, never one day for them all.
      const shared = ending !== null && ending.coins.length === new Set(purchases.map((each) => each.coin)).size;
      const key = reason === 'noCloses' && ending !== null && !shared ? 'noClosesOf' : reason;
      // A file that could not be read names no reason: the next Write down asks for it again. The credit line names
      // the same end from the same index only when every coin shares it: then the no-closes line yields and the end is
      // said once; otherwise the no-closes line says the chart's own end, so it is never left unsaid.
      const silent = reason === 'notLoaded' || (key === 'noCloses' && gapYields(sentence, ending?.last ?? null));
      return place(gapLine, silent ? null : fill(find(`template[data-gap="${key}"]`), reasonSlots));
    }
    const putIn = putInOn(steps, last.date);
    const { kind, amount } = gap(putIn, last.value);
    const slots = {
      worth: money(last.value),
      date: format.date(last.date),
      amount: money(amount),
      putIn: money(putIn),
    };
    place(gapLine, fill(find(`template[data-gap="${kind}"]`), slots));
    const words = (selector: string) => find<HTMLTemplateElement>(selector).content.textContent ?? '';
    const lineSlots: Record<string, string> = {
      source: words(`template[data-source="${credit.kind}"]`),
      first: format.date(series[0]?.date ?? last.date),
      last: format.date(last.date),
      // DATA-LICENSE's Credit: the FX part follows the dates, so they never read as the span of the ECB's rates.
      fx: credit.fx ? words('template[data-source-fx]') : '',
      coins: format.list(credit.usd.map(name)),
    };
    for (const slot of figure.querySelectorAll<HTMLElement>(
      '[data-chart-data] [data-slot], [data-chart-usd] [data-slot]',
    ))
      slot.textContent = lineSlots[slot.dataset.slot ?? ''] ?? '';
  };
}
