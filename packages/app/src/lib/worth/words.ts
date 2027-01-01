import { type CalendarDate, type CoinId, dateParts, type Money } from '@proofofcalm/core';
import type { createTranslator } from 'use-intl/core';
import type { Formatters } from '../format';
import type { Messages } from '../i18n';

/** The `worth` namespace's translator: `useTranslations('worth')`, or the site's `appTranslator`. */
export type WorthTranslator = ReturnType<typeof createTranslator<Pick<Messages, 'worth'>, 'worth'>>;

/** "13 March 2020", with the whole month in both languages: `Formatters.date` shortens the English one. */
export const longDay = (t: WorthTranslator, format: Formatters, date: CalendarDate) =>
  t('day', { dayMonth: format.dayMonth(date), year: String(dateParts(date).year) });

export const coinName = (t: WorthTranslator, coin: CoinId) => t('coin', { coin, ticker: coin });

/** Portuguese writes a month in small letters, also where it begins a sentence or a heading. */
export const capital = (text: string, locale: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

export const euros = (format: Formatters, amount: Money) => format.money(amount, 'EUR');
export const wholeEuros = (format: Formatters, amount: Money) => format.money(amount, 'EUR', { decimals: 0 });
