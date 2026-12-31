import type { ReactNode } from 'react';
import { frontPage, type LegalSlug, legalPath, type PageLanguage } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { legalValues, ownerValues } from './legal';
import { LegalFrame } from './legal-page';
import { Mail } from './mail';
import { PAGE_PREFIX } from './record';

// The Terms of use (docs/LEGAL.md §5) in the words of docs/design-reference/kit/legal-words.js, as things stand before
// the app at /app opens: the last section, on the versions there are until then, goes that day. The section on Plus comes
// before the first charge.

/** `owner` is the owner file; a test passes a filled one. */
export function TermsPage({ owner }: { owner?: ReturnType<typeof ownerValues> }): ReactNode {
  const language: PageLanguage = useSiteLanguage() === 'pt-PT' ? 'pt-PT' : 'en';
  const t = siteTranslator('legal', language);
  const values = legalValues(owner ?? ownerValues(language));
  const to = (href: string) => ({ ...values, link: (chunks: ReactNode) => <a href={href}>{chunks}</a> });
  const toLegal = (page: LegalSlug) => to(legalPath(page, language));
  const writing = {
    ...values,
    mail: (chunks: ReactNode) => <Mail address={values.dsaEmail}>{chunks}</Mail>,
  };
  return (
    <LegalFrame
      page="terms"
      index
      lead={t('terms.lead', values)}
      sections={[
        { id: 'who', title: t('terms.who.title'), body: <p>{t.rich('terms.who.p1', toLegal('contact'))}</p> },
        {
          id: 'what',
          title: t('terms.what.title'),
          body: (
            <>
              <p>{t('terms.what.p1', values)}</p>
              <p>{t('terms.what.p2')}</p>
              <p>{t.rich('terms.what.p3', to(frontPage(language)))}</p>
            </>
          ),
        },
        { id: 'age', title: t('terms.age.title'), body: <p>{t('terms.age.p1', values)}</p> },
        { id: 'countries', title: t('terms.countries.title'), body: <p>{t('terms.countries.p1', values)}</p> },
        {
          id: 'record',
          title: t('terms.record.title'),
          body: (
            <>
              <p>{t('terms.record.p1')}</p>
              <p>{t.rich('terms.record.p2', toLegal('privacy'))}</p>
            </>
          ),
        },
        {
          id: 'use',
          title: t('terms.use.title'),
          body: (
            <>
              <p>{t('terms.use.p1', values)}</p>
              <p>{t.rich('terms.use.p2', writing)}</p>
            </>
          ),
        },
        {
          id: 'prices',
          title: t('terms.prices.title'),
          body: (
            <>
              {/* About says p1 and p2 again; the sentence between them is said here alone. */}
              <p>
                {t('terms.prices.p1', values)} {t('terms.prices.close')}
              </p>
              <p>{t('terms.prices.p2')}</p>
              <p>{t('terms.prices.p3')}</p>
            </>
          ),
        },
        {
          id: 'risk',
          title: t('terms.risk.title'),
          body: (
            <>
              <p>{t('terms.risk.p1')}</p>
              {/* Said word for word on Risk as well, so both read one message. */}
              <p>{t('risk.status.p1', values)}</p>
              <p>{t('risk.scams.p1', values)}</p>
              <p>{t.rich('terms.risk.p2', toLegal('risk'))}</p>
            </>
          ),
        },
        {
          id: 'changes',
          title: t('terms.changes.title'),
          body: (
            <>
              <p>{t('terms.changes.p1', values)}</p>
              <p>{t('terms.changes.p2')}</p>
            </>
          ),
        },
        { id: 'liability', title: t('terms.liability.title'), body: <p>{t('terms.liability.p1', values)}</p> },
        {
          id: 'law',
          title: t('terms.law.title'),
          body: (
            <>
              <p>{t('terms.law.p1')}</p>
              <p>{t.rich('terms.law.p2', toLegal('contact'))}</p>
            </>
          ),
        },
        {
          id: 'versions',
          title: t('versions.title'),
          body: (
            <>
              <p>{t('versions.earlier')}</p>
              <p>{t('terms.versions.p1')}</p>
              <p>{t('terms.versions.p2')}</p>
              <p>{t('terms.versions.p3', values)}</p>
              <p>{t('terms.versions.p4')}</p>
              <p>{t.rich('terms.versions.p5', to(`${PAGE_PREFIX[language]}keep`))}</p>
            </>
          ),
        },
      ]}
    />
  );
}
