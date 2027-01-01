import {
  type CalendarDate,
  type CoinId,
  dateParts,
  type FirstWeeks,
  type Money,
  minDate,
  monthKey,
} from '@proofofcalm/core';
import type { FirstWeeksDay, FirstWeeksProps } from '@proofofcalm/ui/components/first-weeks';
import type { Formatters } from '../format';
import { createAxisDateFormatter, createMonthNameFormatter } from '../format/axis-date';
import { capital, coinName, euros, type WorthTranslator } from './words';

/** The heading over the calendar of a record's first month, which touches two months at the most. */
export function weeksText(t: WorthTranslator, format: Formatters, first: CalendarDate, today: CalendarDate): string {
  const { ui } = format.locales;
  // As the calendar does (`firstWeeks`): a first purchase after today counts as today's.
  const from = minDate(first, today);
  const last = format.month(monthKey(today));
  if (monthKey(from) === monthKey(today)) return capital(last, ui);
  const oneYear = dateParts(from).year === dateParts(today).year;
  const begins = oneYear ? createMonthNameFormatter(ui)(from) : format.month(monthKey(from));
  return t('weeks.twoMonths', { first: capital(begins, ui), last });
}

/** One purchase on the calendar: of a known amount, and never a month's. */
export type CalendarPurchase = { readonly date: CalendarDate; readonly coin: CoinId; readonly paid: Money };

/**
 * The words in a sample's calendar. Its marked day is "the day of this sample" and not today, no day is a link, and no
 * amount is ever hidden; a person's own calendar gets its words with Home.
 */
export function calendarWords(
  t: WorthTranslator,
  format: Formatters,
  { weeks }: FirstWeeks,
  purchases: readonly CalendarPurchase[],
): Pick<FirstWeeksProps, 'weekdays' | 'weeks'> {
  const month = createAxisDateFormatter(format.locales.ui, ['day', 'year']);
  const dayOf = ({ date, day, namesMonth, today, later }: NonNullable<FirstWeeks['weeks'][number][number]>) => {
    const here = purchases.filter((purchase) => purchase.date === date);
    const bought = here.map(({ paid, coin }) =>
      t('weeks.bought', { paid: euros(format, paid), coin: coinName(t, coin) }),
    );
    const name = t('weeks.day', {
      day: format.dayMonth(date),
      marked: today ? 'sample' : 'none',
      bought: bought.length === 0 ? 'none' : bought.join(', '),
    });
    return {
      date,
      day,
      today,
      later,
      bought: bought.length > 0,
      ...(namesMonth && { month: month(date) }),
      ...((today || bought.length > 0) && { name: () => name }),
    } satisfies FirstWeeksDay;
  };
  const weekday = (day: 1 | 2 | 3 | 4 | 5 | 6 | 7) => t(`weekdays.${day}`);
  return {
    weekdays: [weekday(1), weekday(2), weekday(3), weekday(4), weekday(5), weekday(6), weekday(7)],
    weeks: weeks.map((week) => week.map((day) => day && dayOf(day))),
  };
}
