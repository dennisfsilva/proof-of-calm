import { type CalendarDate, parseCalendarDate } from '@proofofcalm/core';
import { RulesSchema, ruleLines } from '../landing/rule-lines';
import { found, inWords, roomOf } from './landing-answer';

// Portugal's rule under the answer to one date (docs/UX.md §3). Its words are the page's: of the two lines on the day one
// is hidden, and so is the note on the leap year where there is none.

/** Counts the rule to a purchase of `date`. A page without the rule has nothing to count. */
export function showRule(date: CalendarDate, today: CalendarDate): void {
  const rule = document.querySelector<HTMLElement>('[data-rule]');
  if (rule === null) return;
  const { from, past, ahead, leap } = ruleLines(date, today, RulesSchema.parse(JSON.parse(rule.dataset.rule ?? '')));
  const line = found('[data-rule-day]', rule);
  const before = parseCalendarDate(line.dataset.ruleDay ?? '');
  const hold = roomOf(line);
  let changes = false;
  for (const [name, here] of Object.entries({ past, ahead })) {
    const words = found(`[data-rule-line="${name}"]`, line);
    changes ||= words.hidden === here;
    words.hidden = !here;
    // The day stands in the last of the boxes that keep words on one line (`unbroken`), with the full stop after it.
    const box = words.querySelector('span:last-of-type');
    if (box && from !== null && before !== null && from !== before) {
      box.textContent = box.textContent.replace(inWords(before), inWords(from));
      changes = true;
    }
  }
  if (from !== null) line.dataset.ruleDay = from;
  if (changes) hold();
  const note = rule.querySelector<HTMLElement>('[data-rule-leap]');
  if (note === null) return;
  note.hidden = leap === null;
  if (leap !== null) note.textContent = note.textContent.replace(/\d{4}/, String(leap));
}
