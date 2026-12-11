import en from '../../../messages/en/record.json';
import pt from '../../../messages/pt-PT/record.json';

// The languages the record page and its keep page are prerendered in, each from its merged record messages (the pt-PT
// file completed from English until its translation merges); the web host's prefix picks one (/en/ or /pt/).

export type PageLanguage = 'en' | 'pt-PT';

/** The merged `record` messages of each page language. */
export const RECORD_MESSAGES: Readonly<Record<PageLanguage, typeof en>> = { en, 'pt-PT': pt };

/** The language whose page each page language links at its top. */
export const OTHER_LANGUAGE: Readonly<Record<PageLanguage, PageLanguage>> = { en: 'pt-PT', 'pt-PT': 'en' };
