// The keep page (docs/ROADMAP.md M3 Done when 8): the feature's prerendered markup inside the record page's layout,
// its foot the Risk link and the legal pages' links without the site line (docs/LEGAL.md §5), and the keep island
// loaded by the boot script whenever the build gives one: it writes the tab's record as the record file with the
// coins and countries the page carries. Out of search, since it shows only what a tab holds: no row of the table of
// pages names it (lib/site/pages.ts).

import {
  type KeepCountries,
  type PageCoin,
  type PageLanguage,
  RECORD_MESSAGES,
  SiteKeepPage,
} from '@proofofcalm/app/features/record/site';
import { countryRules, GENERIC_COUNTRY, loadProfile, OFFERED } from '@proofofcalm/content';
import { legalPath } from '../../lib/site/pages';
import { SiteLayout, SiteMain } from './layout';
import { PAGE_PREFIX } from './record';

/** Portugal's rules and the generic profile's, which a country of other or none restores under, at their versions. */
export async function keepCountries(): Promise<KeepCountries> {
  const [pt, generic] = await Promise.all(
    ['PT', GENERIC_COUNTRY].map(async (code) => {
      const profile = await loadProfile(code);
      if (profile === null) throw new Error(`The keep page needs the ${code} profile`);
      const rules = countryRules(profile);
      return { code: rules.code, ruleVersion: rules.status.version, holdingRule: rules.holdingRule };
    }),
  );
  if (pt === undefined || generic === undefined) throw new Error('The keep page needs two profiles');
  return { PT: pt, XX: generic };
}

type KeepInput = {
  coins: readonly PageCoin[];
  keep: KeepCountries;
  islands?: { boot: string; entries: { keep?: string | undefined } } | undefined;
  language: PageLanguage;
};

export function recordKeepPage({ coins, keep, islands, language }: KeepInput) {
  const offered = OFFERED.filter((coin) => coins.some((each) => each.id === coin.id));
  return {
    title: RECORD_MESSAGES[language].keep.title,
    body: (
      <SiteLayout siteLine={false}>
        <SiteMain>
          <SiteKeepPage
            links={{ risk: legalPath('risk', language), record: `${PAGE_PREFIX[language]}record`, app: '/today' }}
            coins={offered}
            countries={keep}
            language={language}
          />
        </SiteMain>
      </SiteLayout>
    ),
    ...(islands?.entries.keep !== undefined && { island: { boot: islands.boot, entry: islands.entries.keep } }),
  };
}
