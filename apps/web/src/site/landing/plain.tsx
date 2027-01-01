import { siteTranslator } from '../../../lib/site-messages';
import type { PartProps } from './hard-day';
import { Part } from './part';

/** What the app keeps, reads, leaves out and costs; so far its heading alone (docs/UX.md §3). */
export function WhatItDoes({ language }: PartProps) {
  return <Part id="h-plain" title={siteTranslator('landing', language).rich('plain.title', { br: () => <br /> })} />;
}
