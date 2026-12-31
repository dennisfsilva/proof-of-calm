import { actionClasses } from '@proofofcalm/ui/components/action-button';
import type { ReactNode } from 'react';
import { frontPage } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';
import { SiteFrame } from './frame';
import { PageMain } from './page';

// Where an answer to the question about shares and ETFs leads (question.tsx): opening the page is the answer, so it
// says that one was counted and leads on. In Portuguese alone, as the question is, and closed to crawlers in robots.txt
// (lib/site/indexing.ts).

export function AnswerPage({ answer }: { answer: 'yes' | 'no' }) {
  const t = siteTranslator('question', 'pt-PT');
  const lead = t.rich(`answer.${answer}`, {
    nw: (chunks: ReactNode) => <span className="whitespace-nowrap">{chunks}</span>,
  });
  return (
    <SiteFrame page={`answer-${answer}`} language="pt-PT">
      <PageMain title={t('answer.title')} lead={lead}>
        <a href={frontPage('pt-PT')} className={actionClasses({ variant: 'plain' })}>
          {t('answer.record')}
        </a>
      </PageMain>
    </SiteFrame>
  );
}
