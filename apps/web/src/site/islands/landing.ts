// The landing page's island (docs/UX.md §3; ADR-0045 Deviations of 2027-01-01): it only starts the modules beside it,
// one for each part of the page that moves, a line each in `parts`. The page is whole without it, and its words are all
// the page's own. The day is read once, here, and handed to every part, so the page never speaks of two days.
import { startAnswer } from './landing-answer';
import { pageToday, readAgeWords, startAges } from './landing-today';

const today = pageToday();

const parts: readonly (() => void)[] = [
  () => startAges(today, readAgeWords(document)),
  () => startAnswer(today, readAgeWords(document)),
];

// A task for each, so the browser can answer the reader between two of them and a part that fails stops no other.
for (const start of parts) setTimeout(start);
