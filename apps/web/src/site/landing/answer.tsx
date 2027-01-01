import { localesFor } from '@proofofcalm/app/lib/i18n';
import { ageText } from '@proofofcalm/app/lib/worth';
import { ageOn, type CalendarDate } from '@proofofcalm/core';
import { AgeRuler } from '@proofofcalm/ui/components/age-ruler';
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
  // Both lines are always here, the second `hidden` at need: islands/landing-answer.ts fills them for another day.
  const lines = answerLines(date, today, (held) => ageText(worth, held));
  const [first, second] = [lines.first.textContent, lines.second.textContent];
  // What stands before the day, and on the day itself alone, over "today".
  const bought = t('date.bought', { day: '' });
  const big = (words: ReactNode) => (
    <span className={lines.first.className} data-answer="first">
      {words}
    </span>
  );
  const small = (words: ReactNode) => (
    <span
      className="mt-3.25 block whitespace-nowrap font-semibold text-[length:min(2.125rem,14cqi)] leading-[1.1] tracking-[-0.02em] min-[56.25rem]:text-[length:min(2.5rem,14cqi)]"
      data-answer="second"
      hidden={lines.second.hidden}
    >
      {words}
    </span>
  );
  // The two lines stand one under the other; what joins them in a sentence is for who hears them.
  const heard = (words: ReactNode) => (
    <span className="sr-only" data-answer="joined" hidden={lines.joined.hidden}>
      {words}
    </span>
  );
  return (
    <div data-bought={date} data-locale={localesFor(language, null).ui} className={lines.field.className}>
      <div className="@container flex-1 px-pad pt-5.5 min-[56.25rem]:@min-[49rem]/page:px-8 print:px-5">
        <p className="text-[length:1.125rem] leading-6.5" data-answer="lead">
          <span data-answer="held" hidden={lines.held.hidden}>
            {t('date.heldFor')}
          </span>
          <span data-answer="made" hidden={lines.made.hidden}>
            {bought}
          </span>
        </p>
        <p className="mt-0.5 font-serif">{t.rich('date.age', { first, second, big, heard, small })}</p>
        <p className={lines.foot.className} data-answer="foot">
          <span data-answer="bought" hidden={lines.bought.hidden}>
            {bought}
          </span>
          <span data-answer="day">{unbroken(longDate(language)(date))}</span>
        </p>
      </div>
      <AgeRuler age={age} />
    </div>
  );
}
