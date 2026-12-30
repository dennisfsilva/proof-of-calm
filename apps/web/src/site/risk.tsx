import { SiteFalls, StaticLearn, useSiteFormatters } from '@proofofcalm/app/features/learn/site';
import { BRAND } from '@proofofcalm/app/lib/brand';
import { createDateFormatter } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import type { CalendarDate } from '@proofofcalm/core';
import type { ComponentProps, ReactNode } from 'react';
import { englishLang, siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { LegalPage, type LegalSection, LegalSections } from './legal';
import { linkUrl, type OfficialLink, RISK_LINKS } from './risk-links';

// The Risk disclosure (docs/LEGAL.md §5) in the words of docs/design-reference/kit/legal-words.js: the loss first, then
// the sections in the drawing's order. The drawing's two paragraphs marked open, on the plan and on every country's tax
// rule, are true only once the app at /app is open, and join their sections then. The page renders inside
// `StaticLearn`, whose formatters write the dates and whose Learn messages carry the falls' table and lines.

const SECTIONS: readonly LegalSection[] = [
  { id: 'falls', paragraphs: 1 },
  { id: 'software', paragraphs: 1 },
  { id: 'custody', paragraphs: 2 },
  { id: 'status', paragraphs: 1 },
  { id: 'tax', paragraphs: 3 },
  { id: 'scams', paragraphs: 3 },
  { id: 'register', paragraphs: 0 },
  { id: 'adviser', paragraphs: 1 },
  { id: 'warnings', paragraphs: 1 },
];

/** The signs of a scam, listed under the section's last paragraph. */
const SIGNS = ['sign1', 'sign2', 'sign3'] as const;

const LINK = 'text-ink underline underline-offset-4 hover:text-ink-2';
const NOTE = 'text-13 text-ink-2';
// A warning's label pads half of what one line leaves of the touch target above and below it (docs/DESIGN.md §8): one
// line fills the target exactly, and a wrapped label keeps the same padding.
const WARNING = `self-start py-[calc((var(--spacing-target)-1lh)/2)] ${LINK}`;

function OfficialAnchor({ link, className, children }: { link: OfficialLink; className: string; children: ReactNode }) {
  const language = useSiteLanguage();
  return (
    <a
      href={linkUrl(link, language)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      lang={englishLang(language, `legal.risk.links.${link.id}`)}
    >
      {children}
    </a>
  );
}

type Falls = Pick<ComponentProps<typeof SiteFalls>, 'falls'>;
export type RiskPageProps = Falls & { today: CalendarDate };

/** The page inside `StaticLearn` at the build's day, the providers the public pages render in. */
export function RiskPage({ falls, today }: RiskPageProps) {
  return (
    <StaticLearn today={today}>
      <RiskBody falls={falls} />
    </StaticLearn>
  );
}

function RiskBody({ falls }: Falls) {
  const language = useSiteLanguage();
  const t = siteTranslator('legal', language);
  const f = useSiteFormatters();
  // `StaticLearn` formats in English; a pt-PT page writes its dates in Portuguese and marks the falls' table, which
  // reads the English Learn messages, as English (docs/CONTENT-STYLE.md §9).
  const date = language === 'en' ? f.date : createDateFormatter(localesFor(language, null).ui);
  const table = <SiteFalls falls={falls} />;
  const [register, ...warnings] = RISK_LINKS;
  const [first] = warnings;
  if (register === undefined || first === undefined) throw new Error('an official link is missing');
  return (
    <LegalPage slug="risk">
      <LegalSections
        slug="risk"
        sections={SECTIONS}
        after={{
          falls:
            language === 'en' ? (
              table
            ) : (
              <div lang="en" className="contents">
                {table}
              </div>
            ),
          scams: (
            <ul className="flex list-disc flex-col gap-stack-xs ps-inset-lg">
              {SIGNS.map((sign) => (
                <li key={sign}>{t(`risk.scams.${sign}`)}</li>
              ))}
            </ul>
          ),
          register: (
            <>
              <p>
                {t.rich('risk.register.p1', {
                  product: BRAND.name,
                  label: t('risk.links.esma-register'),
                  link: (chunks) => (
                    <OfficialAnchor link={register} className={LINK}>
                      {chunks}
                    </OfficialAnchor>
                  ),
                })}
              </p>
              <p className={NOTE}>{t('risk.checked', { date: date(register.accessed) })}</p>
            </>
          ),
          warnings: (
            <>
              <ul className="flex flex-col gap-stack-sm">
                {warnings.map((link) => (
                  <li key={link.id} className="flex flex-col">
                    <OfficialAnchor link={link} className={WARNING}>
                      {t(`risk.links.${link.id}`)}
                    </OfficialAnchor>
                  </li>
                ))}
              </ul>
              {/* The warnings were read on one day, so one line gives it for all of them. */}
              <p className={NOTE}>{t('risk.checkedAll', { date: date(first.accessed) })}</p>
            </>
          ),
        }}
      />
    </LegalPage>
  );
}
