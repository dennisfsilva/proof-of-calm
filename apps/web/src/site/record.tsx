// The record page (docs/ROADMAP.md M3; ADR-0045 Deviations of 2026-12-09): the feature's prerendered markup inside the
// site layout without the site line, and the record island loaded by the boot script whenever the build gives one.
// Its coins are those of the published reference closes that the catalogue offers, read from the dataset's index at
// the build; Portugal's rule and card come from the countries' data at the build's day.

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CountrySite } from '@proofofcalm/app/features/learn/site';
import { type PageCoin, SiteRecordPage } from '@proofofcalm/app/features/record/site';
import { pageCoins } from '@proofofcalm/app/features/record/site/island';
import recordMessages from '@proofofcalm/app/messages/en/record.json';
import { OFFERED } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { DatasetIndexSchema } from '@proofofcalm/data';
import { SiteLayout, SiteMain } from './layout';

// The dataset's index, four folders up from this module and from the prerender's build of it (server-dist/site/), a
// file read rather than an import, since the dataset is data the build serves, not product code.
const INDEX = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'packages/data/prices/index.json');

/** The coins the page offers: each coin of the published closes that the catalogue offers, alphabetical by name. */
export async function loadRecordCoins(): Promise<PageCoin[]> {
  return pageCoins(DatasetIndexSchema.parse(JSON.parse(await readFile(INDEX, 'utf8'))), OFFERED);
}

type RecordInput = {
  countries: CountrySite;
  coins: readonly PageCoin[];
  today: CalendarDate;
  islands?: { boot: string; entries: { record: string } } | undefined;
};

export function recordPage({ countries, coins, today, islands }: RecordInput) {
  const card = countries.cards.get('PT');
  const rules = countries.rules.get('PT');
  const portugal = card !== undefined && rules !== undefined ? { card, rules } : null;
  return {
    title: recordMessages.page.title,
    body: (
      <SiteLayout siteLine={false}>
        <SiteMain>
          <SiteRecordPage coins={coins} portugal={portugal} today={today} links={{ risk: '/risk' }} />
        </SiteMain>
      </SiteLayout>
    ),
    ...(islands !== undefined && { island: { boot: islands.boot, entry: islands.entries.record } }),
  };
}
