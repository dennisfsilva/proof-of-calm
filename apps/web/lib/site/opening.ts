import { BRAND } from '@proofofcalm/app/lib/brand';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { addDays, type CalendarDate } from '@proofofcalm/core';
import type { IndexFile } from './indexing';
import { frontPage, type PageLanguage } from './pages';

/** The day the new app opens (ADR-0070), which the public site says before it comes. */
export const APP_OPENS = '2027-04-01' as CalendarDate;

// The day as a calendar file, one for each language: an iCalendar file (RFC 5545) with one all-day event. It is a plain
// file behind a plain link, so nothing is asked and nothing runs. It stands at the root, since a file under /pt/ would
// get the Portuguese page for a wrong address (lib/vercel-config.ts).

/** What the event says: its name in the calendar, and the text inside, which the site's address follows. */
export type OpeningWords = { readonly title: string; readonly text: string };

const CRLF = '\r\n';
const MAX_OCTETS = 75;
/** One event in both languages, so a calendar that is given both files, or a file again, can tell it is the same. */
const UID = `app-opens@${new URL(BRAND.origin).host}`;
/** When the event was written, fixed, or every daily rebuild would make another file. */
const STAMP = '20261231T000000Z';

const LANGUAGES = ['en', 'pt-PT'] as const satisfies readonly PageLanguage[];

/** The address of a language's file, named for the day as that language writes it. */
export function openingDayFile(language: PageLanguage): string {
  const locale = localesFor(language, null).ui;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(APP_OPENS));
  return `/${day.toLowerCase().replace(/\s/g, '-')}.ics`;
}

const escaped = (text: string) => text.replace(/[\\;,]/g, '\\$&').replaceAll('\n', '\\n');
const compact = (date: CalendarDate) => date.replaceAll('-', '');

/** A line of at most 75 octets, continued on lines that begin with a space; no character is cut (RFC 5545 §3.1). */
function fold(line: string): string {
  let octets = 0;
  let folded = '';
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (octets + size > MAX_OCTETS) {
      folded += `${CRLF} `;
      octets = 1;
    }
    folded += char;
    octets += size;
  }
  return folded;
}

/** The files the build writes at the root of the site. */
export function openingDayFiles(words: Readonly<Record<PageLanguage, OpeningWords>>): IndexFile[] {
  return LANGUAGES.map((language) => {
    const { title, text } = words[language];
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      `PRODID:-//${BRAND.name}//Opening day//EN`,
      'BEGIN:VEVENT',
      `UID:${UID}`,
      `DTSTAMP:${STAMP}`,
      `DTSTART;VALUE=DATE:${compact(APP_OPENS)}`,
      // The end is the day after, which the event does not reach (RFC 5545 §3.6.1).
      `DTEND;VALUE=DATE:${compact(addDays(APP_OPENS, 1))}`,
      `SUMMARY:${escaped(title)}`,
      `DESCRIPTION:${escaped(`${text}\n${BRAND.origin}${frontPage(language)}`)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    return { file: openingDayFile(language).slice(1), text: lines.map((line) => `${fold(line)}${CRLF}`).join('') };
  });
}
