import { deviceTimeZone, todayIn } from '@proofofcalm/app/lib/adapters';
import { type Age, ageOn, type CalendarDate, parseCalendarDate } from '@proofofcalm/core';

// The day of the landing page and its ages on that day (docs/UX.md §3). Every word is the page's own.

/** The later of the day the page was built and the reader's: a page kept for months, or a clock that is behind. */
export function pageToday(): CalendarDate {
  const reader = todayIn(Date.now(), deviceTimeZone());
  const meta = document.querySelector<HTMLMetaElement>('meta[name="build-date"]');
  const built = parseCalendarDate(meta?.content ?? '');
  return built !== null && built > reader ? built : reader;
}

/** An age in the app's words, which the page holds (landing/age-words.tsx). Without all of them it throws. */
export function readAgeWords(root: ParentNode): (age: Age) => string {
  const words = root.querySelector<HTMLTemplateElement>('template[data-age-words]')?.content;
  const form = (name: string) => {
    const text = words?.querySelector(`[data-form="${name}"]`)?.textContent;
    if (!text) throw new Error(`the page has no words for an age: ${name}`);
    return text;
  };
  const counted = (unit: 'y' | 'm' | 'd') => {
    const [one, more] = [form(`${unit}1`), form(`${unit}2`)];
    return (count: number) => (count === 1 ? one : more.replace('2', String(count)));
  };
  const [inYears, inMonths, inDays] = [counted('y'), counted('m'), counted('d')];
  const [join, today] = [form('join'), form('d0')];
  return ({ years, months, days }) => {
    if (years > 0) return months > 0 ? inYears(years) + join + inMonths(months) : inYears(years);
    if (months > 0) return inMonths(months);
    return days > 0 ? inDays(days) : today;
  };
}

/** Counts a part of the page that has started to another day. */
export type CountTo = (today: CalendarDate) => void;

/** Counts every age the page marks with its purchase's day to `today`; one that is right already is not touched. */
export function startAges(today: CalendarDate, say: (age: Age) => string): CountTo {
  const count: CountTo = (today) => {
    for (const place of document.querySelectorAll<HTMLElement>('[data-since]')) {
      const date = parseCalendarDate(place.dataset.since ?? '');
      if (date === null) continue;
      const text = say(ageOn(date, today));
      if (place.textContent !== text) place.textContent = text;
    }
  };
  count(today);
  return count;
}
