import { BRAND } from '@proofofcalm/app/lib/brand';
import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { sampleRows } from '@proofofcalm/app/lib/sample';
import type { CalendarDate, Money } from '@proofofcalm/core';
import { type ReactNode, useId } from 'react';
import type { PageLanguage } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';
import { unbroken } from './long-text';

// The first page of a year as a document, beside its text on Pricing (docs/UX.md §3). It is made of the sample's own
// entries, which it says first, and every figure on it is read or counted from them.

/** The year of the sample that the document shows, and how many of its entries stand on a page. */
const YEAR = '2025';
const ENTRIES_A_PAGE = 7;

/** The last two of a row, the units and the euros, stand at the right under their names. In a narrow box, by the size of the page's text, the gaps close up and the table's text goes to the smallest size. */
const CELL =
  'whitespace-nowrap border-line pt-1.5 pr-3 pb-1.75 text-left last:pr-0 @max-[17rem]:pr-1.5 nth-last-[-n+2]:text-right [tbody_&]:border-t';

/** On a narrow page the title stays on one line from a phone of 360 px on, with room for a machine that draws letters wider; the Portuguese one is longer. */
const TITLE = { en: 'text-[length:min(1.4375rem,10vw)]', 'pt-PT': 'text-[length:min(1.25rem,10vw)]' } as const;

/** The sample's entries of the year. The document has no word for a transfer, on any of its pages. */
const entries = () =>
  sampleRows('threeYears')
    .filter(({ date }) => date.startsWith(`${YEAR}-`))
    .map(({ kind, date, coin, units, amount }) => {
      if (kind === 'move' || amount === null)
        throw new Error(`the sample has a transfer on ${date}, and the year as a document has no words for it`);
      return { kind, date, coin, units, amount };
    });

/** A day as people write it on paper: 17 Jan 2025, 17/01/2025 (docs/CONTENT-STYLE.md §4). */
const paperDate = (language: PageLanguage, short: (date: CalendarDate) => string) => {
  if (language !== 'pt-PT') return short;
  const digits = new Intl.DateTimeFormat(language, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return (date: CalendarDate) => digits.format(new Date(date));
};

export function YearDocument({ language }: { language: PageLanguage }): ReactNode {
  const t = siteTranslator('pricing', language);
  const locales = localesFor(language, null);
  const f = createFormatters(locales.numbers, locales.ui);
  // The column names the currency.
  const euros = (amount: Money) => f.money(amount, 'EUR').replace('€', '').trim();
  const day = paperDate(language, f.date);
  const rows = entries();
  const sales = rows.filter(({ kind }) => kind === 'sell').length;
  const purchases = rows.length - sales;
  const span = t('sheet.span', { purchases, bought: f.count(purchases), sales, sold: f.count(sales) });
  const title = useId();
  // The page runs no script, so the table's box cannot wait to measure that it scrolls: it always takes the focus
  // (docs/DESIGN.md §8), and its padding keeps the ring whole.
  const region = { tabIndex: 0, role: 'region', 'aria-labelledby': title };
  return (
    <div className="border border-line-2 bg-surface px-[min(1.25rem,6vw)] pt-6 pb-3.5 shadow-[0_10px_30px_color-mix(in_srgb,var(--scrim)_22%,transparent)] min-[56.25rem]:px-9 min-[56.25rem]:pt-8.5 min-[56.25rem]:pb-4.5 print:break-inside-avoid print:shadow-none">
      <p className="mb-2.5 font-semibold text-small">{t('sheet.sample')}</p>
      <p
        id={title}
        className={`font-serif font-strong leading-[1.2] tracking-[-0.016em] @min-[27rem]/page:text-[length:min(1.5rem,10vw)] ${TITLE[language]}`}
      >
        {unbroken(t('sheet.title', { year: YEAR }))}
      </p>
      <p className="text-pretty text-ink-2 text-small">{unbroken(span)}</p>
      <div
        {...region}
        className="@container -m-[calc(var(--focus-offset)+var(--focus-width))] overflow-x-auto p-[calc(var(--focus-offset)+var(--focus-width))]"
      >
        <table
          aria-labelledby={title}
          className="nums mt-3.5 w-full border-collapse text-[0.84375rem] @max-[17rem]:text-[0.8125rem]"
        >
          <thead>
            <tr>
              {[t('sheet.date'), t('sheet.entry'), t('sheet.units'), 'EUR'].map((name) => (
                <th key={name} scope="col" className={`${CELL} font-semibold text-ink-2`}>
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, ENTRIES_A_PAGE).map(({ kind, date, coin, units, amount }) => (
              <tr key={`${date} ${coin}`}>
                <td className={CELL}>
                  <time dateTime={date}>{day(date)}</time>
                </td>
                <td className={CELL}>{t(kind === 'sell' ? 'sheet.sold' : 'sheet.bought')}</td>
                <td className={CELL}>{f.units(units, coin, 6)}</td>
                <td className={CELL}>{euros(amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-6.5 text-fine text-ink-2">
        {`${BRAND.name} · `}
        <span className="whitespace-nowrap">
          {t('sheet.page', { page: f.count(1), pages: f.count(Math.ceil(rows.length / ENTRIES_A_PAGE)) })}
        </span>
      </p>
    </div>
  );
}
