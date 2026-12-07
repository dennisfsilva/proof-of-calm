# ADR-0059: The private job proposes the dataset to `main` by a pull request, with one fine-grained token of the owner's

Status: Accepted · Date: 2026-12-03 · Deciders: taken without the owner under the owner's rule for the unattended M2 run (decide and record; the owner confirms it at the end of M2), from the design check of the scheduled refresh (a planner, two blind designers, a judge who checked every claim against the code, the live settings and the vendors' pages, and counsel; #672, 2026-12-03) · Supersedes in part ADR-0058 (Decision 3: nothing for the owner to create) · Amends ADR-0037 (the weekly re-read and the commit to `main`) · Reads ADR-0036 (the letters; its Reading of 2026-12-03 on the day guard and the past second reads)

## Context

M2 asks for the published dataset "refreshed by the scheduled job". The private job (ADR-0058)
appends each day's closes to the private store in dennisfsilva/proof-of-calm-closes; a session
refreshes `packages/data/prices` by hand with `tools/data/dataset.ts` and `tools/data/ecb.ts` and a
pull request (ADR-0037's Deviation of 2026-12-01, D7). `main` takes changes only through a pull
request whose four required checks pass, with no approval and no bypass actor. ADR-0058 Decision 3
gave the owner nothing to create. The letters describe reading each exchange's previous day's candle
once a day per pair (`docs/research/letters/bitstamp.md`,
`docs/research/letters/kraken-market-data.md`). Kraken's yes covers its public OHLC endpoint at one
request a second from one address, never spread over several addresses, which covers re-reading its
latest 720 candles per pair (ADR-0036's Reading of 2026-11-27). On 2026-11-27 and 2026-12-01 the
private job read both exchanges' pairs a second time on the same day, and the public dry runs read
them from 2026-11-27 to 2026-12-02; ADR-0036's Reading of 2026-12-03 records those runs.

The vendors' pages, read on 2026-12-03 (none carries a date):

- G1, https://docs.github.com/en/actions/concepts/security/github_token: "The token's permissions
  are limited to the repository that contains your workflow."; "When a workflow using
  `GITHUB_TOKEN` creates or updates a pull request, the resulting `pull_request` event creates
  workflow runs in an approval-required state."
- G2, https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow:
  "Using one of these alternatives also lets `pull_request` workflows run automatically (without
  the approval prompt described above) when the pull request is created or updated by automation."
- G3, https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository:
  "workflows are not allowed to create or approve pull requests" (the default).
- G4, https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/automatically-merging-a-pull-request:
  "Auto-merge merges a pull request automatically after all required reviews and status checks
  pass."; "Before you use auto-merge, it must be enabled for the repository."
- G5, https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks:
  "the workflow run must be triggered by one of these events:" push, pull_request,
  pull_request_review, pull_request_target, deployment, deployment_status.
- G8, https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens:
  "Integer between 1 and 366, or `none`"; "The token will only be able to access resources owned
  by the selected resource owner."
- V1, https://vercel.com/docs/limits: "You are able to deploy `100` times every `86400` seconds (1
  day)."
- V2, https://vercel.com/docs/deployments/troubleshoot-project-collaboration: "To deploy commits
  under a Hobby team, the commit author must be the owner of the Hobby team containing the Vercel
  project connected to the Git repository."

## Options considered

1. **The private job pushes with its own `GITHUB_TOKEN`.** It cannot: the token reaches only the
   private repository (G1).
2. **A workflow of this repository opens the pull request with this repository's `GITHUB_TOKEN`.**
   Opening it needs the setting G3 names widened, and its checks wait until a person approves them
   (G1), so nothing merges unattended.
3. **A dispatched run proves the pull request.** A dispatched run's checks do not count as required
   checks (G5), and the dispatch needs a credential of its own.
