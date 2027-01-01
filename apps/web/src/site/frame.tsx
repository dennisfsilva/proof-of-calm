import { BRAND } from '@proofofcalm/app/lib/brand';
import type { CalendarDate } from '@proofofcalm/core';
import { Mark } from '@proofofcalm/ui/components/mark';
import { TextLink } from '@proofofcalm/ui/components/text-link';
import { Fragment, type ReactNode } from 'react';
import {
  frontPage,
  type LegalSlug,
  legalPath,
  type PageLanguage,
  type PageName,
  pageLink,
  pagePath,
} from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';
import { longDate } from './long-date';
import { whole } from './page';

// The header and the foot of the public site (docs/UX.md §3, docs/DESIGN.md §8). Every address comes from the table of
// public pages, so a link appears on every page once its page is built, and a row of links is there only at a width that
// shows one of them. Nothing stands between two links but room (docs/BRAND.md §4). From 900 px the page's side is 56 px.
// On paper only the site's name stays of the two, all text is in ink, and the lines are the darker ones. The pages that ask
// for it have their address there too, at the right of the name.

type FrameLink = { href: string; label: string; current?: boolean; className?: string };

const OTHER = {
  en: { language: 'pt-PT', name: 'Português' },
  'pt-PT': { language: 'en', name: 'English' },
} as const;

/** Said in English on every page (docs/BRAND.md). A line breaks after a sentence, and inside one only where it holds none. */
const MOTTO = ['Proof of work.', 'Proof of stake.', 'Proof of calm.'];

export function Motto({ className }: { className: string }) {
  return (
    <p lang="en" className={`font-serif font-strong ${className}`}>
      {MOTTO.map((sentence, index) => (
        <Fragment key={sentence}>
          {index > 0 && ' '}
          {whole(sentence)}
        </Fragment>
      ))}
    </p>
  );
}

/** The page being read, in the header alone; in the foot its link looks like the others. */
const EMPHASIS = 'aria-[current=page]:font-strong aria-[current=page]:text-ink';
/**
 * Room at a link's sides that moves no letter, so a short word ("Risk") is 44 px wide as well (docs/DESIGN.md §6). It is
 * at most half the gap between two links, so their boxes never meet; the header's gap is smaller on the narrowest screens.
 */
const FOOT_LINK = '-mx-2 px-2';
const HEADER_LINK = `${FOOT_LINK} max-[372px]:-mx-1.5 max-[372px]:px-1.5 min-[56.25rem]:text-body`;
/** A link of the header that a phone has in the foot alone, and a row that holds only such links. */
const FROM_900 = 'max-[56.25rem]:hidden';

function Links({ links, quiet }: { links: readonly FrameLink[]; quiet: boolean }) {
  return links.map(({ label, current = false, className = '', ...link }) => (
    <TextLink
      key={link.href}
      {...link}
      quiet={quiet}
      aria-current={current ? 'page' : undefined}
      className={`${quiet ? `${EMPHASIS} ${HEADER_LINK}` : `${FOOT_LINK} [nav>&]:font-medium`} ${className}`}
    >
      {label}
    </TextLink>
  ));
}

type SiteFrameProps = {
  /** The page being read; null for one that is not in the table, as the wrong address is. */
  page: PageName | null;
  language: PageLanguage;
  /** The motto over the foot's sentence: the landing page, Pricing and About alone (docs/UX.md §3). */
  motto?: boolean;
  /** False where the page has the two tools just above its foot, as the landing page does until the app opens. */
  tools?: boolean;
  /** The page's address in the header, on paper alone: where the sheets come from. */
  source?: boolean;
  /** The day the page counts to, after that address: the build's, and the reader's once the page's script has run. */
  day?: CalendarDate;
  children: ReactNode;
};

