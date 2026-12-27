# Versions and vendor facts for the re-plan, 2026-12-27

Read on 2026-12-27 for the re-plan of M4 and M5 (#932). The market, the law and the look were not read again
(`docs/research/product-rework-2026-12.md`, `docs/research/legal-rework-2026-12.md`, `docs/research/look-2026-12.md`).
Versions come from the npm registry and from each project's GitHub releases, by script; vendor facts come from the
vendor's own page, read once, with its words. "Page of" is the day the page itself names. Dated, never edited.

## 1. Versions

Every entry of the catalog in `pnpm-workspace.yaml` was compared with the newest stable release that is at least three
days old (ADR-0025's release age). Current on 2026-12-27: react and react-dom 19.3.1, @types/react-dom,
babel-plugin-react-compiler, class-variance-authority, clsx, wouter, idb 8.0.4, zod 4.6.7, big.js 7.0.1, serwist and
@serwist/build 9.6.0, esbuild, server-only, eslint-plugin-react-hooks, @mdx-js/rollup, @testing-library/react and
@testing-library/dom, @types/jsdom and date-fns.

| Package | Pinned | Newest in the same major | Latest | What it means for the plan |
|---|---|---|---|---|
| @playwright/test, playwright | 1.64.1 | 1.66.1 (2026-12-17) | the same | New browsers draw differently, and the container image is pinned with it. Before the first new baseline, never between two renders. Images `v1.65.2-noble` and `v1.66.1-noble` exist |
| @lhci/cli | 0.15.1 | 0.18.0 (2026-12-17) | the same | Brings Lighthouse 13.9.0 (from 12.6.1). Clears the advisories that `osv-scanner.toml` accepts until 2027-03-31 for this path. The accessibility weights changed in 13.0.0, and the audits replaced by insights are gone; `resource-summary`, which every script budget reads, is still there in 13.9.0, and so are the four metrics and `errors-in-console` |
| storybook and its three packages | 10.6.2 | 10.6.11 (2026-12-17) | 11.1.0 (2026-12-22) | Stay in 10 through M4: 11.0 is days old, and the story tests are a required check |
| typescript | 6.0.3 | 6.0.3 | 7.1.2 (2026-12-17) | A major of its own, after M4 |
| @base-ui/react | 1.9.0 | 1.10.0 (2026-12-18) | the same | With the controls, before they are restyled |
| tailwindcss, @tailwindcss/vite | 4.3.3 | 4.3.5 (2026-11-06) | the same | With the tokens |
| vite | 8.3.8 | 8.4.6 (2026-12-24) | the same | Weekly update, with the bundle budgets measured |
| vitest and its two packages | 5.0.5 | 5.1.2 (2026-11-25) | the same | Weekly update |
| use-intl, icu-minify | 4.14.9 | 4.16.2, 4.16.0 | the same | Weekly update |
| zustand | 5.0.15 | 5.1.1 (2026-12-22) | the same | Weekly update |
| lucide-react | 1.58.0 | 1.96.0 (2026-12-23) | the same | With the controls |
| @upstash/redis | 1.39.0 | 1.41.1 (2026-11-24) | the same | Weekly update |
| turbo, knip, eslint, @typescript-eslint/parser, @biomejs/biome, dependency-cruiser | see the catalog | newer minors | the same | Weekly update |
| jsdom, fast-check, @types/node, @babel/core, @types/big.js | see the catalog | newer minors where there are any | new majors | Not in M4 |
| pnpm | 12.14.0 | 12.30.1 (2026-12-17) | 12.31.0 (2026-12-25) | Weekly update |

## 2. The dependency scan on `main`

`.github/workflows/osv-scanner.yml` has failed on every push since 2026-12-22 (run 52111902618 on 2026-12-27). Three
advisories, none in what a person loads:

| Advisory | CVSS | Package in the lockfile | Reached through | Fixed in | Newest in the same major |
|---|---|---|---|---|---|
| GHSA-wp8c-jm64-5g84 | 8.7 | parse5 8.0.1 | jsdom | 8.1.1 | 8.1.1 (2026-11-07) |
| GHSA-67xj-gfww-g738 | 5.9 | postcss-selector-parser 7.1.6 | the shadcn command | 7.1.8 | 7.2.1 (2026-11-12) |
| GHSA-fchq-xxfc-3c5m | 3.7 | hono 4.13.16 | the shadcn command | 4.13.26 | 4.13.28 (2026-12-22) |

Each has a fixed release in its own major, so `docs/SECURITY.md` §9 asks for `overrides` and no new exception.

## 3. The host and the repository's move

| Fact | The page's words | Source |
|---|---|---|
| **A Hobby team cannot build from an organization's repository** | "Vercel does not support connecting a project on your Hobby team to Git repositories owned by Git organizations." | https://vercel.com/docs/limits, page of 2026-12-10 |
| The Vercel app has to be installed on the organization | "For a repository that an organization owns, the Vercel GitHub App must be installed on that organization." | https://vercel.com/docs/git/vercel-for-github, page of 2026-12-15 |
| A project is connected to another repository in its settings, under Git | "you can do so from the Git section in the Project Settings" | the same page |
| Pro: USD 20 a month, one deploying seat and USD 20 of usage in it | "$20/month Pro platform fee; Additional paid seats (Owner or Member roles) for $20/month each" | https://vercel.com/docs/plans/pro-plan, page of 2026-12-14 |
| Spending alerts exist, and start at USD 200 | "By default, Vercel enables spend management notifications for new customers at a spend amount of $200 per billing cycle." | the same page |
| Deployments a day: 100 on Hobby, 6,000 on Pro | "Deployments Created per Day \| 100 \| 6000" | https://vercel.com/docs/limits |
| Runtime logs: 1 hour on Hobby, 1 day on Pro, 30 days with Observability Plus | "Runtime logs are stored for 1 hour on Hobby, 1 day on Pro, and for 3 days on Enterprise accounts." | the same page |
| Rate-limit rules: 1 on Hobby, 40 on Pro; from USD 0.50 for a million allowed requests | "Number of rules \| 1 per project \| 40 per project" | https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting, page of 2026-11-20; https://vercel.com/pricing |
| A deploy hook is a secret address; 5 a project, 60 calls an hour | "This allows anyone with the URL to deploy your project, so treat it with the same security" | https://vercel.com/docs/deploy-hooks, page of 2026-12-15 |
| Certificates come from Let's Encrypt, then Google Trust Services, then ZeroSSL | "Vercel uses Let's Encrypt by default for custom domain certificates and fails over automatically to Google Trust Services and then ZeroSSL." A CAA record that allows none of them stops renewal | https://vercel.com/docs/domains/working-with-ssl, page of 2026-12-11 |
| A transferred repository keeps issues, pull requests, stars, secrets, webhooks and deploy keys, and its old address leads to the new one | "All links to the previous repository location are automatically redirected to the new location." A new repository at the old address ends that | https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository |

What it means: the move to an organization can only follow Vercel Pro, and production stops building from the transfer
until the app is installed on the organization and the project is connected again.

## 4. Search engines

| Fact | The page's words | Source |
|---|---|---|
| Every language version names itself and all others, by full address; one-sided tags are ignored | "Each language version must list itself as well as all other language versions." | https://developers.google.com/search/docs/specialty/international/localized-versions |
| `x-default` is for readers whose language no version serves | "The reserved x-default value is used when no other language/region matches the user's browser setting." | the same page |
| A page kept out by `noindex` must not be blocked in robots.txt | "the page or resource must not be blocked by a robots.txt file, and it has to be otherwise accessible to the crawler." | https://developers.google.com/search/docs/crawling-indexing/block-indexing |
| **A first crawl takes days to weeks** | "Crawling can take anywhere from a few days to a few weeks." | https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl |
| A domain property is proven by a DNS record that stays, and can take days to be served | "For manually installed records, it can take up to two or three days for your provider to start serving the record." | https://support.google.com/webmasters/answer/9008080 |
| A sitemap is a hint, named in robots.txt or handed in through the console | "submitting a sitemap is merely a hint" | https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap |

What it means: a page that opens on 28 February is found in March at the earliest, so a tool page that is ready before
that day gains by opening before it, once the owner's steps allow any public page at all.

## 5. What a browser keeps

| Fact | The page's words | Source |
|---|---|---|
| Safari deletes what a script stored after 7 days of use without a tap, click or key on the site; scrolling does not count | "ITP deletes all cookies created in JavaScript and all other script-writeable storage after 7 days of no user interaction with the website." | https://webkit.org/tracking-prevention/ |
| A web app on the Home Screen is exempt, and its data is kept apart from Safari's | "The first-party domain of home screen web applications is exempt from ITP's 7-day cap on all script-writeable storage" | the same page |
| `navigator.storage.persist()` is granted by Safari on signs such as the Home Screen, by Chrome and Edge on use, without a question; Firefox asks the person | "Safari and most Chromium-based browsers, such as Chrome or Edge, automatically approve or deny the request based on the user's history" | https://webkit.org/blog/14403/updates-to-storage-policy/ (2023-08-10); https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria (2026-01-05) |

This agrees with ADR-0067 and `docs/UX.md` §8: install first on an iPhone or iPad, and no text names a number of days.

## 6. Not established

- Scaleway's pages on transactional email (price, where data is stored, whether a list may be written to) refused the
  request (HTTP 403). ADR-0026 names Scaleway as the default provider and was not written for a list; the session that
  prepares the email field reads this by hand first.
- Buttondown is free for the first 100 subscribers (https://buttondown.com/pricing); neither its pricing page nor its
  privacy notice (page of 2026-04-01) says where addresses are stored or whether sign-ups are confirmed by email.
- No Vercel page read today defines commercial use. The terms that keep Hobby non-commercial were read on 2026-12-11
  (ADR-0061, Readings recorded on 2026-12-11).
- No page read today says what Vercel does with a project whose repository is transferred, or whether a ruleset works on
  a public repository of a free organization. Both are checked on the day of the move, before anything else is merged.
- Bing's help page on importing a site from Google's console returned no text.
