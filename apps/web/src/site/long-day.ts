import type { CalendarDate } from '@proofofcalm/core';

/** A day with the whole name of its month, in the words of `locale`: for the pages (long-date.ts) and their scripts. */
export const longDay = (locale: string) => {
  const days = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
  return (date: CalendarDate) => days.format(new Date(date));
};
