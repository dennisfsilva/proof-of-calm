import { createTranslator } from 'use-intl/core';
import { createFormatters } from '../format';
import { localesFor } from '../i18n';
import en from './messages/en.json';
import pt from './messages/pt-PT.json';

const wordsOf = (locale: 'en' | 'pt-PT', worth: typeof en) => {
  const { numbers, ui } = localesFor(locale, null);
  return {
    t: createTranslator({ locale, messages: { worth }, namespace: 'worth' }),
    format: createFormatters(numbers, ui),
  };
};

/** The translator and the formatters of each language of the public site. */
export const WORDS = { en: wordsOf('en', en), pt: wordsOf('pt-PT', pt) } as const;
export const LANGUAGES = ['en', 'pt'] as const;

/** The no-break spaces of a day and an amount as plain ones, so that a sentence reads here as in the words. */
export const plain = (text: string) => text.replaceAll(String.fromCodePoint(0xa0), ' ');
