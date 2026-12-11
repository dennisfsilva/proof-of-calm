import { Fragment, type ReactNode } from 'react';
import { LEGAL_PAGES, legalPath } from '../../lib/site/pages';
import { englishLang, type SiteLanguage, siteTranslator, useSiteLanguage } from '../../lib/site-messages';

// The site pages before launch: each page's own content, then the footer that every site page
// carries, the one-line disclaimer with a link to the Risk page (docs/LEGAL.md §4) and the legal pages, under /pt/ in
// pt-PT for the four it translates (ADR-0045 Deviations of 2026-12-11).
// The links sit inline in a sentence-like line, so their target size follows the text (WCAG 2.5.8).
// Plain anchors: the site pages are prerendered and ship no script (ADR-0045 §6). The record page drops the line and
// keeps the Risk link (`siteLine` false; ADR-0045 Deviations of 2026-12-09): its door line says what the line says.
// In the legal row, as in the app's (docs/DESIGN.md §8), each item is one inline-block box, its link and the dot a no-break space
// glues after it, and a plain space joins the items, so no line starts with a dot.
const SEPARATOR = '\u00a0·';
// `/` is the English record page alone, so pt-PT's Home leads to its own record page, under its own prefix (ADR-0045,
// Deviations of 2026-12-09; docs/CONTENT-STYLE.md §9); German, set aside (ADR-0061), keeps `/`.
const HOME: Partial<Record<SiteLanguage, string>> = { 'pt-PT': '/pt/record' };

export function SiteLayout({ children, siteLine = true }: { children: ReactNode; siteLine?: boolean }) {
  const language = useSiteLanguage();
  const t = siteTranslator('site', language);
  const legal = siteTranslator('legal', language);
  const links = [
    { path: HOME[language] ?? '/', label: t('home'), lang: undefined },
    ...LEGAL_PAGES.map((page) => ({
      path: legalPath(page.slug, language),
      label: legal(`${page.slug}.title`),
      lang: englishLang(language, `legal.${page.slug}.title`),
    })),
  ];
  return (
    <>
      {children}
      <footer className="mx-auto flex w-full max-w-reading flex-col gap-stack-sm px-gutter pb-stack-lg text-14">
        <p>
          {siteLine && `${t('footer')} `}
          <a href="/risk">{t('risk')}</a>
        </p>
        <nav aria-label={t('legal')}>
          <p>
            {links.map((link, index) => (
              <Fragment key={link.path}>
                {index > 0 ? ' ' : null}
                <span className="inline-block">
                  <a href={link.path} lang={link.lang}>
                    {link.label}
                  </a>
                  {index < links.length - 1 ? SEPARATOR : null}
                </span>
              </Fragment>
            ))}
          </p>
        </nav>
      </footer>
    </>
  );
}

/** The one main column every site page uses. */
export function SiteMain({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="mx-auto flex w-full max-w-reading flex-col gap-stack-lg px-gutter py-stack-lg">
      {children}
    </main>
  );
}
