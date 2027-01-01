import { localesFor } from '@proofofcalm/app/lib/i18n';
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
import { answerLines } from './answer-lines';

// How old one purchase is: the age in words on a field in the shade of that age, and its band from close by at the foot.

type AnswerProps = {
  language: PageLanguage;
  /** The day of the purchase, not after `today`. */
  date: CalendarDate;
  today: CalendarDate;
};

export function Answer({ language, date, today }: AnswerProps) {
  const t = siteTranslator('landing', language);
  const worth = appTranslator('worth', language);
  const age = ageOn(date, today);
  const lines = answerLines(date, today, (held) => ageText(worth, held));
  // Every place of the answer is here whatever the age, and `hidden` where it has nothing to say: a script fills them
  // again for another day (islands/landing-answer.ts).
  const first = (words: ReactNode) => (
    <span className={lines.first.className} data-answer="first">
      {words}
    </span>
  );
  const second = (words: ReactNode) => (
    <span
      className="mt-3.25 block whitespace-nowrap font-semibold text-[length:min(2.125rem,14cqi)] leading-[1.1] tracking-[-0.02em] min-[56.25rem]:text-[length:min(2.5rem,14cqi)]"
      data-answer="second"
      hidden={lines.second.hidden}
    >
      {words}
    </span>
  );
  // The two lines stand one under the other; what joins them in a sentence is for who hears them.
  const joined = (words: ReactNode) => (
    <span className="sr-only" data-answer="joined" hidden={lines.joined.hidden}>
      {words}
    </span>
  );
  const bought = t('date.bought', { day: '' });
  return (
    <div
      data-bought={date}
      data-locale={localesFor(language, null).ui}
      className={cn(
        ageShade(age.years).field,
        'flex min-h-75 flex-col [print-color-adjust:exact] min-[56.25rem]:min-h-82.5 print:break-inside-avoid',
      )}
    >
      <div className="@container flex-1 px-pad pt-5.5 min-[56.25rem]:@min-[49rem]/page:px-8 print:px-5">
        <p className="text-[length:1.125rem] leading-6.5">
          <span data-answer="held" hidden={lines.held.hidden}>
            {t('date.heldFor')}
          </span>
          <span data-answer="boughtOver" hidden={lines.boughtOver.hidden}>
            {bought}
          </span>
        </p>
        <p className="mt-0.5 font-serif">
          {t.rich('date.age', {
            first: lines.first.textContent,
            second: lines.second.textContent,
            big: first,
            heard: joined,
            small: second,
          })}
        </p>
        <p className={lines.foot.className} data-answer="foot">
          <span data-answer="boughtUnder" hidden={lines.boughtUnder.hidden}>
            {bought}
          </span>
          <span data-answer="day">{unbroken(longDate(language)(date))}</span>
        </p>
      </div>
      <AgeRuler age={age} />
    </div>
  );
}
