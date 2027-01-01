// What the pages of the prerender read, loaded once a build (render.tsx).
import { type CountrySite, type LearnSite, loadCountrySite, loadLearnSite } from '@proofofcalm/app/features/learn/site';
import type { KeepCountries, PageCoin } from '@proofofcalm/app/features/record/site';
import { type CountryProfile, loadProfile } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import type { PageLanguage } from '../../lib/site/pages';
import { type Guides, readGuides } from './guides';
import { keepCoins, recordCoins } from './record';
import { keepCountries } from './record-keep';

/**
 * What `scripts/bundle-islands.ts` built: the boot script's fixed text (`BOOT_SCRIPT`, hashed in the CSP) and each
 * island's URL, which the boot script loads from its `data-entry`. Without them their pages are static. `print` is
 * What to keep's; `keep` belongs to "Keep this record".
 */
export type SiteIslands = {
  boot: string;
  entries: { 'holding-date': string; record: string; keep?: string; print?: string };
};

/** What the public pages read: every Learn module, every listed country at the build's day, the record page's coins, and that day. */
export type SiteData = {
  learn: LearnSite;
  countries: CountrySite;
  coins: readonly PageCoin[];
  /** The coins the keep page writes the record file with: the page's coins and those it no longer lists (`keepCoins`). */
  recordable: readonly PageCoin[];
  /** The countries the keep page writes the record file under. */
  keep: KeepCountries;
  /** The day the Portuguese country profile was last reviewed, which the page What to keep says. */
  reviewed: CalendarDate;
  /** The Portuguese country profile in each language, whose rule and conditions the landing page reads. */
  portugal: Readonly<Record<PageLanguage, CountryProfile>>;
  /** The guide to tax in each language it is written in: both, or none while its text is not in the repository. */
  guides: Guides;
  today: CalendarDate;
  islands?: SiteIslands;
};

/**
 * `index` is the dataset's `packages/data/prices/index.json` as the build reads it; without one the page offers no coin.
 * `files` are the guide's texts by path (scripts/guide-files.ts); without them a guide that is built stops the build.
 */
export async function loadSiteData(
  today: CalendarDate,
  islands?: SiteIslands,
  index?: unknown,
  files: Record<string, string> = {},
): Promise<SiteData> {
  const [learn, countries, keep, en, pt] = await Promise.all([
    loadLearnSite(),
    loadCountrySite(today),
    keepCountries(),
    loadProfile('PT', 'en'),
    loadProfile('PT', 'pt-PT'),
  ]);
  if (en === null || pt === null) throw new Error('no country profile for Portugal');
  const reviewed = en.status.lastReviewed as CalendarDate;
  const portugal = { en, 'pt-PT': pt };
  const coins = index === undefined ? [] : recordCoins(index);
  const recordable = index === undefined ? [] : keepCoins(index);
  const island = islands !== undefined && { islands };
  return { learn, countries, coins, recordable, keep, reviewed, portugal, guides: readGuides(files), today, ...island };
}