4. **A public scheduled job reads the exchanges and writes the dataset itself.** It reads every pair
   a second time each day from a second address, against both letters, and its closes drift from
   the store's, which `tools/data/dataset.ts` refuses as a change of sources. No public run reads an
   exchange (ADR-0036's Reading of 2026-12-03).
5. **A deploy key or a GitHub App.** A deploy key pushes but opens no pull request and has no
   expiry date. A GitHub App's installation tokens expire after 1 hour, but the App and its private
   key are more for the owner to create and hold. Weighed again at the move to the organisation.
6. **One fine-grained token of the owner's account.** Chosen: its pull requests run their checks
   without approval (G2), it reaches one repository (G8), and it expires.

## Decision

1. **The credential.** One fine-grained token of the owner's account: "Only select repositories",
   dennisfsilva/proof-of-calm; Contents and Pull requests read and write; no Workflows permission;
   366 days. It is to be held only as the Actions secret `DATA_PR_TOKEN` of the private repository
   and read by one step of a job that runs no code of this repository. It will be able to push any
   branch except `main`, push tags, and open, label and merge a pull request whose checks pass; it
   will not reach `main` directly, the settings, the ruleset, the secrets, the workflow files or the
   store. A stolen token could merge a passing branch of its own, so it is never to sit on a runner
   that has run repository code. It is to be renewed by its expiry date, which the tracker #23 will
   record, and at once on any suspicion.
2. **Reads (ADR-0036's Reading of 2026-12-03).** The private job takes at most one delivered answer
   per exchange and pair a UTC day. A step pins the UTC day and both daily steps take it. A day guard
   sends nothing once the store holds yesterday's close for that exchange or for one whose step runs
   after it. An exchange's same-day mark is written at its first delivered answer, a successful read
   or a 200 answer the reader refuses as malformed, and holds even when the store's commit or push
   then fails; an HTTP error status, a rate limit, Kraken's error array, a timeout or a network
   failure delivers no candle and writes no mark, so a later run that day may read again. Kraken
   takes one request per pair, one a second, from one address.
3. **No weekly job.** Each day's first run re-reads Kraken's latest 720 candles per pair, more than
   365 days, which Kraken's yes covers (ADR-0036's Reading of 2026-11-27: its public OHLC endpoint,
   at most one request a second per address), and the store's merge counts a changed close as
   revised without storing it. Bitstamp's past candles are never read again. The ECB's whole file
   is read on each run, and `tools/data/ecb.ts` refuses a changed committed rate. `tools/data/dataset.ts` counts the committed days whose close a
   run changes while their sources stay the same (`revised`). Every output line is a count.
4. **The jobs.** After the store's commit, the private job writes the dataset and the ECB's rates
   and passes the folder to a second job, `publish`, as a private artefact kept 1 day. `publish`
   runs on a fresh runner with no permissions of its own and checks out this repository at the
   commit the first job read, without keeping a credential. One bash step, the only one given
   `DATA_PR_TOKEN`, uses git with hooks off and gh from the runner image, and no pnpm, node or
   repository script. Unchanged against `main`, it prints `publish: unchanged`; the same as the
   open data pull request, `publish: no change since #<n>`; without the secret, it ends with a
   notice naming the count of changed files and exits 0.
5. **The proposal.** One commit authored by the owner's noreply address (V2), with the subject
   `chore(data): add the reference closes through <last close day> and the ECB's rates through <last rate day>`,
   pushed with a lease to the fixed branch `data/closes` (planned: M2), and one pull request labelled
   `bot`, opened only when none from this repository has that head.
6. **What goes out.** The artefact and the pull request hold only the published file names
   (`<COIN>-EUR.json`, `EUR-USD.json`, `EUR-GBP.json`, `EUR-CHF.json`, `index.json`), counts,
   dates, a private run id and one fixed sentence that points to `packages/data/DATA-LICENSE.md`
   for the terms, with no status or approval word. Both jobs refuse any other entry; no close,
   volume or per-pair line appears in the commit, the body, a log or a notice.
7. **Revisions and sources.** A change between one and two sources on a published day never
   reaches `main`, by a session either: Kraken's close and the two-source mean together would show
   Bitstamp's close. A revised close with the same sources goes out only in a data pull request the
   job labels `needs-owner`; the owner merges it after a session's tier-2 review and an ADR-0036
   Reading with counts. Sessions never merge `needs-owner`.
8. **Merge.** With `0 revised` and no `needs-owner` label, the job arms auto-merge by rebase
   on the pushed commit (G4), and the pull request merges after the four required checks with no
   tier review: CI and the writers' refusals are its proof. This amends the lesson on
   `packages/data` in `docs/BUILD-PROMPT.md`; the red-day line `packages/data/README.md` asks of a
   refresh stays with hand refreshes and each stage audit. A refused auto-merge prints a notice and the pull request
   waits; a failed check leaves the merge armed.

**The owner's item.** One yes covering three things: create the token above and save it as
`DATA_PR_TOKEN` in the private repository; let the data pull requests and their merges run under
the owner's account; and allow auto-merge on this repository, which a session then turns on. The
setting "Allow GitHub Actions to create and approve pull requests", the default read permissions,
the ruleset and the deletion of merged branches stay as they are; a session creates the labels.
Until the token exists, every branch of the refresh still merges, the private job writes the
dataset each day and ends `publish` with its notice, sessions keep the hand refresh (ADR-0037's
Deviation of 2026-12-01), and M2's "refreshed by the scheduled job" waits for the token.

## Consequences

- **Vercel.** Each data merge costs two deployments, the branch's preview and production, of
  Hobby's 100 a day (V1); on a day at that cap, production waits for the next deployment.
- **Actions.** The private job takes about 8 minutes a run, about 240 minutes a month: about USD
  1.44 of the included USD 12 at USD 0.006 a minute (ADR-0058 Decision 1's billing page). Public
  runs are free: about 60 runner-minutes per data pull request and 16 to 76 on `main`.
- Unverified until the first merge: whether the auto-merge's push starts `main`'s Actions runs.
  Vercel deploys from the push either way.
- A missed day heals through Kraken's window; Bitstamp's close for that day is lost, so the day is
  Kraken's own close. A day whose store and `main` disagree on sources is refused, the run turns
  red, and a session decides with a Reading.
- The secrets of ADR-0037's Consequences are to gain `DATA_PR_TOKEN`, held in the private
  repository once the owner creates it.
- ADR-0058's Consequence "The owner's list gains no item beyond the optional budget" no longer
  holds: the list gains the token.

## Disagreement

None.

## Corrections recorded on 2026-12-03

- **2026-12-03.** Decision 2's "delivers no candle and writes no mark, so a later run that day may
  read again" does not describe what the job does: such a failure leaves the day open only while no pair of
  that exchange has delivered an answer that day, since the day is the exchange's, not the pair's.
  ADR-0036's Reading of 2026-12-03 owns the rule (#723).
- **2026-12-03.** Options considered, option 4's "its closes drift from the store's, which
  `tools/data/dataset.ts` refuses as a change of sources", is no longer true of the writer. The
  writer refuses no change of sources: it keeps a published day's committed row and counts it as a
  source kept, and a changed close with the same sources is a revision, which goes out only in a pull
  request labelled `needs-owner` (ADR-0036's Reading of 2026-12-03 on a published day's sources;
  Decision, step 7). A public job's drifting closes would come out as revisions;
  option 4 stays rejected for its second reads.
- **2026-12-03.** Consequences' "A day whose store and `main` disagree on sources is refused, the run
  turns red, and a session decides with a Reading" is no longer true of the writer: it keeps such a
  day's committed row and counts it as a source kept (Decision, step 7). No Reading changes a
  published day's sources (ADR-0036's Reading of 2026-12-03 on a published day's sources).
- **2026-12-03.** Decision 5's subject begins `chore(data): update the reference closes`, not
  `add`, since a commit with a revised close adds nothing; on an update of the open data pull
  request the job also sets its title to the new subject, so the title's dates stay those of its
  head (`tools/data/daily.md`, The data pull request).

## Corrections recorded on 2026-12-07

- **2026-12-07.** Decision 1's "which the tracker #23 will record": #23 closed with M2. The tracker of
  the milestone in progress records the token's expiry date, for M3 #776, whose "Needs the owner"
  list holds the token (`docs/OWNER-SETUP.md` §6).
