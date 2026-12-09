// The keep page (docs/ROADMAP.md M3 Done when 8): the feature's prerendered markup inside the record page's layout,
// its foot the Risk link and the legal pages' links without the site line (docs/LEGAL.md §5). No island yet, so the
// page carries no script; out of search whatever the public pages' switch says, as one of NOINDEX_PAGES
// (lib/site/indexing.ts), since it shows only what a tab holds.

import { SiteKeepPage } from '@proofofcalm/app/features/record/site';
import recordMessages from '@proofofcalm/app/messages/en/record.json';
import { SiteLayout, SiteMain } from './layout';

export function recordKeepPage() {
  return {
    title: recordMessages.keep.title,
    body: (
      <SiteLayout siteLine={false}>
        <SiteMain>
          <SiteKeepPage links={{ risk: '/risk', record: '/en/record', app: '/today' }} />
        </SiteMain>
      </SiteLayout>
    ),
  };
}
