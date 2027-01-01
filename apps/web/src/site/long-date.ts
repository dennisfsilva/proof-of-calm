import { localesFor } from '@proofofcalm/app/lib/i18n';
import type { CalendarDate } from '@proofofcalm/core';
import type { PageLanguage } from '../../lib/site/pages';

/**
 * A day with the whole name of its month, as the words of What to keep and of the guide write it in both languages;
 * elsewhere English takes the short name (docs/CONTENT-STYLE.md §4). Its spaces do not break.
 */
export const longDate = (language: PageLanguage) => {
  const days = new Intl.DateTimeFormat(localesFor(language, null).ui, { dateStyle: 'long', timeZone: 'UTC' });
  return (date: CalendarDate) => days.format(new Date(date)).replaceAll(' ', String.fromCharCode(0xa0));
};
