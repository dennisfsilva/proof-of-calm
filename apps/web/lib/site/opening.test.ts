import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BRAND } from '@proofofcalm/app/lib/brand';
import { describe, expect, it } from 'vitest';
import { APP_OPENS, openingDayFile, openingDayFiles } from './opening';
import { frontPage } from './pages';

// The calendar file of the day the app opens (docs/UX.md §12), one for each language: an iCalendar file (RFC 5545) with
// one all-day event. The words are the message files' own; those here have what the format needs escaped.

const WORDS = {
  en: { title: 'Opens; at last', text: `Free, private\\calm. ${'A sentence with a word or two. '.repeat(4)}` },
  'pt-PT': { title: 'Abertura', text: `Um registo da cripto que compras. ${'ãçõé'.repeat(40)}` },
};
const [english = { file: '', text: '' }, portuguese = { file: '', text: '' }] = openingDayFiles(WORDS);
const unfold = (text: string) => text.replaceAll('\r\n ', '');
/** The value of a property, whose name may carry parameters. */
const value = (text: string, name: string) => new RegExp(`^${name}(?:;[^:]*)?:(.*)\r$`, 'm').exec(unfold(text))?.[1];

describe('openingDayFiles', () => {
  it('writes one file for each language at the root, named for the day', () => {
    expect([english.file, portuguese.file]).toEqual(['1-april-2027.ics', '1-de-abril-de-2027.ics']);
    expect(openingDayFile('en')).toBe(`/${english.file}`);
    expect(openingDayFile('pt-PT')).toBe(`/${portuguese.file}`);
  });

  describe.each([
    ['en', english.text],
    ['pt-PT', portuguese.text],
  ] as const)('in %s', (language, text) => {
    it('is one all-day event on the day the app opens, which ends the next day', () => {
      expect(text.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
      expect(text.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n')).toBe(true);
      expect(text.match(/BEGIN:/g)).toHaveLength(2);
      expect(text).toContain(`\r\nDTSTART;VALUE=DATE:${APP_OPENS.replaceAll('-', '')}\r\n`);
      expect(text).toContain('\r\nDTEND;VALUE=DATE:20270402\r\n');
    });

    it('leaves the day free and rings no alarm', () => {
      expect(value(text, 'TRANSP')).toBe('TRANSPARENT');
      expect(text).not.toMatch(/VALARM|RRULE/);
    });

    it('ends every line with CRLF and keeps each within 75 octets, no character cut', () => {
      const lines = text.split('\r\n');
      expect(lines.join('')).not.toMatch(/[\r\n]/);
      for (const line of lines) expect(new TextEncoder().encode(line).length, line).toBeLessThanOrEqual(75);
      expect(lines.some((line) => line.startsWith(' '))).toBe(true);
      expect(text).not.toContain('\ufffd');
    });

    it('says the title, and the text with the site’s front page on a line of its own', () => {
      const escaped = (words: string) => words.replace(/[\\;,]/g, '\\$&');
      expect(value(text, 'SUMMARY')).toBe(escaped(WORDS[language].title));
      const address = `${BRAND.origin}${frontPage(language)}`;
      expect(value(text, 'DESCRIPTION')).toBe(`${escaped(WORDS[language].text)}\\n${address}`);
    });
  });

  it('is the same file at every build, and the same event in both languages', () => {
    expect(openingDayFiles(WORDS)).toEqual([english, portuguese]);
    expect(value(english.text, 'DTSTAMP')).toBe('20261231T000000Z');
    expect(value(english.text, 'UID')).toMatch(/^\S+@proofofcalm\.com$/);
    expect(value(portuguese.text, 'UID')).toBe(value(english.text, 'UID'));
    const source = readFileSync(resolve(import.meta.dirname, 'opening.ts'), 'utf8');
    expect(source).not.toMatch(/Date\.now|new Date\(\)|randomUUID|Math\.random/);
  });
});
