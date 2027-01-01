import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import type { SiteData } from '../site-data';
import { Part } from './part';

export type PartProps = { language: PageLanguage; data: SiteData };

/** The three samples, each on the day it is told of; so far its heading alone (docs/UX.md §3). */
export function HardDay({ language }: PartProps) {
  return <Part id="h-hard" title={siteTranslator('landing', language)('hard.title')} />;
}
