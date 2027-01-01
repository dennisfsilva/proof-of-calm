import { type Age, ageOn, type CalendarDate } from '@proofofcalm/core';
import { ageShade } from '@proofofcalm/ui/lib/age-shade';

// What changes in the answer to a date (answer.tsx), by the name of its place there: the server renders it and the
// page's script writes the same (islands/landing-answer.ts), so it holds no React and no words.

/**
 * The large line by its number of letters, from "hoje" to "11 months": the size of an age, or so much of the field that
 * the line fills nine tenths of it at most. Written out, since Tailwind finds a class only by its whole name.
 */
const LARGE: Readonly<Record<number, string>> = {
  4: 'text-[length:min(var(--type-age),36cqi)]',
  5: 'text-[length:min(var(--type-age),31.2cqi)]',
  6: 'text-[length:min(var(--type-age),26cqi)]',
  7: 'text-[length:min(var(--type-age),22.2cqi)]',
  8: 'text-[length:min(var(--type-age),19.5cqi)]',
};
const LARGEST = 'text-[length:min(var(--type-age),17.3cqi)]';

/**
 * The least height of the answer, and of the sentence in its place: it holds one line and two, so no date moves what
 * stands under it. On a page of 18.5 to 20.5 rem a long day takes a second row («Compra de 30 de novembro de 2021»).
 */
export const LEAST = 'min-h-77 @min-[18.5rem]/page:@max-[20.5rem]/page:min-h-82.5 min-[56.25rem]:min-h-82.5';

/** The properties of an element that change with the date, each under its own name. */
export type AnswerPart = { readonly className?: string; readonly hidden?: boolean; readonly textContent?: string };

/**
 * Years and months stand on two lines, and any other age on one. `date` is not after `today`; of a purchase made that
 * day the lines over and under the age say something else, so each has both its words, one of them `hidden`.
 */
export function answerLines(date: CalendarDate, today: CalendarDate, say: (age: Age) => string) {
  const age = ageOn(date, today);
  const now = age.total === 0;
  const both = age.years > 0 && age.months > 0;
  const first = say(both ? { ...age, months: 0, days: 0 } : age);
  return {
    field: {
      className: `${ageShade(age.years).field} ${LEAST} flex grow flex-col [print-color-adjust:exact] print:break-inside-avoid`,
    },
    held: { hidden: now },
    made: { hidden: !now },
    first: {
      className: `-ml-[0.035em] block whitespace-nowrap font-strong leading-[0.98] tracking-[-0.038em] ${LARGE[first.length] ?? LARGEST}`,
      textContent: first,
    },
    joined: { hidden: !both },
    second: { hidden: !both, textContent: both ? say({ ...age, years: 0, days: 0 }) : '' },
    foot: { className: `text-[length:1.125rem] leading-6.5 ${both ? 'mt-3 min-[56.25rem]:mt-4' : 'mt-8.5'}` },
    bought: { hidden: now },
  } satisfies Record<string, AnswerPart>;
}
