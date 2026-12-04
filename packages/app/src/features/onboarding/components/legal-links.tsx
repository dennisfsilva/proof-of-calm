import { Fragment } from 'react';
import { useTranslations } from 'use-intl';

// Onboarding's first screen links the legal pages (docs/RELEASE.md, docs/LEGAL.md §5): the Risk page, then the
// pages Settings → About links, with About's labels, paths, order and look, so they are reached before a plan
// exists. Navigation, not a disclosure: no sentence, so it counts toward no budget of docs/LEGAL.md §4. Plain
// anchors to the site pages, as every Risk link in the app; inline in one line, so their target size follows
// the text (WCAG 2.5.8). The messages are onboarding's: Settings' namespace is not loaded on this route. A label
// never breaks (split, it reads as two links), and a no-break space glues each dot to the label before it, so the
// row wraps only after a dot and no line starts with one.

const LINK = 'whitespace-nowrap text-ink underline underline-offset-4 hover:text-ink-2';
const SEPARATOR = '\u00a0· ';
const PAGES = [
  ['disclosure.riskLink', '/risk'],
  ['legal.terms', '/terms'],
  ['legal.privacy', '/privacy'],
  ['legal.cookies', '/cookies'],
  ['legal.contact', '/contact'],
] as const;

export function LegalLinks() {
  const t = useTranslations('onboarding');
  return (
    <nav aria-label={t('legal.label')} className="text-ink-2">
      <p>
        {PAGES.map(([key, path], index) => (
          <Fragment key={key}>
            {index > 0 ? SEPARATOR : null}
            <a href={path} className={LINK}>
              {t(key)}
            </a>
          </Fragment>
        ))}
      </p>
    </nav>
  );
}
