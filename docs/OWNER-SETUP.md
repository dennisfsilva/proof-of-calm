# Owner setup

Steps that need the owner's accounts or decisions. The build session prepares everything in the
repository and lists here what only the owner can do. Each item says why it matters and what the
default is until it is done. Checked on 2026-10-17.

## What falls due when

Since 2026-12-27 the calendar in `docs/PRODUCT.md` §7 sets the days. By the thing that waits for it:

| What waits | The owner's step | Where it is described |
|---|---|---|
| The landing page's sample, in the first week of January | The question to Kraken and Bitstamp whether they allow it, sent from the owner's address; a session drafts it. Without an answer the page shows an earlier day | `docs/LEGAL.md` §9 and `docs/ROADMAP.md` M4, Gates |
| The app's states that no approved screen shows, once they are drawn and by 2027-02-21 | An hour with them, rendered, in both languages | `docs/ROADMAP.md` M4, the second sitting |
| The first public page, which opens once it is ready (aim: late January to early February) and by 2027-02-28 | An address to rent. Your home would do if you run the site from there; renting keeps it off the page. What to take, by our reading and no rule: an office, or a desk of your own in a shared one, with street and number and a contract in your name. What counts is the work you do there. If most of your work on Proof of Calm is done there, it is clearly enough. If more of it is done at home, the question is open: the texts lean to the home, and nobody says how many days are enough. The desk is our default even then, and the risk is yours to weigh: a missing address can cost EUR 2,500 to 50,000, and whether a wrong one counts as missing is not known. Ask before you sign: (1) may my name and this address stand on a public website; (2) which days is the desk mine, and is it always the same one; (3) who signs for registered and court mail in my name, and when do I hear of it; (4) how does the contract renew, and what happens to mail after it ends; (5) what does it cost a month (the EUR 20 to 25 in ADR-0064 was for mail alone). Not a day pass, a post office box («apartado»), or an address only for mail, scans or forwarding; a virtual office («domiciliação») only with a desk you use | `docs/LEGAL.md` §5 and §9, `docs/research/legal-address-2026-12.md` |
| | A mailbox at the domain that somebody reads | §4 |
| | Vercel Pro with its spending alerts, the WAF rule and the deploy hook | §3, and `docs/SECURITY.md` §11 for the alerts |
| | The name, the address and the tax number in the legal texts, the first name on About (`firstName`, beside `name`), and the signature under them | `docs/LEGAL.md` §5 |
| | The points to weigh | `docs/LEGAL.md` §9 |
| | The figures of the June read, confirmed or changed. Without a word they stand as written, and nobody can change them after that day | `docs/PRODUCT.md` §8 |
| | The read of the Portuguese pages, and the first run of `/review-content` | `docs/CONTENT-STYLE.md` §8, item 9, and `docs/CONTENT-OPS.md` §3 |
| | Google Search Console and Bing Webmaster Tools, and the CAA record | §4 |
| | The merges only the owner makes: the rule's words in the country profiles (January) and the guide, which the site does not wait for, the landing page as the home page, the list of pages search engines may see, new baselines | `docs/BUILD-PROMPT.md`, Only the owner |
| | A sentence to the merchants of record, Kraken and Bitstamp for the sale in May: their answers take the longest, and asking costs nothing | `docs/LEGAL.md` §7 |
| The field for two emails a year | The email provider, its sending domain, and where the addresses are kept | §6, §4 and `docs/LEGAL.md` §9 |
| The switch from the planner to the new app, in the second half of February 2027 | A look at their own record in `/app` beside the planner's, before saving anything there. The switch waits for it | `docs/ROADMAP.md` M4, Gates |
| The free app, on 2027-04-01 and not before | The checks on the owner's own devices; the read of the app's Portuguese; whether it shows German dates; the merges of its pictures and of its opening | `docs/RELEASE.md` |
| The move of the repository to an organization, if it is still wanted | Its day: after Vercel Pro is in place, since the free plan cannot build from an organization, and between the two openings, before the launch on Hacker News | `docs/research/replan-facts-2026-12.md` |
| The first sale, about May 2027 | An hour with what no approved screen shows of Plus and of the email field, before it is built; the legal form and the start of activity; invoices and VAT, with the accountant; a merchant of record's yes in writing; the price-data answer for a paid product; the complaints book; a telephone number that buyers see before they order, and the address of the place the business is run from, where a buyer can complain, if it is not the one on the site | `docs/LEGAL.md` §7 and `docs/ROADMAP.md` M5, Gates |

