import { useTranslations } from 'use-intl';
import { percent } from './long-view';

// The record page's long view (docs/DOMAIN.md §3.14; ADR-0022): the money put in and what the units bought were worth,
// on one axis from zero, prerendered empty and hidden. The page's script sets the paths, the dot and the ticks, and
// fills the gap sentence and the data line from the templates here, so every word is the page's own. The svg is
// hidden from screen readers: the gap sentence says what the figure shows.

/** The plot inside the viewBox: the left margin holds the money ticks, the bottom one the first and last day. */
const PLOT = { left: 72, top: 8, width: 280, height: 160 };
const VIEW = { width: 360, height: 196 };
const Y_SLOTS = 6;
const TICK = 'nums text-12 fill-ink-2';
const HIDDEN = { hidden: true };

const slot = (name: string) => () => <span data-slot={name} className="nums" />;

export function RecordChart() {
  const t = useTranslations('record.page');
  const gap = { worth: slot('worth'), date: slot('date'), amount: slot('amount'), putIn: slot('putIn') };
  return (
    <figure hidden data-chart="" className="flex flex-col gap-stack-xs">
      <div className="relative w-full max-w-md">
        <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden="true" className="block w-full">
          <g
            transform={`translate(${PLOT.left} ${PLOT.top})`}
            data-plot=""
            data-width={PLOT.width}
            data-height={PLOT.height}
          >
            <path
              data-put-in=""
              d=""
              fill="none"
              strokeWidth={2}
              strokeDasharray="4 4"
              strokeLinejoin="round"
              className="stroke-ink-2"
            />
            <path
              data-worth=""
              d=""
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              className="stroke-ink"
            />
          </g>
        </svg>
        {/* ADR-0022's 12 px ticks and 8 px marker at every width: an svg with no viewBox laid over the plot, so its text
          and dot keep their size while the lines scale; the script places them in percent of the viewBox. */}
        <svg
          aria-hidden="true"
          data-labels=""
          data-left={PLOT.left}
          data-top={PLOT.top}
          data-view-width={VIEW.width}
          data-view-height={VIEW.height}
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          {/* React's SVG props have no `hidden`; the script toggles the attribute, which preflight's [hidden] rule hides. */}
          <circle data-worth-dot="" {...HIDDEN} r={4} className="fill-ink" />
          {Array.from({ length: Y_SLOTS }, (_, at) => (
            <text
              key={at}
              data-y-tick=""
              x={percent(PLOT.left - 8, VIEW.width)}
              textAnchor="end"
              dominantBaseline="middle"
              className={TICK}
            />
          ))}
          <text
            data-x-tick=""
            y={percent(PLOT.top + PLOT.height + 20, VIEW.height)}
            textAnchor="start"
            className={TICK}
          />
          <text
            data-x-tick=""
            y={percent(PLOT.top + PLOT.height + 20, VIEW.height)}
            textAnchor="end"
            className={TICK}
          />
        </svg>
      </div>
      <ul className="flex flex-wrap gap-x-target-gap text-13 text-ink-2">
        <li data-legend="put-in" className="flex items-center gap-2">
          <span aria-hidden="true" className="w-4 border-ink-2 border-t-2 border-dashed" />
          {t('chart.putIn')}
        </li>
        <li hidden data-legend="worth" className="flex items-center gap-2">
          <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-ink" />
          {t('chart.worth')}
        </li>
      </ul>
      <figcaption className="flex flex-col gap-stack-xs">
        <p data-gap-line="" className="text-16">
          <template data-gap="above">{t.rich('chart.above', gap)}</template>
          <template data-gap="below">{t.rich('chart.below', gap)}</template>
          <template data-gap="even">{t.rich('chart.even', gap)}</template>
          <template data-gap="noUnits">{t('chart.noUnits')}</template>
          <template data-gap="noCloses">{t.rich('chart.noCloses', { last: slot('last') })}</template>
          <template data-gap="noClosesOf">
            {t.rich('chart.noClosesOf', { coins: slot('coins'), last: slot('last') })}
          </template>
          <template data-gap="noClosesNone">{t('chart.noClosesNone')}</template>
        </p>
        {/* LEGAL §4's data line with §9's past-performance sentence as its second, in one element with no link: the
            credit for the days drawn, with its FX part after the dates (packages/data/DATA-LICENSE.md, Credit). */}
        <p hidden data-chart-data="" className="text-13 text-ink-2">
          {t.rich('chart.data', { source: slot('source'), first: slot('first'), last: slot('last'), fx: slot('fx') })}
        </p>
        {/* DATA-LICENSE's line naming the drawn coins whose closes are Kraken's US dollar closes at the ECB's rate. */}
        <p hidden data-chart-usd="" className="text-13 text-ink-2">
          {t.rich('chart.usd', { coins: slot('coins') })}
        </p>
      </figcaption>
      {/* The data line's source, chosen by the days the chart draws (packages/data/DATA-LICENSE.md, Credit). */}
      <template data-source="mean">{t('credit.mean')}</template>
      <template data-source="kraken">{t('credit.kraken')}</template>
      <template data-source="mixed">{t('credit.mixed')}</template>
      <template data-source-fx="">{t('credit.fx')}</template>
    </figure>
  );
}
