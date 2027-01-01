import type { CalendarDate } from '@proofofcalm/core';
import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { longDate } from '../long-date';
import { unbroken } from '../long-text';

/** The purchase the page answers for before anybody gives a date, as drawn: in 2025 it was 365 days old a day early. */
export const EXAMPLE = '2024-01-03' as CalendarDate;

/** In the place of a field for the reader's own date: what the answer stands for, and why no field is here. */
export function ExampleLine({ language }: { language: PageLanguage }) {
  const t = siteTranslator('landing', language);
  return (
    <p className="mt-3 text-pretty px-pad text-ink-2 min-[56.25rem]:@min-[49rem]/page:pr-0">
      {unbroken(t('date.example', { day: longDate(language)(EXAMPLE) }))}
    </p>
  );
}
