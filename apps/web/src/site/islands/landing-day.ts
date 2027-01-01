import type { CalendarDate } from '@proofofcalm/core';
import { found, inWords } from './landing-answer';
import type { CountTo } from './landing-today';

/** Writes the day the page counts to beside its address, which is read on paper alone (`frame.tsx`). */
export function startDay(today: CalendarDate): CountTo {
  const place = found('[data-page-day]');
  const write: CountTo = (today) => {
    place.textContent = inWords(today);
  };
  write(today);
  return write;
}
