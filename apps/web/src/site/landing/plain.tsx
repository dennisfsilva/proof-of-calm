import { createAxisDateFormatter } from '@proofofcalm/app/features/record/site/island';
import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { sampleRows } from '@proofofcalm/app/lib/sample';
import { ageText } from '@proofofcalm/app/lib/worth';
import { ageOn, type CalendarDate } from '@proofofcalm/core';
import { AgeBand } from '@proofofcalm/ui/components/age-band';
import { Row } from '@proofofcalm/ui/components/row';
import { exactYears } from '@proofofcalm/ui/lib/band-geometry';
import type { ReactNode } from 'react';
import { appTranslator } from '../../../lib/app-messages';
import { type PageLanguage, pageLink } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { LINKS } from '../long-text';
import { together } from '../page';
import { PLUS_PRICE } from '../pricing';
import type { PartProps } from './hard-day';
import { Part } from './part';

/** Six days of the sample `elevenYears`, one in every second year, each with one purchase. The line over them says six. */
const DAYS = ['2015-11-23', '2017-12-08', '2019-12-15', '2021-12-15', '2023-12-15', '2025-12-15'];

/**
 * Where the part stands beside itself on a wide page: the purchases under the heading, the answers two by two in the
 * second column. The first row is as high as the heading. The first two answers stand over it and the next row, which
 * takes what they have over the heading, and the purchases end in the last row, which takes what they have over the rest:
 * so neither column ever pushes the other.
 */
const ROWS = 'min-[56.25rem]:@min-[49rem]/page:grid-rows-[repeat(4,auto)]';
/** An answer: half of the second column, without the 3rem between the two. */
const ANSWER =
  'wrap-break-word px-pad print:break-inside-avoid min-[56.25rem]:@min-[49rem]/page:col-start-2 min-[56.25rem]:@min-[49rem]/page:w-[calc(50%-1.5rem)] min-[56.25rem]:@min-[49rem]/page:px-0';
const WILL = {
  keep: 'pt-4.5 min-[56.25rem]:@min-[49rem]/page:row-span-2 min-[56.25rem]:@min-[49rem]/page:row-start-1 min-[56.25rem]:@min-[49rem]/page:pt-2 min-[56.25rem]:@min-[49rem]/page:pb-9',
  read: 'pt-5 min-[56.25rem]:@min-[49rem]/page:row-span-2 min-[56.25rem]:@min-[49rem]/page:row-start-1 min-[56.25rem]:@min-[49rem]/page:justify-self-end min-[56.25rem]:@min-[49rem]/page:pt-2 min-[56.25rem]:@min-[49rem]/page:pb-9',
  leave: 'pt-6 min-[56.25rem]:@min-[49rem]/page:row-start-3 min-[56.25rem]:@min-[49rem]/page:pt-0',
  cost: 'pt-6 min-[56.25rem]:@min-[49rem]/page:row-start-3 min-[56.25rem]:@min-[49rem]/page:justify-self-end min-[56.25rem]:@min-[49rem]/page:pt-0',
};

/** Six purchases of the sample, the oldest first, each with its age on `today`, its day and what was paid. */
function Ages({ language, today }: { language: PageLanguage; today: CalendarDate }) {
  const worth = appTranslator('worth', language);
  const locales = localesFor(language, null);
  const format = createFormatters(locales.numbers, locales.ui);
  const day = createAxisDateFormatter(locales.ui);
  const rows = sampleRows('elevenYears');
  const purchases = DAYS.map((on) => {
    const bought = rows.find(({ kind, date }) => kind === 'buy' && date === on);
    if (!bought?.amount) throw new Error(`the sample has no purchase with a cost on ${on}`);
    return { date: bought.date, paid: bought.amount, age: ageOn(bought.date, today) };
  });
  const longest = Math.max(...purchases.map(({ age }) => exactYears(age)));
  return (
    <ul
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes it from a list without markers
      role="list"
      aria-labelledby="plain-purchases plain-sample"
    >
      {purchases.map(({ date, paid, age }) => (
        <Row
          key={date}
          lead={<AgeBand age={age} longest={longest} />}
          title={<span data-since={date}>{ageText(worth, age)}</span>}
          under={day(date)}
          value={format.money(paid, 'EUR')}
          className="print:break-inside-avoid"
        />
      ))}
    </ul>
  );
}

/** What the app will keep, read, leave out and cost, beside six purchases of a sample (docs/UX.md §3). */
export function WhatItDoes({ language, data }: PartProps) {
  const t = siteTranslator('landing', language);
  const locales = localesFor(language, null);
  const price = createFormatters(locales.numbers, locales.ui).money(PLUS_PRICE, 'EUR', { decimals: 0 });
  const pricing = pageLink('pricing', language);
  // A target of 44 px on a line of text, which keeps its place.
  const link = (words: ReactNode) =>
    pricing && (
      <a href={pricing} className="-my-2.75 inline-block py-2.75">
        {words}
      </a>
    );
  const answer = (name: keyof typeof WILL) => (
    <div className={`${LINKS} ${ANSWER} ${WILL[name]}`}>
      <h3 className="text-balance text-[length:min(1.25rem,9vw)] leading-tight min-[56.25rem]:text-[length:min(1.375rem,9vw)] print:break-after-avoid">
        {t(`plain.${name}.title`)}
      </h3>
      <p className="mt-1.25 text-pretty">{t.rich(`plain.${name}.text`, { price, nw: together, link })}</p>
    </div>
  );
  return (
    <Part id="h-plain" title={t.rich('plain.title', { br: () => <br /> })} rows={ROWS}>
      {answer('keep')}
      <div className="px-pad pt-6 print:break-inside-avoid min-[56.25rem]:@min-[49rem]/page:col-start-1 min-[56.25rem]:@min-[49rem]/page:row-span-3 min-[56.25rem]:@min-[49rem]/page:row-start-2 min-[56.25rem]:@min-[49rem]/page:pt-6.5 min-[56.25rem]:@min-[49rem]/page:pr-[clamp(1.25rem,8cqi-3.25rem,3rem)]">
        <p id="plain-purchases" className="wrap-break-word text-balance font-semibold text-[length:1rem] leading-5.5">
          {t('plain.purchases')}
        </p>
        <p id="plain-sample" className="wrap-break-word text-ink-2 text-small">
          {siteTranslator('pricing', language)('sheet.sample')}
        </p>
        <Ages language={language} today={data.today} />
      </div>
      {answer('read')}
      {answer('leave')}
      {answer('cost')}
    </Part>
  );
}
