import { ageText } from '@proofofcalm/app/lib/worth';
import { ageOn, type CalendarDate } from '@proofofcalm/core';
import { AgeRuler } from '@proofofcalm/ui/components/age-ruler';
import { ageShade } from '@proofofcalm/ui/lib/age-shade';
import { cn } from '@proofofcalm/ui/lib/utils';
import type { ReactNode } from 'react';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { longDate } from '../long-date';
import { unbroken } from '../long-text';

// How old one purchase is: the age in words on a field in the shade of that age, and its band from close by at the foot.

/**
 * The large line by its number of letters, from "1 day" to "11 months": the size of an age, or so much of the field that
 * the line fills nine tenths of it at most. Written out, since Tailwind finds a class only by its whole name.
 */
const LARGE: Readonly<Record<number, string>> = {
  5: 'text-[length:min(var(--type-age),31.2cqi)]',
  6: 'text-[length:min(var(--type-age),26cqi)]',
  7: 'text-[length:min(var(--type-age),22.2cqi)]',
  8: 'text-[length:min(var(--type-age),19.5cqi)]',
};
const LARGEST = 'text-[length:min(var(--type-age),17.3cqi)]';

type AnswerProps = {
  language: PageLanguage;
  /** The day of the purchase, before `today`. */
  date: CalendarDate;
  today: CalendarDate;
};

export function Answer({ language, date, today }: AnswerProps) {
  const t = siteTranslator('landing', language);
  const worth = appTranslator('worth', language);
  const age = ageOn(date, today);
  const both = age.years > 0 && age.months > 0;
  const first = ageText(worth, both ? { ...age, months: 0, days: 0 } : age);
  const big = (words: ReactNode) => (
    <span
      className={cn(
        '-ml-[0.035em] block whitespace-nowrap font-strong leading-[0.98] tracking-[-0.038em]',
        LARGE[first.length] ?? LARGEST,
      )}
    >
      {words}
    </span>
  );
  const small = (words: ReactNode) => (
    <span className="mt-3.25 block whitespace-nowrap font-semibold text-[length:min(2.125rem,14cqi)] leading-[1.1] tracking-[-0.02em] min-[56.25rem]:text-[length:min(2.5rem,14cqi)]">
      {words}
    </span>
  );
  // The two lines stand one under the other; what joins them in a sentence is for who hears them.
  const heard = (words: ReactNode) => <span className="sr-only">{words}</span>;
  return (
    <div
      className={cn(
        ageShade(age.years).field,
        'flex min-h-75 flex-col [print-color-adjust:exact] min-[56.25rem]:min-h-82.5 print:break-inside-avoid',
      )}
    >
      <div className="@container flex-1 px-pad pt-5.5 min-[56.25rem]:@min-[49rem]/page:px-8 print:px-5">
        <p className="text-[length:1.125rem] leading-6.5">{t('date.heldFor')}</p>
        <p className="mt-0.5 font-serif">
          {both
            ? t.rich('date.age', {
                first,
                second: ageText(worth, { ...age, years: 0, days: 0 }),
                big,
                heard,
                small,
              })
            : big(first)}
        </p>
        <p className={cn('text-[length:1.125rem] leading-6.5', both ? 'mt-3 min-[56.25rem]:mt-4' : 'mt-8.5')}>
          {unbroken(t('date.bought', { day: longDate(language)(date) }))}
        </p>
      </div>
      <AgeRuler age={age} />
    </div>
  );
}
