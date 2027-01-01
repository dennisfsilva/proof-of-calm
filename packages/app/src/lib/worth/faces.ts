import { type CalendarDate, dateParts, decimalPlaces, type Stripe } from '@proofofcalm/core';
import type { StripeWords } from '@proofofcalm/ui/lib/strip-words';
import type { Formatters } from '../format';
import { createAxisDateFormatter } from '../format/axis-date';
import { coinName, euros, type WorthTranslator, wholeEuros } from './words';

/**
 * What each stripe says inside itself while there are few: what was paid, the day, the coin. The days leave their year
 * out while all are of this one. Undefined for a purchase whose amount nobody knows, and for a month.
 */
export function stripeWords(
  t: WorthTranslator,
  format: Formatters,
  stripes: readonly Stripe[],
  today: CalendarDate,
): readonly (StripeWords | undefined)[] {
  const { year: thisYear } = dateParts(today);
  const day = createAxisDateFormatter(
    format.locales.ui,
    stripes.every(({ year }) => year === thisYear) ? ['year'] : [],
  );
  return stripes.map(({ paid, date, coin, purchases }) => {
    if (paid === null || coin === null || purchases.length > 1) return undefined;
    const sum = (decimalPlaces(paid) === 0 ? wholeEuros : euros)(format, paid);
    return { sum, day: day(date), coin: coinName(t, coin) };
  });
}
