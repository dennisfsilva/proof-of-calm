import { createDateFormatter } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import type { ReactNode } from 'react';
import type { PageLanguage } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { FallsTable, type FallsTableProps } from './falls';
import { legalValues, ownerValues } from './legal';
import { LegalFrame } from './legal-page';
import { linkUrl, type OfficialLink, RISK_LINKS } from './risk-links';

// The Risk page (docs/LEGAL.md §5) in the words of docs/design-reference/kit/legal-words.js: the loss first, then the
// sections in the drawing's order. The drawing's two paragraphs marked open, on the plan and on every country's tax
// rule, are true only once the app at /app is open, and join their sections then.

/** The signs of a scam, listed under the section's last paragraph. */
const SIGNS = ['sign1', 'sign2', 'sign3'] as const;

const LIST = 'flex max-w-[29.5em] list-disc flex-col ps-[1.25em] marker:text-ink-3';
const NOTE = 'text-ink-2 text-small';
// A warning's label pads half of what one line leaves of the touch target above and below it (docs/DESIGN.md §8): one
// line fills the target, and a wrapped label keeps the same padding, with its mark beside its first line.
const WARNING = 'block min-h-target w-fit py-[calc((var(--spacing-target)-1lh)/2)]';

/** A Portuguese verb stays on one line with the pronoun joined to it («perder-se»), as the drawing has it. */
const verbWhole = (sentence: string) =>
  sentence.split(/(\p{L}+-se)(?!\p{L})/u).map((part, at) =>
    at % 2 === 1 ? (
      <span key={part} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );

type OfficialAnchorProps = { link: OfficialLink; className?: string; children: ReactNode };
function OfficialAnchor({ link, className, children }: OfficialAnchorProps) {
  return (
    <a href={linkUrl(link, useSiteLanguage())} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}

export type RiskPageProps = { falls: FallsTableProps['rows'] };

/** In Portuguese or in English, the two languages of the public site. */
export function RiskPage({ falls }: RiskPageProps) {
  const language: PageLanguage = useSiteLanguage() === 'pt-PT' ? 'pt-PT' : 'en';
  const t = siteTranslator('legal', language);
  const values = legalValues(ownerValues(language));
  const date = createDateFormatter(localesFor(language, null).ui);
  const [register, ...warnings] = RISK_LINKS;
  const [first] = warnings;
  if (register === undefined || first === undefined) throw new Error('an official link is missing');
  return (
    <LegalFrame
      page="risk"
      index
      lead={verbWhole(t('risk.lead'))}
      sections={[
        {
          id: 'falls',
          title: t('risk.falls.title'),
          body: (
            <>
              <p>{t('risk.falls.p1')}</p>
              <FallsTable rows={falls} language={language} />
            </>
          ),
        },
        { id: 'software', title: t('risk.software.title', values), body: <p>{t('risk.software.p1', values)}</p> },
        {
          id: 'custody',
          title: t('risk.custody.title'),
          body: (
            <>
              <p>{t('risk.custody.p1', values)}</p>
              <p>{t('risk.custody.p2')}</p>
            </>
          ),
        },
        { id: 'status', title: t('risk.status.title'), body: <p>{t('risk.status.p1', values)}</p> },
        {
          id: 'tax',
          title: t('risk.tax.title'),
          body: (
            <>
              <p>{t('risk.tax.p1')}</p>
              <p>{t('risk.tax.p2')}</p>
              <p>{t('risk.tax.p3')}</p>
            </>
          ),
        },
        {
          id: 'scams',
          title: t('risk.scams.title'),
          body: (
            <>
              <p>{t('risk.scams.p1', values)}</p>
              <p>{t('risk.scams.p2', values)}</p>
              <p>{t('risk.scams.p3')}</p>
              <ul className={`${LIST} gap-1.75`}>
                {SIGNS.map((sign) => (
                  <li key={sign}>{t(`risk.scams.${sign}`)}</li>
                ))}
              </ul>
            </>
          ),
        },
        {
          id: 'register',
          title: t('risk.register.title'),
          body: (
            <>
              <p>
                {t.rich('risk.register.p1', {
                  ...values,
                  label: t('risk.links.esma-register'),
                  link: (chunks) => <OfficialAnchor link={register}>{chunks}</OfficialAnchor>,
                })}
              </p>
              <p className={NOTE}>{t('risk.checked', { date: date(register.accessed) })}</p>
            </>
          ),
        },
        { id: 'adviser', title: t('risk.adviser.title'), body: <p>{t('risk.adviser.p1')}</p> },
        {
          id: 'warnings',
          title: t('risk.warnings.title'),
          body: (
            <>
              <p>{t('risk.warnings.p1')}</p>
              <ul className={LIST}>
                {warnings.map((link) => (
                  <li key={link.id}>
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
        },
      ]}
    />
  );
}