Nothing recurring is paid for before the public site needs it (ADR-0070 item 3). The list to tick is in
`docs/RELEASE.md`.

## 1. GitHub: branch protection and Actions minutes

Done on 2026-10-17: the repository stayed private, on GitHub Pro (monthly), until the visibility
question came back (`docs/LEGAL.md` §9, `docs/RELEASE.md`). On GitHub Free, GitHub refused rulesets on
a private repository (HTTP 403: "Upgrade to GitHub Pro or make this repository public"); Pro allows
them. Since 2026-11-08 the repository is public, from fresh history (ADR-0051): the ruleset `main`
was created again there with the same rules, and it no longer needs Pro; secret scanning, push
protection and Dependabot security alerts are on there since 2026-11-08 (CodeQL is not set up). The
history before that day is in the private dennisfsilva/proof-of-calm-archive. Nothing else on the
account needed Pro (no other private repository has a ruleset, a protected branch, a wiki or Pages),
so the owner cancelled it on 2026-11-08; the account returns to GitHub Free when the paid month ends.

- **Minutes.** Free on the standard runners since 2026-11-08 (ADR-0051); what follows is the
  private repository's. Pro includes 3,000 Actions minutes a month; extra minutes cost $0.006 each on the
  standard Linux runner, capped by an Actions budget (Settings → Billing & Licensing → Budgets and
  alerts). On 2026-10-17, the day M0 was built, 60 CI runs took about 650 minutes (about 11 each).
  From 2026-10-01 to 2026-10-26 all workflows took about 10,900, about 7,900 over the included
  minutes; pushes to `main` that re-ran `stories`, `export-build` and `e2e-visual` on a tree their
  pull request had passed took about 1,400 of them, and dispatches of `ci.yml`, which ran the whole
  gate to get its Lighthouse job, about 2,100; #194 stops both. Which runs skip jobs: the header of
  `.github/workflows/ci.yml`. From 2026-10-27 to 2026-11-05 `lighthouse-vercel.yml` took about 2,840
  minutes, about 2,170 of them on 309 previews of 114 pull requests; since ADR-0024's deviation of
  2026-11-05 it measures production by itself and a preview only by dispatch.
- **The ruleset `main`** (Settings → Rules → Rulesets), created on 2026-10-17 and again in the public
  repository on 2026-11-08: pull requests only,
  merged by rebase, no approval required; required checks `verify`, `stories`, `export-build` and
  `e2e-visual`, with `lighthouse` and `lighthouse-vercel` too until 2026-11-05 (below); force pushes
  and deletion blocked; no bypass,
  for anyone. No code-owner review: the build session commits under the owner's account, and GitHub
  never counts an author's review of their own pull request. Content keeps its human gate in CI,
  which blocks `reviewedBy: agent-draft` on `main` (`docs/CONTENT-OPS.md`). On a pull request the
  OSV scan runs only when dependencies or its workflow change, so it is not required; it also runs on
  every push to `main`, weekly and by hand.
- **Done on 2026-11-05: `lighthouse` and `lighthouse-vercel` left the required checks.** Since
  ADR-0046 the local-build Lighthouse job runs only on pushes to `main` and, by hand, on a branch
  (`lighthouse-branch.yml`, which posts the same `lighthouse` check); a pull request skips it. Since
  ADR-0024's deviation of 2026-11-05, `lighthouse-vercel` reports by itself only on `main`'s head,
  and on a pull request only after a dispatch.

## 2. Renovate

Install the Mend Renovate GitHub app on this repository (free) once its pull requests can pass the
ruleset `main`. Until 2026-11-05 they could not: `lighthouse-vercel` was required (§1) and never
reported on them, since their group branches, `renovate/weekly-minor-and-patch-updates` (39
characters) and `renovate/playwright-and-its-container` (37), exceed the branch-name limit
`CLAUDE.md` sets for Vercel's branch URL, and on Hobby, Vercel builds no commit whose author is
`renovate[bot]` (§3). Neither blocks the ruleset now; their previews stay unmeasured, since no
dispatch can reach them. `renovate.json` sets weekly grouped minor and patch
updates on Monday mornings, three-day release age, majors separate, the Playwright package and its
pinned container together and never automerged. Keep Dependabot **security alerts** on (Settings →
Code security); Dependabot version updates stay off (ADR-0025).

