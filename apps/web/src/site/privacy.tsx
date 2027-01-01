import type { ReactNode } from 'react';
import { isAnswer, type LegalSlug, legalPath, PAGES, type PageLanguage, pageLink } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { FactsTable } from './facts-table';
import { legalValues, ownerValues } from './legal';
import { LegalFrame } from './legal-page';
import { BULLETS } from './long-text';
import { Mail } from './mail';
import { PAGE_PREFIX } from './record';

// The Privacy notice (docs/LEGAL.md §5) in the words of docs/design-reference/kit/legal-words.js, as things stand before
// the app at /app opens: the last section, on the versions there are until then, goes that day. The table at its top
// names everything that leaves the device, so a request, a count or a store that is new changes this page.

const VERCEL_PRIVACY_URL = 'https://vercel.com/legal/privacy-policy';

/** What leaves the device, one row each: the request, the opening of a counted page, the prices, a report, an email. */
const ROWS = ['request', 'opening', 'prices', 'report', 'email'] as const;

/**
 * The pages whose openings are counted (lib/counts/fields.ts): those of the table that are built, then the earlier ones.
 * The two answers about shares and ETFs have a paragraph of their own after them. privacy.test.ts fails for a counted
 * page that has no sentence here.
 */
const countedPages = () => [
  ...PAGES.filter((page) => page.counted && page.built.length > 0 && !isAnswer(page)).map(
    ({ name }) => `pages.${name}` as 'pages.landing' | 'pages.pricing' | 'pages.keep' | 'pages.guide',
  ),
  ...(['door', 'price', 'keep'] as const),
];

/** `owner` is the owner file; a test passes a filled one. */
export function PrivacyPage({ owner }: { owner?: ReturnType<typeof ownerValues> }): ReactNode {
  const language: PageLanguage = useSiteLanguage() === 'pt-PT' ? 'pt-PT' : 'en';
  const t = siteTranslator('legal', language);
  const values = legalValues(owner ?? ownerValues(language));
  const asked = pageLink('answer-yes', 'pt-PT') !== null;
  // The question stands on What to keep, and under the guide from the day the guide is built.
  const answers = pageLink('guide', 'pt-PT') === null ? 'privacy.counts.answers' : 'privacy.counts.answersOnBoth';
  const to = (href: string) => ({ ...values, link: (chunks: ReactNode) => <a href={href}>{chunks}</a> });
  const toLegal = (page: LegalSlug) => to(legalPath(page, language));
  const toVercel = {
    ...values,
    link: (chunks: ReactNode) => (
      <a href={VERCEL_PRIVACY_URL} target="_blank" rel="noopener noreferrer">
        {chunks}
      </a>
    ),
  };
  const writing = {
    ...values,
    mail: (chunks: ReactNode) => <Mail address={values.privacyEmail}>{chunks}</Mail>,
  };
  return (
    <LegalFrame
      page="privacy"
      index
      lead={t('privacy.lead', values)}
      sections={[
        {
          id: 'leaves',
          title: t('privacy.leaves.title'),
          body: (
            <>
              <FactsTable
                caption={t('privacy.leaves.title')}
                head={[t('privacy.leaves.head.what'), t('privacy.leaves.head.who'), t('privacy.leaves.head.kept')]}
                rows={ROWS.map((row) => [
                  row === 'opening' && asked
                    ? t('privacy.leaves.opening.whatWithAnswers')
                    : t(`privacy.leaves.${row}.what`, values),
                  t(`privacy.leaves.${row}.who`, values),
                  t(`privacy.leaves.${row}.kept`, values),
                ])}
              />
              <p>{t('privacy.leaves.p1', values)}</p>
              <p>{t('privacy.leaves.p2', values)}</p>
            </>
          ),
        },
        {
          id: 'controller',
          title: t('privacy.controller.title'),
          body: <p>{t.rich('privacy.controller.p1', writing)}</p>,
        },
        {
          id: 'device',
          title: t('privacy.device.title'),
          body: (
            <>
              <p>{t('privacy.device.p1')}</p>
              <p>{t('risk.scams.p1', values)}</p>
              <p>{t.rich('privacy.device.p2', toLegal('cookies'))}</p>
            </>
          ),
        },
        {
          id: 'counts',
          title: t('privacy.counts.title'),
          body: (
            <>
              <p>{t('privacy.counts.p1', values)}</p>
              <ul className={`${BULLETS} gap-1.75`}>
                {countedPages().map((page) => (
                  <li key={page}>{t(`privacy.counts.${page}`)}</li>
                ))}
              </ul>
              <p>{t('privacy.counts.p2')}</p>
              {asked && <p>{t(answers, values)}</p>}
              <p>{t('privacy.counts.p3')}</p>
              <p>{t('privacy.counts.p4')}</p>
              <p>{t('privacy.counts.p5', values)}</p>
            </>
          ),
        },
        {
          id: 'hosting',
          title: t('privacy.hosting.title'),
          body: (
            <>
              <p>{t('privacy.hosting.p1')}</p>
              <p>{t('privacy.hosting.p2')}</p>
              <p>{t('privacy.hosting.p3', values)}</p>
              <p>{t('privacy.hosting.p4', values)}</p>
              <p>{t.rich('privacy.hosting.p5', toVercel)}</p>
            </>
          ),
        },
        {
          id: 'mail',
          title: t('privacy.mail.title'),
          body: (
            <>
              <p>{t('privacy.mail.p1', values)}</p>
              <p>{t('privacy.mail.p2', values)}</p>
            </>
          ),
        },
        {
          id: 'rights',
          title: t('privacy.rights.title'),
          body: (
            <>
              <p>{t.rich('privacy.rights.p1', writing)}</p>
              <p>{t('privacy.rights.p2', values)}</p>
              <p>{t('privacy.rights.p3')}</p>
            </>
          ),
        },
        {
          id: 'security',
          title: t('privacy.security.title'),
          body: <p>{t('privacy.security.p1', values)}</p>,
        },
        {
          id: 'versions',
          title: t('versions.title'),
          body: (
            <>
              <p>
                {t('versions.earlier')} {t('privacy.versions.p1')}
              </p>
              <p>{t('privacy.versions.p2', values)}</p>
              <p>{t('privacy.versions.p3', values)}</p>
              <p>{t('privacy.versions.p4')}</p>
              <p>{t.rich('privacy.versions.p5', to(`${PAGE_PREFIX[language]}keep`))}</p>
              <p>{t.rich('privacy.versions.p6', toLegal('cookies'))}</p>
            </>
          ),
        },
      ]}
    />
  );
}
