import type { ReactNode } from 'react';
import { legalPath, type PageLanguage } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { legalValues, ownerValues } from './legal';
import { LegalFrame } from './legal-page';
import { BULLETS } from './long-text';

// Cookies (docs/LEGAL.md §5) in the words of docs/design-reference/kit/legal-words.js, as things stand before the app at
// /app opens: the last section, on the versions there are until then, goes that day.

/** What the earlier version keeps, an item for each kind of thing; cookies-stores.test.ts ties each to the code. */
const STORES = ['storesOffline', 'storesSettings', 'storesRecords', 'storesSync', 'storesTab'] as const;

/** In Portuguese or in English, the two languages of the public site. */
export function CookiesPage(): ReactNode {
  const language: PageLanguage = useSiteLanguage() === 'pt-PT' ? 'pt-PT' : 'en';
  const t = siteTranslator('legal', language);
  const values = legalValues(ownerValues(language));
  // A name that stands on the screen in English: the Portuguese page marks it for a screen reader (CONTENT-STYLE §9).
  const names = { en: (name: ReactNode) => (language === 'en' ? name : <span lang="en">{name}</span>) };
  const toPrivacy = (chunks: ReactNode) => <a href={legalPath('privacy', language)}>{chunks}</a>;
  return (
    <LegalFrame
      page="cookies"
      lead={t('cookies.lead')}
      sections={[
        {
          id: 'keeps',
          title: t('cookies.keeps.title'),
          body: (
            <>
              <p>{t.rich('cookies.keeps.p1', names)}</p>
              <p>{t('cookies.keeps.p2')}</p>
              <p>{t('cookies.keeps.p3')}</p>
            </>
          ),
        },
        {
          id: 'counted',
          title: t('cookies.counted.title'),
          body: (
            <>
              <p>{t('cookies.counted.p1', values)}</p>
              <p>{t.rich('cookies.counted.p2', { link: toPrivacy })}</p>
            </>
          ),
        },
        { id: 'banner', title: t('cookies.banner.title'), body: <p>{t('cookies.banner.p1')}</p> },
        {
          id: 'versions',
          title: t('versions.title'),
          body: (
            <>
              <p>
                {t('versions.earlier')} {t('cookies.versions.p1')}
              </p>
              <ul className={`${BULLETS} gap-1.75`}>
                {STORES.map((key) => (
                  <li key={key}>{t.rich(`cookies.${key}`, names)}</li>
                ))}
              </ul>
              <p>{t('cookies.storesRecordPage')}</p>
            </>
          ),
        },
      ]}
    />
  );
}
