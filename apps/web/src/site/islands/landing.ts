// The landing page's island (docs/UX.md §3; ADR-0045 Deviations of 2027-01-01): it starts one module for each part that
// moves. The page is whole without it and holds its words. The page's day is read here alone and moves for every part at
// once, so no two parts differ on it.
import { startAnswer } from './landing-answer';
import { startCharts } from './landing-charts';
import { startDate } from './landing-date';
import { startDay } from './landing-day';
import { startStrips } from './landing-strips';
import { pageToday, readAgeWords, startAges } from './landing-today';

let today = pageToday();

let words: ReturnType<typeof readAgeWords> | undefined;
/** Reads the page's words when a part first says an age, so one that says none starts without them. */
const say: NonNullable<typeof words> = (age) => {
  words ??= readAgeWords(document);
  return words(age);
};

/** Each counts its part to the day it is given, and gives back what counts it to a later one. */
const parts = [startAges, startStrips, startCharts, startAnswer, startDate, startDay];

// A listener for each part: one that fails is reported and stops no other.
const days = new EventTarget();
// A task for each, so the browser can answer the reader between two of them and a part that fails stops no other.
for (const start of parts)
  setTimeout(() => {
    const count = start(today, say);
    days.addEventListener('day', () => count(today));
  });

/** A page stays open for days. Its day never goes back, so a date that had an answer keeps one. */
const readDay = () => {
  const now = pageToday();
  if (now <= today) return;
  today = now;
  days.dispatchEvent(new Event('day'));
};
// Not before a print: the first strip is being drawn for the sheet then, and the day on paper is the day of its ages.
window.addEventListener('pageshow', readDay);
// On its way down to the field, which judges the date it is given on the page's day: a page in view passes midnight too.
for (const event of ['visibilitychange', 'input', 'change']) document.addEventListener(event, readDay, true);
