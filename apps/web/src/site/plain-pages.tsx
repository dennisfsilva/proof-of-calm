import type { PageLanguage } from '../../lib/site/pages';
import { type SiteLanguage, siteTranslator } from '../../lib/site-messages';
import type { Rendered } from './document';
import { NotFoundPage } from './not-found';
import { OfflinePage } from './offline';

// The two pages a visitor never asks for, which read no site data: the one for a wrong address and the offline one.

/** Built in English alone until the Portuguese site opens; its Portuguese words are ready (docs/UX.md §3). */
export function notFound(language: PageLanguage): Rendered {
  const t = siteTranslator('notFound', language);
  return { title: t('title'), description: t('lead'), look: 'site', body: <NotFoundPage language={language} /> };
}

/**
 * Served by the worker in place of the app: no footer, as the Next host had it, and the theme script, so a session
 * that chose a theme keeps it offline (docs/DESIGN.md §3).
 */
export function offline(language: SiteLanguage): Rendered {
  return { title: siteTranslator('offline', language)('title'), body: <OfflinePage />, themeScript: true };
}
