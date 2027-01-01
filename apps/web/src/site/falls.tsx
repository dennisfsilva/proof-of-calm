import { createAxisDateFormatter } from '@proofofcalm/app/features/record/site/island';
import { BRAND } from '@proofofcalm/app/lib/brand';
import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { COINS, type CycleDrawdown } from '@proofofcalm/content';
import type { CalendarDate, Percent } from '@proofofcalm/core';
import { useId } from 'react';
import type { PageLanguage } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';

// The Risk page's dated falls (docs/LEGAL.md §5): the rows of the cycles file as a table that fits a phone, then the
// line that names who published the prices. The loader that checks the rows parses with zod, so no client entry imports
// this file.

// The steps follow the width of the table's box in rem, so they see a reader's larger text as they see a narrow phone:
// a window's width in px would leave the days cut at 125 %.
const HEAD = 'pb-2.75 font-semibold text-ink-2 text-small @max-[17.5rem]:text-fine';
const CELL = 'whitespace-nowrap border-t pt-2.25 pb-2.5';
const TEXT = 'pr-2.5 text-left @max-[20.75rem]:pr-1.5';
const FIGURE = 'pr-5.5 text-right @max-[20.75rem]:pr-3';
const LAST = 'text-left';

/** A row whose high and low come from two series names both (`rowPublisher` in the Learn module's falls-basis.ts). */
const JOINED_PUBLISHERS = / and /;

/** What the table reads of a row of the cycles file. */
type Fall = Pick<CycleDrawdown, 'coin' | 'fall' | 'high' | 'low' | 'basis' | 'publisher'>;

/** The publishers of the rows, each once and by name; "Mt. Gox" stays on one line. */
const publishersOf = (rows: readonly Fall[]) =>
  [...new Set(rows.flatMap(({ publisher }) => publisher.split(JOINED_PUBLISHERS)))]
    .sort((a, b) => a.localeCompare(b))
    .map((name) => name.replaceAll('. ', '.\u00a0'));

function coinName(id: string): string {
  const coin = COINS.find((each) => each.id === id);
  if (coin === undefined) throw new Error(`${id} is not in the coin catalogue`);
  return coin.name;
}

export type FallsTableProps = { rows: readonly Fall[]; language: PageLanguage };

/** One row per fall in the order passed. A coin's name is seen once, at its first row, and read at every row. */
export function FallsTable({ rows, language }: FallsTableProps) {
  const t = siteTranslator('legal', language);
  const locales = localesFor(language, null);
  const f = createFormatters(locales.numbers, locales.ui);
  // Two days stand side by side in a row, so they take the short month a chart's axis has: pt-PT's date is a long one.
  const day = createAxisDateFormatter(locales.ui);
  const caption = useId();
  // The page runs no script, so the table's box cannot wait to measure that it scrolls: it always takes the focus
  // (docs/DESIGN.md §8), and its padding keeps the ring whole. On paper the box gives its own room to the paragraph above.
  const region = { tabIndex: 0, role: 'region', 'aria-labelledby': caption };
  const close = rows.find(({ basis }) => basis === 'close');
  if (close !== undefined) {
    throw new Error(
      `the fall of ${close.coin} from ${close.high} is between daily closes, and the source line has no words for it`,
    );
  }
  const publishers = f.list(publishersOf(rows).map((name) => t('risk.falls.publisher', { name })));
  return (
    <>
      <div
        {...region}
        className="@container relative -m-[calc(var(--focus-offset)+var(--focus-width))] overflow-x-auto p-[calc(var(--focus-offset)+var(--focus-width))] print:mt-[calc(0.875rem-var(--focus-offset)-var(--focus-width))]"
      >
        <table className="nums mt-4 w-full border-collapse @max-[17.5rem]:text-fine @max-[20.75rem]:text-small text-body">
          <caption id={caption} className="sr-only">
            {t('risk.falls.caption')}
          </caption>
          <thead>
            <tr>
              <th scope="col" className={`${HEAD} ${TEXT}`}>
                {t('risk.falls.coin')}
              </th>
              <th scope="col" className={`${HEAD} ${FIGURE}`}>
                {t('risk.falls.fall')}
              </th>
              <th scope="col" className={`${HEAD} ${TEXT}`}>
                {t('risk.falls.high')}
              </th>
              <th scope="col" className={`${HEAD} ${LAST}`}>
                {t('risk.falls.low')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ coin, fall, high, low }, index) => {
              const again = rows[index - 1]?.coin === coin;
              const name = coinName(coin);
              return (
                <tr key={`${coin}-${high}`}>
                  <th
                    scope="row"
                    className={`${CELL} ${TEXT} font-strong ${again ? 'border-t-transparent' : 'border-t-line'}`}
                  >
                    {again ? <span className="sr-only">{name}</span> : name}
                  </th>
                  <td className={`${CELL} ${FIGURE} border-t-line font-strong`}>
                    {f.percent(fall as Percent, { decimals: 0 })}
                  </td>
                  <td className={`${CELL} ${TEXT} border-t-line`}>{day(high as CalendarDate)}</td>
                  <td className={`${CELL} ${LAST} border-t-line`}>{day(low as CalendarDate)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-ink-2 text-small">{t('risk.falls.source', { publishers, product: BRAND.name })}</p>
    </>
  );
}
