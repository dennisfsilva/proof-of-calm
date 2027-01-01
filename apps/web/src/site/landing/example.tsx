import type { CalendarDate } from '@proofofcalm/core';
import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { longDate } from '../long-date';
import { unbroken } from '../long-text';

/** The purchase the page answers for before anybody gives a date: older than all of the sample above it, so of another shade. */
export const EXAMPLE = '2021-05-05' as CalendarDate;

/**
 * What the answer stands for and why no field is here, for who has no scripts, and after some seconds for who waits for
 * one that did not come. It follows the field's box, a `peer`, in the same cell, so neither moves what is under them, and
 * it leaves for the field without giving its room back. A sheet of paper has no field: there its first sentence stands
 * alone, for as long as the answer is the example's.
 */
export function ExampleLine({ language }: { language: PageLanguage }) {
  const t = siteTranslator('landing', language);
  return (
    <p className="not-print:peer-data-ready:invisible col-start-1 row-start-1 animate-late text-pretty text-ink-2 text-small noscript:animate-none print:animate-none print:peer-data-own:hidden">
      {unbroken(t('date.example', { day: longDate(language)(EXAMPLE) }))}
      <span className="print:hidden"> {t('date.needsScript')}</span>
    </p>
  );
}