Socket (ADR-0025): not installed, and it stays so, decided on 2026-11-23 on the owner's delegation
of 2026-11-18 (not the owner's own review or signature; ADR-0025, Deviations recorded on
2026-11-23, holds the reasons). OSV-Scanner (`.github/workflows/osv-scanner.yml`) is the only
dependency scanner in CI. To reverse it, install the free Socket GitHub app on this repository.

## 3. Vercel

Done on 2026-10-17: the project `proof-of-calm` (team Incubator, Hobby) builds from the root
directory `apps/web`; with ADR-0045 the preset is Vite with the default install command,
`pnpm build` as the build command and `dist` as the output directory (`apps/web/vercel.json` is
read from the root directory; its `framework`, `buildCommand` and `outputDirectory` override the
dashboard's Framework Preset, Build Command and Output Directory
([Vercel's vercel.json reference](https://vercel.com/docs/project-configuration/vercel-json),
read 2026-10-30), so the project settings need no change);
`main` goes to production and every other branch to a preview.

- Not done yet: the upgrade to Pro, due the day the public site opens, by 2027-02-28 (ADR-0070 item 3,
  which replaces ADR-0064 decision 4; ADR-0061, Readings recorded on 2026-12-11, hold the terms read
  that day, and ADR-0064 the price in euros and the billing terms read on 2026-12-14). Until then the
  project stays on Hobby, nobody is sent to the site and it stays unindexed. It is an item of
  `docs/RELEASE.md`'s launch list. Leave Vercel's Observability Plus add-on off: with it Vercel keeps
  runtime logs for 30 days, and the Privacy page says up to 1 day (`docs/LEGAL.md` §9, L2).
- Not set yet (one rate-limit rule, designed for Hobby on 2026-12-10; the one-rule design stands on
  Pro): the Vercel WAF rate-limit rule per IP that `docs/SECURITY.md` §2 designs (its request-floods
  row owns the paths and the numbers, and names the paths that join the list as each new page is
  built), over the API and the counted paths together; until it exists nothing answers 429 at the edge,
  and the release's load-script check (`docs/RELEASE.md`) waits for it.

- **Done on 2026-11-08 by the owner: the project builds from the public repository** (Project →
  Settings → Git, dennisfsilva/proof-of-calm; ADR-0051). Vercel links a project to a repository's
  GitHub id, not its name, so the rename had left it on dennisfsilva/proof-of-calm-archive.

- Environment variables, Production and Preview: `COINGECKO_API_KEY` (the Demo key, type Secret).
  `ENABLE_EXPERIMENTAL_COREPACK=1` (type Config) was set from the project's creation and removed by
  the owner on 2026-10-20 (one dashboard action, Production and Preview), as decided that day. It
  added nothing: with Corepack disabled, every build log since 2026-10-17 reads "Detected
  pnpm-lock.yaml version 9 … from package.json#packageManager pnpm@12.14.0" and installs with pnpm
  12.14.0, so the `packageManager` field of `package.json` already selects pnpm; after the removal,
  the owner's redeploy of main's 93c6f81 without cache on 2026-10-20 logged the same line with no
  corepack line before it (the tracker, #33). Vercel's documentation (Configuring a Build, the
  Corepack section, last updated 2026-08-28) calls Corepack experimental and says any Node.js
  release may remove it. While the variable was set, each build warned four times "Disabling
  corepack because it may break your project" because Vercel's version check cannot read Turborepo's
  version given as `catalog:` (2.11.8); adding `COREPACK_HOME` to `globalPassThroughEnv` in
  `turbo.json` would have silenced it by turning the experimental tool on, for no gain, so that was
  not done.
- **Done on 2026-12-10 by the owner: the Upstash Redis database (`eu-central-1`) and its pairs**
  (tracker #776). `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set in Vercel's
  Production environment only, never Preview or Development, for the shared "last good" price
  store, the CSP report counts (`docs/SECURITY.md` §3) and the measurement record's counts
  (ADR-0063), before M3's counted doors went live, so gate 1's counts survive a cold start (the
  owner's answer of 2026-12-07, ADR-0061); previews, the e2e runs and local runs count into memory.
  The read-only pair for the weekly report (`tools/counts/report.ts`), `COUNTS_READ_URL` and `COUNTS_READ_TOKEN`, is only in
  `apps/web/.env.local`. Which names are read, and in which environments: `docs/SECURITY.md` §8;
  `.env.example` lists the full shape.
- Not set yet: the deploy hook for the daily production rebuild (`docs/RELEASE.md`). The owner
  creates it in Vercel for `main` and stores its URL as the repository secret
  `VERCEL_DEPLOY_HOOK_URL` with `gh secret set`; the URL has no other protection, so it is kept
  like a password. Until then the public pages keep the date of the last merge's build, and they
  stay out of search; `.github/workflows/daily-rebuild.yml` already runs at 00:17 UTC and ends each
  run green with a notice that the secret is missing. Once the secret is set, a dispatch (`gh
  workflow run daily-rebuild.yml`) proves the hook: the run fails unless production's
  `/risk` names the day, or a later one, in its build-date meta within 20 minutes.
- Before turning on Vercel's Observability Plus, change the Privacy text (`docs/LEGAL.md` §5):
  runtime logs are then kept 30 days, not the 1 day of Pro. Until then the text's 1 day holds.
- Functions run in `fra1` (ADR-0005), pinned in `apps/web/vercel.json`; Hobby allows one region.
- Deployment Protection keeps Vercel Authentication (Standard Protection) on, so a preview needs a
  login. Its "Protection Bypass for Automation" secret, created on 2026-10-17, is in the
  repository's Actions secrets as `VERCEL_AUTOMATION_BYPASS_SECRET` (added again to the public
  repository by the owner on 2026-11-08); `lighthouse-vercel.yml` sends it
  only to `proof-of-calm-…-incubating.vercel.app` hosts, so a renamed project or team slug needs that
  check changed too (ADR-0024). The job starts from Vercel's own commit status and measures each
  deployment at its branch URL. The same file's `preview-checks` job sends the same secret to the
  same hosts, on a dispatch with `checks=true` only and never to the production deployment, to run
  the request-level specs and `apps/web/e2e/deployment.spec.ts` against a preview (commit status
  `preview-checks`; the command is in `CLAUDE.md`).
- Vercel builds a commit only when GitHub links its author to the owner of the Hobby team: the
  commit email (`git config user.email`) must be a verified address of the owner's GitHub account.
  Otherwise every deployment reports "Deployment was blocked" while CI stays green; the address in
  use was added on 2026-10-17.

## 4. The domain: proofofcalm.com

Done on 2026-10-17 at Spaceship, which serves the domain's DNS (`launch1` and
`launch2.spaceship.net`): the apex serves the production deployment over HTTPS and `www` redirects
to it with a 308 (`docs/RELEASE.md`). Until launch `/` serves the English record page, `noindex` (ADR-0045 Deviations of 2026-12-11), and the app
sends `X-Robots-Tag: noindex, nofollow` everywhere.

| Type | Name | Value |
|---|---|---|
| A | `@` | `216.198.79.1` |
| CNAME | `www` | `c36305cf4709c593.vercel-dns-017.com`, the project's own target in Vercel's Domains settings |
| TXT | `@` | `v=spf1 -all` |
| TXT | `_dmarc` | `v=DMARC1; p=reject; adkim=s; aspf=s` |

`proofofcalm.app`, also at Spaceship, redirects permanently to `proofofcalm.com` (`docs/GROWTH.md`
§2.6): it and `www.proofofcalm.app` are domains of the same Vercel project that answer with a 308
keeping the path and the query, and they carry the same four records as the table above. Browsers
reach `.app` addresses over HTTPS only (the ending is on the HSTS preload list), which the parking
page Spaceship served before did not offer; Vercel issues the certificates. Spaceship's form refuses
a null MX (`MX 0 .`), so the domain has no MX record and mail sent to it is not delivered.

- The mail records went in at M0 so the domain ages before the first email (`docs/ROADMAP.md` M0). The apex sends no
  mail, so it says so; the sending subdomain `mail.proofofcalm.com` gets its own SPF, DKIM and a `p=none` DMARC record
  from the mail provider before the first email (ADR-0026, `docs/RELEASE.md`). Add `rua=mailto:<address>` to the DMARC
  record once a mailbox exists for aggregate reports.
- `security@proofofcalm.com` is already published: it is the `Contact` of the live `security.txt`,
  and the contact page promises an acknowledgement within 72 hours. Until it has a mailbox, which
  needs an MX record (above), reports sent to it are not delivered. The mailbox comes with the public
  site, by 2027-02-28 (ADR-0070 item 3), since who runs the site and how to reach them is due from
  the first public page (ADR-0069, line 7). Until then the contact page's promise to acknowledge a
  report within 72 hours has no mailbox behind it; the owner accepted that on 2026-12-14.
- Before launch: a CAA record for the certificate authority Vercel uses (Let's Encrypt issued the
  certificate of 2026-10-17), and `security@`, `privacy@` and a contact address that are read
  (`docs/LEGAL.md` §5, `docs/RELEASE.md`).
- Before the public pages are indexed (`docs/RELEASE.md`): Google Search Console with the domain as a
  Domain property, verified by a DNS TXT record at Spaceship that stays in place, and Bing Webmaster
  Tools (`docs/GROWTH.md` §4.1). Both need the owner's accounts; until then nothing reports how
  search reads the pages.
- Each January: delete the support mail of every person whose last message came in the third year
  before or earlier (in January 2030, those whose last message is from 2027 or before;
  `docs/LEGAL.md` §5 and §9, the owner's decision of 2026-12-10). Until a mailbox exists there is
  nothing to delete.

## 5. Keys and accounts

- CoinGecko: done on 2026-10-17; the Demo key (free, attribution required, ADR-0036) is in Vercel,
  and for local work in `apps/web/.env.local`.
- Optional: Turborepo remote cache (`TURBO_TOKEN`, `TURBO_TEAM` as repository secrets) to shorten CI.
  `ci.yml` does not pass them to its steps yet, so the secrets alone change nothing.

## 6. Still open from the planning sessions

- The owner's name question is answered: the name stays, no trade mark is filed for now, and it
  comes back at the first revenue (ADR-0066 item 9). The TMview search was done on 2026-11-09
  (`docs/research/trademark-search.md`).
- The answers to the letters to Kraken and Bitstamp (ADR-0036), drafted as
  `docs/research/letters/kraken.md` and `docs/research/letters/bitstamp.md`: sent on 2026-11-09,
  Bitstamp's to partners@bitstamp.net and Kraken's through Kraken Institutional's contact form; the
  answers are recorded in ADR-0036 when they arrive. Bitstamp answered by 2026-11-23 (ADR-0036's
  Reading of 2026-11-23): non-commercial use, an attestation letter to follow, its history later.
  Kraken's letter, resent on 2026-11-26 to its market data address
  (`docs/research/letters/kraken-market-data.md`), was answered the same day (ADR-0036's Reading of
  2026-11-27). Kraken allows collecting its data, keeping it in a private store and using figures
  computed from the reference closes, such as per cent changes and drawdowns. Kraken answered the
  four questions of the owner's reply yes on 2026-11-27 (ADR-0036's Reading of 2026-11-30), so
  showing and publishing the reference closes waits for nothing from Kraken. Bitstamp's attestation
  keeps this item open. When it arrives, the owner's reply carries one sentence on the past second reads of
  Bitstamp, which a session drafts then, and the reuse question is asked again (the owner's answers of
  2026-12-10, ADR-0036's Reading of that day).
- **Done on 2026-12-10 by the owner: the data pull request's token** (ADR-0059, The owner's item;
  decided 2026-12-03). The fine-grained token reaches only dennisfsilva/proof-of-calm, with Contents
  and Pull requests read and write, and expires on 2027-12-10: renew it by then. It is saved as
  `DATA_PR_TOKEN` in the private repository's Actions secrets, and auto-merge was turned on for this
  repository the same day, on the owner's yes (`tools/data/daily.md`, The data pull request).
- The email provider's pick (ADR-0026), before the list of two emails a year opens on the public site (ADR-0067 item 9);
  the `Mailer` port makes it a one-file change.
