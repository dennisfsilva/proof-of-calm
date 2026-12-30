import { frontPage, type PageLanguage, pageLink } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';
import { SiteFrame } from './frame';
import { PageMain, type Way, WaysOn } from './page';

// The page for a wrong address (ADR-0045 §1): a page of the public site with its header and foot, never an app's
// document. It leads on to the pages most people came for, as far as they are built, and to the front page always.
export function NotFoundPage({ language }: { language: PageLanguage }) {
  const t = siteTranslator('notFound', language);
  const frame = siteTranslator('site', language);
  const built = (name: 'keep' | 'guide'): Way[] => {
    const href = pageLink(name, language);
    return href === null ? [] : [{ href, name: frame(`frame.${name}`), line: t(name) }];
  };
  const ways = [
    ...built('keep'),
    ...built('guide'),
    { href: frontPage(language), name: t('front.name'), line: t('front.line') },
  ];
  return (
    <SiteFrame page={null} language={language}>
      <PageMain title={t('title')} lead={t('lead')}>
        <WaysOn label={t('ways')} ways={ways} />
      </PageMain>
    </SiteFrame>
  );
}
