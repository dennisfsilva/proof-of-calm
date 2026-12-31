import {
  type Age,
  type AgeLine,
  ageOn,
  type CalendarDate,
  type CoinId,
  type Money,
  monthKey,
  type Stripe,
} from '@proofofcalm/core';
import type { Formatters } from '../format';
import { euros, longDay, type WorthTranslator } from './words';

/** "2 years, 10 months"; its days only while it is under a month. */
export const ageText = (t: WorthTranslator, { years, months, days }: Age): string =>
  t('age', { years, months, days, y: String(years), m: String(months), d: String(days) });

/** The sentences under the strip, in their order; none without a purchase. */
export function ageLineText(t: WorthTranslator, format: Formatters, line: AgeLine): readonly string[] {
  if (line.kind === 'none') return [];
  const { count } = line;
  if (line.kind === 'today') return [t('line.today', { count })];
  const oldest = t('line.aged', { count, age: ageText(t, line.oldest) });
  if (line.aYearOld === null) return [oldest];
  return [oldest, t('line.grown', { grown: format.count(line.aYearOld), all: format.count(count) })];
}

export const keyText = (t: WorthTranslator, monthly: boolean): string => t(monthly ? 'key.month' : 'key.purchase');

const coinName = (t: WorthTranslator, coin: CoinId) => t('coin', { coin, ticker: coin });

export type StripeText = {
  readonly name: string;
  readonly age: string;
  readonly bought: string;
  /** All of it, for a screen reader. */
  readonly aloud: string;
};

/**
 * What a stripe says. `paid` is what was paid for its purchases together, which `stripe.cost` no longer is after a part
 * sale (docs/DOMAIN.md §3.17); null when nobody knows it for one of them.
 */
export function stripeText(
  t: WorthTranslator,
  format: Formatters,
  { stripe, paid }: { readonly stripe: Stripe; readonly paid: Money | null },
  today: CalendarDate,
): StripeText {
  const held = ageOn(stripe.date, today);
  const age = ageText(t, held);
  const amount = paid === null ? null : euros(format, paid);

  // A month's purchases can be of one coin and still are a month.
  if (stripe.purchases.length > 1 || stripe.coin === null) {
    const month = capital(format.month(monthKey(stripe.date)), format.locales.ui);
    const purchases = format.count(stripe.purchases.length);
    // The stripe's day is that of its first purchase, so an age of nothing is that of all of them.
    const when = held.total === 0 ? 'monthToday' : 'month';
    return {
      name: t(`${when}.name`, { month }),
      age,
      bought:
        amount === null ? t('month.boughtUnknown', { purchases }) : t('month.bought', { purchases, paid: amount }),
      aloud:
        amount === null
          ? t(`${when}.aloudUnknown`, { month, purchases, age })
          : t(`${when}.aloud`, { month, purchases, age, paid: amount }),
    };
  }

  const coin = coinName(t, stripe.coin);
  const day = longDay(t, format, stripe.date);
  const when = held.total === 0 ? 'today' : 'purchase';
  return {
    name: t(`${when}.name`, { coin }),
    age,
    bought: amount === null ? t(`${when}.boughtUnknown`, { day }) : t(`${when}.bought`, { day, paid: amount }),
    aloud:
      amount === null
        ? t(`${when}.aloudUnknown`, { coin, age, day })
        : t(`${when}.aloud`, { coin, age, day, paid: amount }),
  };
}

/** Portuguese writes a month in small letters, and here it begins a sentence. */
const capital = (text: string, locale: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
