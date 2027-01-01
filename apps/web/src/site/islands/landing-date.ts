import { type Age, type CalendarDate, parseCalendarDate } from '@proofofcalm/core';
import { found, inWords, roomOf, showAnswer } from './landing-answer';
import { showRule } from './landing-rule';
import type { CountTo } from './landing-today';

// The field for the reader's own date on the landing page (docs/UX.md §3). What is given in it stays in it: nothing here
// asks for anything, keeps anything or changes the address. Every word is the page's.

/** Long enough for the next digit of a date, and for no reader to wait for an answer. */
const PAUSE = 900;

type Judged = { kind: 'answer'; date: CalendarDate } | { kind: 'empty' | 'ahead' | 'before' };

/** What the field's value is. A year half typed is a real one under 1000, and so as good as no date. */
export function judge(value: string, min: CalendarDate, today: CalendarDate): Judged {
  const date = parseCalendarDate(value);
  if (date === null || date < '1000') return { kind: 'empty' };
  if (date > today) return { kind: 'ahead' };
  return date < min ? { kind: 'before' } : { kind: 'answer', date };
}

/** Shows the field and answers for each date given in it, `page`, the page's day, being the last one that has an answer. */
export function startDate(page: CalendarDate, say: (age: Age) => string): CountTo {
  let today = page;
  const [input, box, none] = [found<HTMLInputElement>('#tried'), found('[data-tried]'), found('#tried-none')];
  const [words, answer] = [found('#tried-words'), found('[data-bought]')];
  const room = found('[data-room]');
  const sentences = found<HTMLTemplateElement>('template[data-tried-none]').content;
  const min = parseCalendarDate(input.min);
  if (min === null) throw new Error('the field has no first day');
  const [example, described] = [input.defaultValue, input.getAttribute('aria-describedby') ?? ''];

  const mark = (name: string, value: string) => {
    if (input.getAttribute(name) !== value) input.setAttribute(name, value);
  };
  /** The value that is answered last, by its age or by a sentence. */
  let told = input.value;
  const tell = (value: string) => {
    told = value;
    const judged = judge(value, min, today);
    const right = judged.kind === 'answer';
    // The first call holds the room as it is; what has not changed is measured again when the fonts come (room.ts).
    const hold = roomOf(room);
    // On the screen the answer gives way, and the rule is unseen and unread in its room; on paper both stand.
    room.toggleAttribute('data-unanswered', !right);
    // A browser sends several events for one date, and a screen reader may read what is put in again, again.
    const sentence = right ? '' : found(`[data-none="${judged.kind}"]`, sentences).textContent;
    const changes = none.textContent !== sentence;
    if (changes) none.textContent = sentence;
    if (right) input.removeAttribute('aria-invalid');
    else mark('aria-invalid', 'true');
    mark('aria-describedby', right ? described : `${described} ${none.id}`);
    if (right) showAnswer(judged.date, today, say);
    const { bought = '' } = answer.dataset;
    showRule(bought as CalendarDate, today);
    // On paper, whose date is answered there.
    box.toggleAttribute('data-own', bought !== example);
    if (changes) hold();
  };

  let waiting: ReturnType<typeof setTimeout> | undefined;
  /** The last year in the field, which has no value while a part of its date is not there. */
  let year = input.value.slice(0, -6);
  /** Whether the field's next change is a digit's, and not an arrow's, the picker's or a wheel's. */
  let digit = false;
  /** Whether somebody is in the field. Between two parts of a date Chromium's `activeElement` is another for a moment. */
  let typing = false;
  const read = () => {
    const { value } = input;
    clearTimeout(waiting);
    const { kind } = judge(value, min, today);
    words.textContent = kind === 'empty' ? '' : inWords(value as CalendarDate);
    const its = value.slice(0, -6) || year;
    // Over a whole date each digit makes another one. With the last digit of its year a date is whole. The second event
    // of one digit finds the same year, and so lets nothing through that the first held back.
    const half = kind === 'empty' || (digit && its === year);
    year = its;
    if (typing && half) waiting = setTimeout(tell, PAUSE, value);
    else tell(value);
  };

  input.max = today;
  // What the page opens with is right already, unless the browser kept a date.
  read();
  typing = document.activeElement === input;
  // From here on a change is read out: the age, and the day the rule counts to.
  for (const place of [answer.firstElementChild, document.querySelector('[data-rule-day]')]) {
    place?.setAttribute('aria-live', 'polite');
    place?.setAttribute('aria-atomic', 'true');
  }
  input.addEventListener('keydown', ({ key }) => {
    digit = /^\d$/.test(key);
  });
  input.addEventListener('pointerdown', () => {
    digit = false;
  });
  // Chromium sends both at every digit, and an Apple phone only the one at some: neither says that a date is finished.
  for (const event of ['input', 'change']) input.addEventListener(event, read);
  input.addEventListener('focus', () => {
    typing = true;
  });
  input.addEventListener('blur', () => {
    typing = false;
    read();
  });
  box.toggleAttribute('data-ready', true);
  // What is answered is judged anew, and not a date that is half given.
  return (day) => {
    today = day;
    input.max = day;
    tell(told);
  };
}
