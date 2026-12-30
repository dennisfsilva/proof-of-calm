// The record page (docs/ROADMAP.md M3; ADR-0045 Deviations of 2026-12-09): the feature's prerendered markup inside the
// site layout without the site line, and the record island loaded by the boot script whenever the build gives one.
// Its coins are those of the published reference closes that the catalogue offers, from the dataset's index the build
// reads (scripts/build.ts: the dataset is data the build serves, and product code reads no file), and a hidden data
// attribute names the coins a record can hold that the page no longer lists, for the island's lines; Portugal's rule and
// card come from the countries' data at the build's day. The trust block closes the main column (docs/LEGAL.md §4). In
// English at /en/record and in pt-PT at /pt/record, its links staying under its own prefix (ADR-0045, 2026-12-09).

import type { CountrySite } from '@proofofcalm/app/features/learn/site';
import {
  OTHER_LANGUAGE,
  type PageCoin,
  type PageLanguage,
  RECORD_MESSAGES,
  type RecordLinks,
  SiteRecordPage,
} from '@proofofcalm/app/features/record/site';
import { pageCoins, recordableCoins } from '@proofofcalm/app/features/record/site/island';
import { OFFERED } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { DatasetIndexSchema } from '@proofofcalm/data';
import { DOOR_SLUGS } from '../../lib/counts/fields';
import { legalPath } from '../../lib/site/pages';
import { SiteLayout, SiteMain } from './layout';
import { TrustBlock } from './trust';

/** Where each language's record and keep pages live: the prefix that gives the page its language. */
export const PAGE_PREFIX: Readonly<Record<PageLanguage, '/en/' | '/pt/'>> = { en: '/en/', 'pt-PT': '/pt/' };

/**
 * The record page's links under its language's prefix: /pt/record links /pt/keep, /pt/door/<slug> and /pt/price, and
 * at its top its twin in the other language, /en/record.
 */
const recordLinks = (language: PageLanguage): RecordLinks => {
  const prefix = PAGE_PREFIX[language];
  return {
    risk: legalPath('risk', language),
    otherAssets: `${prefix}door/other-assets`,
    keep: `${prefix}keep`,
    doors: DOOR_SLUGS.map((slug) => ({ slug, href: `${prefix}door/${slug}` })),
    price: `${prefix}price`,
    otherLanguage: `${PAGE_PREFIX[OTHER_LANGUAGE[language]]}record`,
  };
};

/** The coins the page offers: each coin of the dataset's `index` that the catalogue offers, alphabetical by name. */
export function recordCoins(index: unknown): PageCoin[] {
  return pageCoins(DatasetIndexSchema.parse(index), OFFERED);
}

/**
 * The coins the keep page writes the record file with: every coin of the dataset's `index` that the catalogue offers,
 * those the page no longer lists included, since a tab's record can still hold one and the app keeps them.
 */
export function keepCoins(index: unknown): PageCoin[] {
  return recordableCoins(DatasetIndexSchema.parse(index), OFFERED);
}

type RecordInput = {
  countries: CountrySite;
  coins: readonly PageCoin[];
  /** The coins a tab's record can hold (`keepCoins`), the listed ones and those the page no longer lists. */
  recordable: readonly PageCoin[];
  today: CalendarDate;
  islands?: { boot: string; entries: { record: string } } | undefined;
  language: PageLanguage;
};

export function recordPage({ countries, coins, recordable, today, islands, language }: RecordInput) {
  const card = countries.cards.get('PT');
  const rules = countries.rules.get('PT');
  const portugal = card !== undefined && rules !== undefined ? { card, rules } : null;
  // The coins a record can hold that the search leaves out, with the name and decimals the island gives their lines.
  const listed = new Set(coins.map((coin) => coin.id));
  const unlisted = recordable.flatMap(({ id, name, decimals }) => (listed.has(id) ? [] : [{ id, name, decimals }]));
  return {
    title: RECORD_MESSAGES[language].page.title,
    description: RECORD_MESSAGES[language].page.description,
    body: (
      <SiteLayout siteLine={false}>
        <SiteMain>
          <div hidden data-unlisted-coins={JSON.stringify(unlisted)} />
          <SiteRecordPage
            coins={coins}
            portugal={portugal}
            today={today}
            links={recordLinks(language)}
            language={language}
          />
          <TrustBlock />
        </SiteMain>
      </SiteLayout>
    ),
    ...(islands !== undefined && { island: { boot: islands.boot, entry: islands.entries.record } }),
  };
}
