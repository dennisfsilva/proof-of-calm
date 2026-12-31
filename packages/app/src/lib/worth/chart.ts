import {
  addDays,
  type CalendarDate,
  dateParts,
  type WorthDay,
  type WorthDrawing,
  type WorthRange,
} from '@proofofcalm/core';
import type { WorthWords } from '@proofofcalm/ui/lib/worth-words';
import type { Formatters } from '../format';
import { createAxisDateFormatter } from '../format/axis-date';
import { euros, longDay, type WorthTranslator, wholeEuros } from './words';

/** The parts of "13 Aug 2025" and of «13 ago. 2025», which no-break spaces hold together. */
const SPACE = '\u00a0';

/**
 * The words in the chart of value over time. Only the whole record says on the axis where it begins, so a shorter range
 * is handed in.
 */
export function chartWords(
  t: WorthTranslator,
  format: Formatters,
  { shape, lines, highest, dates }: WorthDrawing,
  today: CalendarDate,
  range: WorthRange = 'all',
): WorthWords {
  const short = createAxisDateFormatter(format.locales.ui);
  const dayAndMonth = (date: CalendarDate) => short(date).split(SPACE).slice(0, 2).join(SPACE);
  const monthAndYear = (date: CalendarDate) => short(date).split(SPACE).slice(1).join(SPACE);
  const month = (date: CalendarDate) => short(date).split(SPACE)[1] ?? '';

  const nameOf = (date: CalendarDate) => {
    if (dates.kind === 'year') return String(dateParts(date).year);
    if (dates.kind === 'day') return dayAndMonth(date);
    return dateParts(date).month === 1 ? monthAndYear(date) : month(date);
  };
  return {
    name: t('chart.invested'),
    highest: highest && { at: highest.at, text: t('chart.highest', { day: short(highest.date) }) },
    lines: lines.map(({ at, amount }) => ({ at, text: wholeEuros(format, amount) })),
    dates: {
      all: dates.all.map(({ date, day, place }) => ({ day, place, text: nameOf(date) })),
      steps: dates.steps,
      ...(range === 'all' && { start: monthAndYear(addDays(today, shape.from - shape.to)) }),
    },
  };
}

/** One day of the chart: the parts for the eye, and the whole for a screen reader. */
export function dayText(
  t: WorthTranslator,
  format: Formatters,
  { date, value, against }: Pick<WorthDay, 'date' | 'value' | 'against'>,
): { readonly day: string; readonly worth: string; readonly against: string; readonly spoken: string } {
  const day = longDay(t, format, date);
  const [worth, paid] = [euros(format, value), euros(format, against)];
  return { day, worth, against: paid, spoken: t('chart.aloud', { day, worth, against: paid }) };
}
