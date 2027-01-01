import { TextLink } from '@proofofcalm/ui/components/text-link';
import type { ReactNode } from 'react';
import { legalPath, type PageLanguage, pageLink } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';

/**
 * What leaves this device, in short, for a page that is not Privacy: what is asked for, what is counted, and the way to
 * the full list. The first paragraph differs from page to page, so `page` names the one it stands on.
 */
export function WhatLeaves({ page, language }: { page: 'about' | 'landing'; language: PageLanguage }): ReactNode {
  const t = siteTranslator('leaves', language);
  // The landing page says "some pages" and links the full list, which names the question (docs/LEGAL.md §4).
  const asked = page === 'about' && pageLink('answer-yes', 'pt-PT') !== null;
  // As on Privacy: the question stands on What to keep, and under the guide from the day the guide is built.
  const answers = pageLink('guide', 'pt-PT') === null ? 'answers' : 'answersOnBoth';
  return (
    <>
      <p>{t(`now.${page}`)}</p>
      <p>
        {t('counts')}
        {asked && ` ${t(answers)}`}
      </p>
      <p>
        <TextLink href={legalPath('privacy', language)} className="print:min-h-0">
          {t('privacy')}
        </TextLink>
      </p>
    </>
  );
}
