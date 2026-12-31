import englishHelp from '@proofofcalm/app/messages/en/help.json';
import englishWorth from '@proofofcalm/app/messages/en/worth.json';
import portugueseHelp from '@proofofcalm/app/messages/pt-PT/help.json';
import portugueseWorth from '@proofofcalm/app/messages/pt-PT/worth.json';
import { createTranslator } from 'use-intl/core';
import type { PageLanguage } from './site/pages';

// The words a page of the site shares with the app: they stand once, in the messages of the app's feature, and the merge
// command of CLAUDE.md writes the files read here. What only the site says stands in apps/web/messages
// (site-messages.ts). One line per namespace and language; each namespace is in the app's `SITE_NAMESPACES` too.

const ENGLISH = { help: englishHelp, worth: englishWorth };
const CATALOGUES: Record<PageLanguage, typeof ENGLISH> = {
  en: ENGLISH,
  'pt-PT': { help: portugueseHelp, worth: portugueseWorth },
};

export function appTranslator<N extends keyof typeof ENGLISH>(namespace: N, language: PageLanguage) {
  return createTranslator({ locale: language, messages: CATALOGUES[language], namespace });
}
