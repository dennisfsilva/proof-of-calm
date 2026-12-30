import { TextLink } from '@proofofcalm/ui/components/text-link';
import type { ReactNode } from 'react';
import { LEGAL_PAGES, type LegalSlug, legalPath, type PageLanguage, pageLink } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { SiteFrame } from './frame';
import { LegalVersion } from './legal';
import { LongText, type TextSection } from './long-text';
import { OnThisPage } from './on-this-page';
import { PageMain } from './page';

// A legal page in the approved look (docs/UX.md §3, docs/LEGAL.md §5): its short name, its lead, the way to the other
// four, its sections and the line that says its version. The foot leads to three of the five, so all five stand here.

type LegalPagesProps = { page: LegalSlug; language: PageLanguage };

/**
 * The five legal pages, the one being read in bold and without a link: a row on a phone, a column from 900 px. Two
 * links stand 16 px apart, and each takes half of that as room, so a short word ("Risk") is 44 px wide as well.
 */
function LegalPages({ page, language }: LegalPagesProps) {
  const t = siteTranslator('legal', language);
  return (
    <nav
      aria-label={t('siblings')}
      className="mt-2.5 text-[1rem] min-[56.25rem]:mt-11 min-[56.25rem]:mr-16 min-[56.25rem]:text-body"
    >
      <ul className="flex flex-wrap gap-x-4 border-line min-[56.25rem]:flex-col min-[56.25rem]:border-t min-[56.25rem]:pt-2">
        {LEGAL_PAGES.map(({ slug }) => (
          <li key={slug}>
            {slug === page ? (
              <span aria-current="page" className="inline-flex min-h-target items-center font-strong">
                {t(`names.${slug}`)}
              </span>
            ) : (
              <TextLink
                href={legalPath(slug, language)}
                hrefLang={pageLink(slug, language) === null ? 'en' : undefined}
                className="-mx-2 px-2 [li>&]:font-medium"
              >
                {t(`names.${slug}`)}
              </TextLink>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

type LegalFrameProps = {
  page: LegalSlug;
  lead: ReactNode;
  sections: readonly TextSection[];
  /** Where the version stands: under the lead, or after the text where a date is not what a reader came for. */
  versionAt?: 'top' | 'end';
  /** A long page lists its sections before the text. */
  index?: boolean | undefined;
};

/** In Portuguese or in English, the two languages of the public site. */
export function LegalFrame({ page, lead, sections, versionAt = 'top', index = false }: LegalFrameProps) {
  const language: PageLanguage = useSiteLanguage() === 'pt-PT' ? 'pt-PT' : 'en';
  const t = siteTranslator('legal', language);
  const version = <LegalVersion className="wrap-break-word text-ink-2 text-small" />;
  return (
    <SiteFrame page={page} language={language}>
      <PageMain
        title={t(`names.${page}`)}
        lead={lead}
        note={versionAt === 'top' && version}
        aside={
          <>
            <LegalPages page={page} language={language} />
            {index && <OnThisPage sections={sections} language={language} />}
          </>
        }
      >
        <LongText sections={sections} />
        {versionAt === 'end' && <div className="mt-11">{version}</div>}
      </PageMain>
    </SiteFrame>
  );
}
