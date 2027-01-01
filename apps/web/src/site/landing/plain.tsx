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

/** Six days of the sample `elevenYears`, one in every second year, each with one purchase. */
const DAYS = ['2015-11-23', '2017-12-08', '2019-12-15', '2021-12-15', '2023-12-15', '2025-12-15'];
const WILL = ['keep', 'read', 'leave', 'cost'] as const;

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
      aria-labelledby="plain-sample"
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
  return (
    <Part id="h-plain" title={t.rich('plain.title', { br: () => <br /> })}>
      <div className="px-pad pt-4.5 print:break-inside-avoid min-[56.25rem]:@min-[49rem]/page:pt-6.5 min-[56.25rem]:@min-[49rem]/page:pr-[clamp(1.25rem,8cqi-3.25rem,3rem)]">
        <p id="plain-sample" className="wrap-break-word text-ink-2 text-small">
          {siteTranslator('pricing', language)('sheet.sample')}
        </p>
        <Ages language={language} today={data.today} />
      </div>
      <div
        className={`${LINKS} wrap-break-word grid gap-6 px-pad pt-5 min-[56.25rem]:@min-[49rem]/page:col-start-2 min-[56.25rem]:@min-[49rem]/page:row-span-2 min-[56.25rem]:@min-[49rem]/page:row-start-1 min-[56.25rem]:@min-[49rem]/page:grid-cols-2 min-[56.25rem]:@min-[49rem]/page:gap-x-12 min-[56.25rem]:@min-[49rem]/page:gap-y-9 min-[56.25rem]:@min-[49rem]/page:px-0 min-[56.25rem]:@min-[49rem]/page:pt-2`}
      >
        {WILL.map((name) => (
          <div key={name} className="print:break-inside-avoid">
            <h3 className="text-balance text-[length:min(1.25rem,9vw)] leading-tight min-[56.25rem]:text-[length:min(1.375rem,9vw)] print:break-after-avoid">
              {t(`plain.${name}.title`)}
            </h3>
            <p className="mt-1.25 text-pretty">{t.rich(`plain.${name}.text`, { price, nw: together, link })}</p>
          </div>
        ))}
      </div>
    </Part>
  );
}
