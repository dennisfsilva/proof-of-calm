import { siteTranslator } from '../../../lib/site-messages';
import type { PartProps } from './hard-day';
import { Part } from './part';

/** The reader's own date, its age and the day it turns 365 days old; so far its heading alone (docs/UX.md §3). */
export function DateSection({ language }: PartProps) {
  return <Part id="h-date" title={siteTranslator('landing', language)('date.title')} />;
}
