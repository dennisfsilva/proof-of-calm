import { BRAND } from '@proofofcalm/app/lib/brand';
import type { ReactNode } from 'react';
import { type LegalSlug, legalPath } from '../../lib/site/pages';
import { englishLang, type SiteLanguage, siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import messages from '../../messages/en.json';
import ptMessages from '../../messages/pt-PT.json';
import { SiteMain } from './layout';
import { unbroken } from './long-text';

// A legal page in the old look: its title and its lead over what the page passes (docs/LEGAL.md §5). The footer of the site layout carries
// the disclaimer line (§4).
export function legalTitle(slug: LegalSlug, language: SiteLanguage = 'en'): string {
  return siteTranslator('legal', language)(`${slug}.title`);
}

/**
 * The identity fields the owner may leave empty while no activity is opened (docs/LEGAL.md §5): Contact then shows no
 * line for them. Every other field is required once the owner fills the file in.
 */
export const OPTIONAL_OWNER_FIELDS = ['vat', 'register', 'manager'] as const;

/** An owner value that holds nothing but white space counts as empty, on the page and in the owner-file test alike. */
export const emptyOwnerValue = (value: string) => value.trim() === '';

/**
 * The values every legal message may use: the product's name and the identity fields the owner fills in before the
 * pages are published (docs/LEGAL.md §5), each a visible `[Owner: …]` placeholder under `legal.owner` until then.
 * A test passes another owner file. `unbrokenProduct` is the name with no-break spaces, for a title.
 */
export function legalValues(
  owner: typeof messages.legal.owner = messages.legal.owner,
): typeof messages.legal.owner & { product: string; unbrokenProduct: string } {
  return { ...owner, product: BRAND.name, unbrokenProduct: BRAND.name.replaceAll(' ', '\u{a0}') };
}

/**
 * The owner fields written in words, which pt-PT.json holds in Portuguese (ADR-0045 Deviations of 2026-12-11); the
 * others (name, address, e-mails, NIF, VAT, register, manager) have no words and are shared from en.json.
 */
export const WORDED_OWNER_FIELDS = ['legalForm', 'mailHost', 'date'] as const;

/** The owner file a language's pages read: en.json's, with pt-PT.json's worded fields over it in pt-PT. */
export function ownerValues(language: SiteLanguage): typeof messages.legal.owner {
  return language === 'pt-PT' ? { ...messages.legal.owner, ...ptMessages.legal.owner } : messages.legal.owner;
}

type LegalPageProps = { slug: LegalSlug; children?: ReactNode };

export function LegalPage({ slug, children }: LegalPageProps) {
  const language = useSiteLanguage();
  const t = siteTranslator('legal', language);
  return (
    <SiteMain>
      <h1 className="text-28" lang={englishLang(language, `legal.${slug}.title`)}>
        {t(`${slug}.title`)}
      </h1>
      <p lang={englishLang(language, `legal.${slug}.lead`)}>{t(`${slug}.lead`, { product: BRAND.name })}</p>
      {children}
    </SiteMain>
  );
}

/**
 * A link to another legal page in the page's language, labelled with its title, on a line of its own. In a language
 * whose legal pages stay English (German), a title the language translates (Risk's) carries that language's mark.
 */
export function LegalLink({ slug }: { slug: LegalSlug }) {
  const language = useSiteLanguage();
  const path = legalPath(slug, language);
  const lang = language === 'en' ? undefined : (englishLang(language, `legal.${slug}.title`) ?? language);
  return (
    <p>
      <a href={path} lang={lang} className="text-ink underline underline-offset-4 hover:text-ink-2">
        {legalTitle(slug, language)}
      </a>
    </p>
  );
}

/** The line on a legal page's version: the date the owner publishes it, in English but in pt-PT. */
export function LegalVersion({ className = 'text-13 text-ink-2' }: { className?: string }) {
  const language = useSiteLanguage();
  return (
    <p className={className} lang={englishLang(language, 'legal.version')}>
      {unbroken(siteTranslator('legal', language)('version', legalValues(ownerValues(language))))}
    </p>
  );
}
