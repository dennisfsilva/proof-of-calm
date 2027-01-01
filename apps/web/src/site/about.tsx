import { BRAND } from '@proofofcalm/app/lib/brand';
import { TextLink } from '@proofofcalm/ui/components/text-link';
import type { ReactNode } from 'react';
import { APP_OPENS } from '../../lib/site/opening';
import { legalPath, type PageLanguage } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { SiteFrame } from './frame';
import { WhatLeaves } from './leaves';
import { legalValues, ownerValues } from './legal';
import { longDate } from './long-date';
import { LINKS, unbroken } from './long-text';
import { Mail } from './mail';
import { AIR, HEADING, PageMain, whole } from './page';

// About before the app opens (docs/UX.md §3): one person makes it, in the left column from 900 px, and what it is not and
// what leaves the device beside that. On a phone the maker comes first. Its first name is no legal page's (docs/LEGAL.md §5).

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="min-[56.25rem]:break-inside-avoid min-[56.25rem]:pb-8.5 [&>p+p]:mt-2.5 [&>p]:mt-1.25 [&>p]:text-pretty"
    >
      <h2 id={id} className={HEADING}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** `owner` is the owner file; a test passes a filled one. */
export function AboutPage({ owner }: { owner?: ReturnType<typeof ownerValues> }): ReactNode {
  const language: PageLanguage = useSiteLanguage() === 'pt-PT' ? 'pt-PT' : 'en';
  const t = siteTranslator('about', language);
  const legal = siteTranslator('legal', language);
  const values = legalValues(owner ?? ownerValues(language));
  const [before, after] = t('title').split(BRAND.name);
  return (
    <SiteFrame page="about" language={language} motto source>
      <PageMain
        title={
          <>
            {before}
            {whole(BRAND.name)}
            {after}
          </>
        }
        lead={unbroken(t('lead', { date: longDate(language)(APP_OPENS) }))}
        aside={
          <div className={`${AIR} wrap-break-word mt-11 print:mt-5`}>
            <section aria-labelledby="maker">
              <h2 id="maker" className={HEADING}>
                {t('maker.title')}
              </h2>
              <p className="mt-1.25 text-pretty">{t('maker.p1', { firstName: values.firstName })}</p>
              <p className={`${LINKS} mt-1.25`}>
                {/* A target of 44 px on a line of text, which keeps its place. */}
                <Mail address={values.email} className="-my-2.75 inline-block max-w-full py-2.75">
                  {values.email}
                </Mail>
              </p>
            </section>
            <div className="mt-3.5 flex flex-wrap gap-x-6 gap-y-1 print:hidden">
              {(['terms', 'risk'] as const).map((name) => (
                // Room at the sides makes a short word a target of 44 px in both directions.
                <TextLink key={name} href={legalPath(name, language)} className="-mx-2 px-2">
                  {legal(`names.${name}`)}
                </TextLink>
              ))}
            </div>
          </div>
        }
      >
        {/* Two columns from 900 px, and only where each is 12rem wide in the page's own text size. */}
        <div className="wrap-break-word flex flex-col gap-6.5 min-[56.25rem]:block min-[56.25rem]:columns-[2_12rem] min-[56.25rem]:gap-x-12 print:gap-y-4">
          <Part id="not" title={t('not.title')}>
            <p>{t('not.p1')}</p>
          </Part>
          <Part id="risk" title={t('risk.title')}>
            <p>{t('risk.p1')}</p>
          </Part>
          <Part id="tax" title={t('tax.title')}>
            <p>{t('tax.p1')}</p>
          </Part>
          <Part id="leaves" title={t('leaves.title')}>
            <WhatLeaves page="about" language={language} />
          </Part>
          <Part id="prices" title={t('prices.title')}>
            {/* Three sentences of Terms, read from Terms. */}
            <p>
              {legal('terms.prices.p1', values)} {legal('terms.prices.p2')}
            </p>
          </Part>
        </div>
      </PageMain>
    </SiteFrame>
  );
}
