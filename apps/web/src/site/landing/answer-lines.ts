import { type Age, ageOn, type CalendarDate } from '@proofofcalm/core';
import { cn } from '@proofofcalm/ui/lib/utils';

// What changes in the answer to a date (answer.tsx), by the name of its place there: the server renders it and the
// page's script writes the same (islands/landing-answer.ts), so it holds no React and no words.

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

/** The properties of an element that change with the date, each under its own name. */
export type AnswerPart = { readonly className?: string; readonly hidden?: boolean; readonly textContent?: string };

/** Years and months stand on two lines, and any other age on one. `date` is not after `today`. */
export function answerLines(date: CalendarDate, today: CalendarDate, say: (age: Age) => string) {
  const age = ageOn(date, today);
  const bought = age.total === 0;
  const both = age.years > 0 && age.months > 0;
  const first = say(both ? { ...age, months: 0, days: 0 } : age);
  return {
    held: { hidden: bought },
    boughtOver: { hidden: !bought },
    first: {
      className: cn(
        '-ml-[0.035em] block whitespace-nowrap font-strong leading-[0.98] tracking-[-0.038em]',
        LARGE[first.length] ?? LARGEST,
      ),
      textContent: first,
    },
    joined: { hidden: !both },
    second: { hidden: !both, textContent: both ? say({ ...age, years: 0, days: 0 }) : '' },
    foot: { className: cn('text-[length:1.125rem] leading-6.5', both ? 'mt-3 min-[56.25rem]:mt-4' : 'mt-8.5') },
    boughtUnder: { hidden: bought },
  } satisfies Record<string, AnswerPart>;
}
