// The locales an island formats and reads with: the page's own language, as its <html lang> says it, through the same
// `localesFor` the prerender used (packages/app/src/lib/i18n/locale.ts), so dates, times and amounts follow the page's
// address (/en/ or /pt/) and never the browser's language. A lang the app does not speak reads as English.
import { type Locales, localesFor, UI_LANGUAGES, type UiLanguage } from '@proofofcalm/app/features/record/site/island';

const spoken = (lang: string): lang is UiLanguage => (UI_LANGUAGES as readonly string[]).includes(lang);

export function pageLocales(root: HTMLElement = document.documentElement): Locales {
  return localesFor(spoken(root.lang) ? root.lang : 'en', null);
}
