import { describe, expect, it } from 'vitest';
import { pageLocales } from './page-locale';

// The islands format and read in the page's language, never the browser's (ADR-0045 Deviations of 2026-12-09).
const page = (lang: string) => ({ lang }) as HTMLElement;

describe('pageLocales', () => {
  it('gives pt-PT on a page whose html says pt-PT, its numbers with pt-PT separators', () => {
    expect(pageLocales(page('pt-PT'))).toEqual({ ui: 'pt-PT', numbers: 'pt-PT', dates: 'pt-PT' });
  });

  it('gives the site’s British English on an English page', () => {
    expect(pageLocales(page('en'))).toEqual({ ui: 'en-GB', numbers: 'en-GB', dates: 'en-GB' });
  });

  it('reads a lang the app does not speak, or none, as English', () => {
    for (const lang of ['', 'pt', 'fr', 'de-DE']) expect(pageLocales(page(lang)).ui, lang).toBe('en-GB');
  });
});
