import { type Age, ageOn, type CalendarDate, parseCalendarDate } from '@proofofcalm/core';
import { scriptRuler } from '@proofofcalm/ui/lib/script-ruler';
import { type AnswerPart, answerLines } from '../landing/answer-lines';
import type { CountTo } from './landing-today';
import { holdRoom } from './room';

// The answer to one date on the landing page (docs/UX.md §3), and the sentence that stands in its place for a date that
// has none (landing-date.ts): one room for both.

const rooms = new WeakMap<Element, () => void>();

/** The function that holds the room of a place, to call after each change; the first call for a place starts it. */
export function roomOf(place: HTMLElement): () => void {
  const hold = rooms.get(place) ?? holdRoom(place);
  rooms.set(place, hold);
  return hold;
}

/** The part of the page that `selector` finds. Without it the page lacks what its script was written for. */
export function found<T extends HTMLElement>(selector: string, root: ParentNode = document): T {
  const part = root.querySelector<T>(selector);
  if (part === null) throw new Error(`the page has no place for: ${selector}`);
  return part;
}

/** A day as the page writes it, in the language of the answer. */
export const inWords = (date: CalendarDate): string =>
  new Date(date).toLocaleDateString(found('[data-bought]').dataset.locale, { dateStyle: 'long', timeZone: 'UTC' });

/** Says how old a purchase of `date`, which is not after `today`, is on that day. A word that is right is not touched. */
export function showAnswer(date: CalendarDate, today: CalendarDate, say: (age: Age) => string): void {
  const field = found('[data-bought]');
  const parts: Record<string, AnswerPart> = {
    ...answerLines(date, today, say),
    day: { textContent: inWords(date) },
  };
  const changes = Object.entries(parts).flatMap(([name, part]) => {
    // The day, written as the build writes it (long-date.ts), stands in the box that keeps it on one line (`unbroken`).
    const place = name === 'field' ? field : found(`[data-answer="${name}"]${name === 'day' ? ' > span' : ''}`, field);
    const right = Object.entries(part).every(([key, value]) => place[key as keyof AnswerPart] === value);
    return right ? [] : [() => Object.assign(place, part)];
  });
  const ruler = found('[data-slot="age-ruler"]', field);
  if (changes.length > 0) {
    const hold = roomOf(found('[data-room]'));
    for (const change of changes) change();
    hold();
  }
  // Drawn for every day: its height is always the same, and a day more moves it within the same words.
  scriptRuler(ruler, ageOn(date, today));
  field.dataset.bought = date;
}

/** Counts the answer of the page, the example's until the reader gives a date, to `today`. */
export function startAnswer(today: CalendarDate, say: (age: Age) => string): CountTo {
  const count: CountTo = (today) => {
    const date = parseCalendarDate(document.querySelector<HTMLElement>('[data-bought]')?.dataset.bought ?? '');
    if (date !== null) showAnswer(date, today, say);
  };
  count(today);
  return count;
}
