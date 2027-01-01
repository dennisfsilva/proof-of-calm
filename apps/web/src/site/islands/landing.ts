// The landing page's island (docs/UX.md §3; ADR-0045 Deviations of 2027-01-01): it starts one module for each part that
// moves. The page is whole without it and holds its words. The day is read once, here, so no two parts differ on it.
import { startAnswer } from './landing-answer';
import { startDate } from './landing-date';
import { startStrips } from './landing-strips';
import { pageToday, readAgeWords, startAges } from './landing-today';

const today = pageToday();

const parts: readonly (() => void)[] = [
  () => startAges(today, readAgeWords(document)),
  () => startStrips(today, readAgeWords(document)),
  () => startAnswer(today, readAgeWords(document)),
  () => startDate(today, readAgeWords(document)),
];

// A task for each, so the browser can answer the reader between two of them and a part that fails stops no other.
for (const start of parts) setTimeout(start);
