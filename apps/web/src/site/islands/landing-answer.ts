import { type Age, type CalendarDate, parseCalendarDate } from '@proofofcalm/core';
import { type AnswerPart, answerLines } from '../landing/answer-lines';
import { holdRoom } from './room';

// The answer to one date on the landing page (docs/UX.md §3). Its shade and its ruler stay as the build drew them.

const rooms = new WeakMap<HTMLElement, () => void>();

/** Says how old a purchase of `date`, which is before `today`, is on that day. What is right already is not touched. */
export function showAnswer(date: CalendarDate, today: CalendarDate, say: (age: Age) => string): void {
  const field = document.querySelector<HTMLElement>('[data-bought]');
  if (field === null) throw new Error('the page has no answer to a date');
  const textContent = new Date(date).toLocaleDateString(field.dataset.locale, { dateStyle: 'long', timeZone: 'UTC' });
  const parts: Record<string, AnswerPart> = { ...answerLines(date, today, say), day: { textContent } };
  const changes = Object.entries(parts).flatMap(([name, part]) => {
    // The day, written as the build writes it (long-date.ts), stands in the box that keeps it on one line (`unbroken`).
    const place = field.querySelector<HTMLElement>(`[data-answer="${name}"]${name === 'day' ? ' > span' : ''}`);
    if (place === null) throw new Error(`the answer has no place for: ${name}`);
    const right = Object.entries(part).every(([key, value]) => place[key as keyof AnswerPart] === value);
    return right ? [] : [() => Object.assign(place, part)];
  });
  if (changes.length === 0) return;
  const hold = rooms.get(field) ?? holdRoom(field);
  rooms.set(field, hold);
  for (const change of changes) change();
  hold();
}

/** Counts the answer of the page, which is for the example, to `today`. */
export function startAnswer(today: CalendarDate, say: (age: Age) => string): void {
  const date = parseCalendarDate(document.querySelector<HTMLElement>('[data-bought]')?.dataset.bought ?? '');
  if (date !== null) showAnswer(date, today, say);
}