export function SiteFrame(props: SiteFrameProps) {
  const { page, language, motto = false, tools = true, source = false, day, children } = props;
  const t = siteTranslator('site', language);
  const legal = siteTranslator('legal', language);
  const built = (name: PageName, label: string, className = ''): FrameLink[] => {
    const href = pageLink(name, language);
    return href === null ? [] : [{ href, label, current: name === page, className }];
  };
  // Contact, Privacy and Risk stand on every page (docs/LEGAL.md §5).
  const owed = (name: LegalSlug): FrameLink => ({
    href: legalPath(name, language),
    label: legal(`names.${name}`),
    current: name === page,
  });
  const pricing = built('pricing', t('frame.pricing'));
  const forTax = tools ? [...built('keep', t('frame.keep')), ...built('guide', t('frame.guide'))] : [];
  const more = [
    ...pricing,
    ...built('help', t('frame.help')),
    ...built('about', t('frame.about')),
    owed('risk'),
    owed('contact'),
    owed('privacy'),
  ];
  const other = OTHER[language];
  const address = source && page !== null ? pageLink(page, language) : null;
  // A page with no address in the other language, as the two answers about shares and ETFs, names no other language.
  const alone = page !== null && pagePath(page, other.language) === null;
  const first = [...pricing, ...built('help', t('frame.help'), FROM_900)];
  const onPhone = !alone || first.some(({ className }) => className !== FROM_900);
  const otherLanguage = (className: string) => (
    <TextLink
      quiet
      href={(page && pageLink(page, other.language)) ?? frontPage(other.language)}
      lang={other.language}
      hrefLang={other.language}
      className={className}
    >
      {other.name}
    </TextLink>
  );
  return (
    <div className="flex min-h-screen flex-col print:block print:min-h-0 min-[56.25rem]:[--pad:3.5rem] print:[--ink-2:var(--ink)] print:[--line:var(--line-2)]">
      <header className="relative flex min-h-15 flex-wrap items-center justify-between gap-x-4 px-pad pt-1 min-[56.25rem]:min-h-21 print:min-h-0 print:items-baseline-last print:gap-y-1 print:px-0 print:pt-0 print:pb-3.5">
        <a
          href={frontPage(language)}
          aria-current={page !== null && pageLink(page, language) === frontPage(language) ? 'page' : undefined}
          className="inline-flex min-h-target items-center gap-2.5 font-serif font-strong text-lead tracking-heading no-underline max-[372px]:gap-1.5 max-[372px]:text-body print:min-h-0"
        >
          <Mark size={30} />
          {BRAND.name}
        </a>
        {(first.length > 0 || !alone) && (
          <nav
            aria-label={t('frame.nav')}
            className={`flex flex-wrap gap-x-4.5 max-[372px]:gap-x-3 min-[56.25rem]:gap-x-7 print:hidden ${onPhone ? '' : FROM_900}`}
          >
            <Links quiet links={first} />
            {!alone && otherLanguage(HEADER_LINK)}
          </nav>
        )}
        {/* Not displayed on a screen, so no screen reader meets it there. Where the row has no room for both, it goes under the name. */}
        {address !== null && (
          <div className="hidden text-small leading-none print:block">
            {new URL(BRAND.origin).host + address}
            {day && (
              <>
                {'\u{a0}· '}
                <span data-page-day="" className="whitespace-nowrap">
                  {longDate(language)(day)}
                </span>
              </>
            )}
          </div>
        )}
      </header>
      {children}
      <footer className="mt-16 border-line border-t px-pad pt-6 pb-8 min-[56.25rem]:mt-24 min-[56.25rem]:pt-7.5 min-[56.25rem]:pb-10 print:hidden">
        {/* From 900 px one row, until larger text leaves the longest sentence of the motto less than its width: then the links go under it as a whole. */}
        <div className="grid gap-x-12 gap-y-4.5 min-[56.25rem]:flex min-[56.25rem]:flex-wrap min-[56.25rem]:items-center">
          <div className="min-w-0 min-[56.25rem]:flex-[1_1_11.75rem]">
            {motto && <Motto className="text-title min-[56.25rem]:text-head" />}
            <p className="text-balance text-ink-2 text-small">{t('frame.foot')}</p>
          </div>
          <div className="grid min-w-0 gap-0.5 min-[56.25rem]:ml-auto min-[56.25rem]:justify-items-end">
            {forTax.length > 0 && (
              <nav aria-label={t('frame.tools')} className="flex flex-wrap gap-x-5.5">
                <Links quiet={false} links={forTax} />
              </nav>
            )}
            <nav aria-label={t('frame.more')} className="flex flex-wrap gap-x-5.5 min-[56.25rem]:justify-end">
              <Links quiet={false} links={more} />
              {!alone && otherLanguage(FOOT_LINK)}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
