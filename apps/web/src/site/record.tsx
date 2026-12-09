// The record page (docs/ROADMAP.md M3; ADR-0045 Deviations of 2026-12-09): the feature's prerendered markup inside the
// site layout without the site line, and the record island loaded by the boot script whenever the build gives one.
// Its coins are those of the published reference closes that the catalogue offers, from the dataset's index the build
// reads (scripts/build.ts: the dataset is data the build serves, and product code reads no file); Portugal's rule and
// card come from the countries' data at the build's day. The trust block closes the main column (docs/LEGAL.md §4).

import type { CountrySite } from '@proofofcalm/app/features/learn/site';
import { type PageCoin, SiteRecordPage } from '@proofofcalm/app/features/record/site';
import { pageCoins } from '@proofofcalm/app/features/record/site/island';
import recordMessages from '@proofofcalm/app/messages/en/record.json';
import { OFFERED } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { DatasetIndexSchema } from '@proofofcalm/data';
import { SiteLayout, SiteMain } from './layout';
import { TrustBlock } from './trust';

/** The coins the page offers: each coin of the dataset's `index` that the catalogue offers, alphabetical by name. */
export function recordCoins(index: unknown): PageCoin[] {
  return pageCoins(DatasetIndexSchema.parse(index), OFFERED);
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
          <SiteRecordPage
            coins={coins}
            portugal={portugal}
            today={today}
            links={{ risk: '/risk', otherAssets: '/en/door/other-assets', keep: '/en/keep' }}
          />
          <TrustBlock />
        </SiteMain>
      </SiteLayout>
    ),
    ...(islands !== undefined && { island: { boot: islands.boot, entry: islands.entries.record } }),
  };
}
