import {
  addDays,
  type CalendarDate,
  dateParts,
  daysBetween,
  type Money,
  type WorthDay,
  type WorthRange,
  worthDrawing,
  worthView,
} from '@proofofcalm/core';
import { date, money } from '@proofofcalm/core/testing';
import { describe, expect, it } from 'vitest';
import { chartWords, dayText } from '.';
import { LANGUAGES, plain, WORDS } from './words.testing';

const TODAY = date('2026-12-31');

/** A record worth 8,300.10 euros on `peak` and 4,000 on its other days, for which 6,095.14 was paid on the first. */
function drawingOf(first: CalendarDate, peak: CalendarDate, range: WorthRange = 'all', today = TODAY) {
  const against = '6095.14' as Money;
  const days = Array.from({ length: daysBetween(first, today) + 1 }, (_, at): WorthDay => {
    const on = addDays(first, at);
    return { date: on, value: money(on === peak ? '8300.1' : '4000'), against, difference: null, moved: at === 0 };
  });
  const worth = { days, later: [], steps: [{ date: first, against }] };
  const drawing = worthDrawing(worthView(worth, range, first, today), [], today, 2);
  if (!drawing) throw new Error('No point');
  return drawing;
}

const wordsOf = (
  lang: (typeof LANGUAGES)[number],
  drawing: ReturnType<typeof drawingOf>,
  begins: CalendarDate | null = null,
) => {
  const words = chartWords(WORDS[lang].t, WORDS[lang].format, drawing, begins);
  const { start } = words.dates;
  return {
    name: words.name,
    highest: words.highest && plain(words.highest.text),
    lines: words.lines.map(({ text }) => plain(text)),
    dates: words.dates.all.map(({ text }) => plain(text)),
    start: start && plain(start),
  };
};

describe('chartWords', () => {
  it('names days on the axis of three weeks', () => {
    const drawing = drawingOf(date('2026-12-10'), date('2026-12-20'));
    const [en, pt] = LANGUAGES.map((lang) => wordsOf(lang, drawing, date('2026-12-10')));
    expect(en).toMatchObject({ name: 'Invested', highest: 'Highest, 20 Dec 2026', start: 'Dec 2026' });
    expect(pt).toMatchObject({ name: 'Investido', highest: 'Máximo, 20 dez. 2026', start: 'dez. 2026' });
    expect(en?.dates).toContain('21 Dec');
    expect(pt?.dates).toContain('21 dez.');
  });
  it('names months on the axis of a year, with the year in January', () => {
    const drawing = drawingOf(date('2025-11-20'), date('2026-02-06'));
    expect(drawing.dates.kind).toBe('month');
    expect(wordsOf('en', drawing).dates.slice(0, 4)).toEqual(['Dec', 'Jan 2026', 'Feb', 'Mar']);
    expect(wordsOf('pt', drawing).dates.slice(0, 4)).toEqual(['dez.', 'jan. 2026', 'fev.', 'mar.']);
  });
  it('writes a month alone as in a day, over three years', () => {
    const drawing = drawingOf(date('2024-01-05'), date('2025-08-13'));
    const [en, pt] = LANGUAGES.map((lang) => wordsOf(lang, drawing, date('2024-01-05')));
    expect(en).toMatchObject({ highest: 'Highest, 13 Aug 2025', start: 'Jan 2024' });
    expect(pt).toMatchObject({ highest: 'Máximo, 13 ago. 2025', start: 'jan. 2024' });
  });
  it('names years on the axis of eleven', () => {
    const drawing = drawingOf(date('2015-12-15'), date('2025-08-13'));
    expect(drawing.dates.kind).toBe('year');
    for (const lang of LANGUAGES) {
      const { dates } = wordsOf(lang, drawing);
      expect(dates).toEqual(drawing.dates.all.map((each) => String(dateParts(each.date).year)));
      expect(dates).toContain('2025');
    }
    expect(LANGUAGES.map((lang) => wordsOf(lang, drawing, date('2015-12-15')).start)).toEqual([
      'Dec 2015',
      'dez. 2015',
    ]);
  });
  it('says where the record begins only over all of it', () => {
    const drawing = drawingOf(date('2015-12-15'), date('2025-08-13'), '3y');
    expect(chartWords(WORDS.en.t, WORDS.en.format, drawing, null).dates).not.toHaveProperty('start');
  });
  it.each([
    ['2027-01-01', 'Jan 2027', 'jan. 2027'],
    ['2026-03-01', 'Mar 2026', 'mar. 2026'],
  ])('begins a record of today, %s, in its own month', (day, en, pt) => {
    const today = date(day);
    const drawing = drawingOf(today, today, 'all', today);
    expect(LANGUAGES.map((lang) => wordsOf(lang, drawing, today).start)).toEqual([en, pt]);
  });
  it('writes the euros without cents, and every place as the drawing has it', () => {
    const drawing = drawingOf(date('2024-01-05'), date('2025-08-13'));
    const { lines, highest, dates } = chartWords(WORDS.en.t, WORDS.en.format, drawing, null);
    expect(lines.map(({ at }) => at)).toEqual(drawing.lines.map(({ at }) => at));
    expect(highest?.at).toBe(drawing.highest?.at);
    expect(dates.steps).toBe(drawing.dates.steps);
    expect(dates.all.map(({ day, place }) => [day, place])).toEqual(
      drawing.dates.all.map(({ day, place }) => [day, place]),
    );
    expect(wordsOf('en', drawing).lines).toEqual(['€5,000', '€10,000']);
    expect(wordsOf('pt', drawing).lines).toEqual(['5000 €', '10 000 €']);
  });
  it('says no highest day of a record that was never worth anything', () => {
    const drawing = { ...drawingOf(date('2024-01-05'), date('2025-08-13')), highest: null };
    expect(wordsOf('en', drawing).highest).toBeNull();
  });
});

describe('dayText', () => {
  const point = { date: date('2020-03-13'), value: money('8300.1'), against: money('6095.14') };
  it.each([
    ['en', '13 March 2020', '€8,300.10', '€6,095.14', '13 March 2020. Invested €6,095.14. Value €8,300.10.'],
    [
      'pt',
      '13 de março de 2020',
      '8300,10 €',
      '6095,14 €',
      '13 de março de 2020. Investido 6095,14 €. Valor 8300,10 €.',
    ],
  ] as const)('says a day with its cents in %s', (lang, day, worth, against, spoken) => {
    const text = dayText(WORDS[lang].t, WORDS[lang].format, point);
    expect(Object.fromEntries(Object.entries(text).map(([key, value]) => [key, plain(value)]))).toEqual({
      day,
      worth,
      against,
      spoken,
    });
  });
});
