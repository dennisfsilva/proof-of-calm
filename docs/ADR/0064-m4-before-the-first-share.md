# ADR-0064: M4 before the first share: gate 1 read after the launch, Hobby until then, and no recurring cost before it

Status: Accepted; superseded by ADR-0070 · Date: 2026-12-14 · Deciders: owner (session 7's window, 2026-12-14) · Supersedes in part ADR-0060 (item 2's "only after strangers have used it" and item 3's timing, four weeks after the page is live) · Replaces ADR-0061's Reading of 2026-12-11 on decision 2 (Pro before the first share), returning to decision 2's Pro at M4's launch · Moves ADR-0063's gate 1 read to after M4's launch

## Context

- On 2026-12-14 a session listed the monthly costs due before M3's first share: Vercel Pro, a
  domiciliation address and a business mailbox. The owner answered: "the thing is, youre giving me so
  much costs per month... domiciliary address, vercel pro, etc... and im not even sure i can make
  this app pay for itself.."
- On Vercel Pro: "I want to stay on Hobby, but write as if its pro. I say this because I am not
  sharing the website at all... I only plan on sharing this website and promote it once its 100%
  ready, and right now we are far from it... so just leave it ready, and once the project is done,
  remind me to turn on the subscriptions and do that"
- On the mailbox: "As mentioned before, leave it ready and as is. Since im not really publishing the
  website yet, doesnt matter. once the website is ready for being published and advertised, i will
  make sure all these things are working ."
- On the address: "as said before, the page is not ready yet, so doesnt matter... i want to take
  care of that once the website is fully ready."
- Asked what "ready" means, the owner chose "The whole app: start M4 now", over the session's
  recommended "This page, once my list is done".
- The facts put before the owner, each read on 2026-12-14 unless named otherwise:
  - Vercel Pro is USD 20 a month, and "All prices shown are in USD and exclude value-added tax
    (VAT)..." (https://vercel.com/docs/plans/pro-plan): about EUR 23 a month with 23 % VAT, at the
    ECB's 1.082 USD per EUR of 2026-12-11 (`packages/data/prices/EUR-USD.json`).
  - Pro is billed monthly; fees are paid in advance and are non-refundable, and a downgrade "will not
    be effective until the next renewal date" (https://vercel.com/legal/terms, s. 18.1). The
    downgrade: Settings, Billing, "Downgrade Plan" (https://vercel.com/docs/plans/pro-plan#downgrading-to-hobby).
  - A domiciliation at about EUR 20 to 25 a month plus VAT, and a Proton Mail Plus mailbox at the
    domain at EUR 47.88 a year: the figures of the owner's list for the sitting of 2026-12-11 (#858);
    their sources are not quoted in this repository.
  - Break-even: a EUR 29 yearly pass (ADR-0060 item 4's lowest offer) leaves about EUR 22 after VAT at
    23 % and the merchant of record's cut (ADR-0038's primary, Stripe Managed Payments, takes 3.5 %
    on top of card fees). About 13 passes a year cover Pro; about 30 cover Pro, a domiciliation and
    a mailbox; about 40 cover those and Segurança Social's minimum of EUR 20 a month after an
    activity's first 12 months (the research of the owner's sitting of 2026-12-11, #858; its source
    is not quoted in this repository).

## Options considered

1. **This page, once the owner's list is done** (the plan as it stood, and the session's
   recommendation): Pro before the first share, four weeks of the page with strangers, gate 1, then
   M4 only if it passes; about EUR 23 to 46 of Pro for the test.
2. **The whole app first**: nothing shared until M4's launch, no recurring cost before it, gate 1
   read on the launched app. Chosen by the owner.

## Decision

1. **Nothing is shared or promoted before M4's launch.** The first share is M4's launch. Until then
   the site stays unindexed (`PUBLIC_INDEXABLE` off) and nothing links to it.
2. **M3 closes without the four weeks.** Session 8, the four weeks (#774), leaves M3 and runs after
   M4's launch. Session 9 (#775) becomes M3's stage audit, without gate 1's read. M4 starts after
   that audit, on the owner's `/crew:next-checkpoint start M4`, without gate 1.
3. **Gate 1 becomes the launch read.** The same three counts and thresholds (ADR-0060 item 3 as
   ADR-0061's Readings of 2026-12-11 left it), read four weeks after M4's launch. The same rules: on
   a first miss, one headline change and four more weeks; on a second miss, the sessions stop and
   the owner decides in writing. The doors' and offers' ranking still chooses what M5 holds. The gate
   issue (#852) stays open for it.
4. **Hosting stays on Vercel Hobby until M4's launch**, and Pro is switched on before the launch's
   first share. This replaces ADR-0061's Reading of 2026-12-11 ("Pro before the first share") and
   returns to decision 2's own timing, Pro at M4's launch.
5. **The legal pages stay written for the launch setup**, by the owner's choice ("write as if its
   pro"): Pro's DPA and its standard contractual clauses, Pro's 1-day runtime logs, a mailbox at
   the domain and a non-home address. On Hobby the sentences on the DPA and the clauses are not
   true. They stand only while nobody is sent to the site, it is unindexed, and the identity fields
   stay visible `[Owner: …]` placeholders, so the pages read as drafts. Until Pro is on, no
   processor contract with the host exists (`docs/LEGAL.md` §9, L2). Until the launch the identity,
   the address and the e-mail stay unpublished, by the owner's choice and against the cautious
   default of publishing them while the site is online; whether the law asks for them while the
   site is online but shared with nobody is not established (`docs/LEGAL.md` §9). This item departs, by the owner's choice, from
   `.claude/rules/legal.md`'s rule that §9 records the cautious default the product follows; the
   default returns at the launch, when the fields are filled. The legal pages in Portuguese (#861,
   `needs-owner`) merge after the owner's read of their Portuguese, no longer after a Pro upgrade.
   `security@proofofcalm.com` in the live `security.txt` has no mailbox until the launch, so the
   Contact page's promise to acknowledge a report within 72 hours has nothing behind it
   (`docs/OWNER-SETUP.md` §4). The owner accepted these gaps on 2026-12-14.
6. **No recurring cost before M4's launch.** `docs/RELEASE.md`'s launch list holds every paid or
   account item: Vercel Pro; the WAF rate-limit rule (`docs/SECURITY.md` §2); one mailbox for
   contact, privacy and DSA mail, with its mail host's phrase; the non-home address (`docs/LEGAL.md`
   §5's Contact row); the identity fields; the início de atividade before the first payment
   (`docs/LEGAL.md` §9); the EU trade mark or the rename (ADR-0062) before indexing. The session
   that prepares M4's launch puts that list before the owner: the reminder the owner asked for.
7. **The risk the owner accepted**: three to four months of M4, its estimate of 45 to 70 sessions
   (`docs/ROADMAP.md`), before any stranger's count.

## Consequences

- `docs/ROADMAP.md` (the calendar, M3's gates and sessions, Gate 1, M4's start and gates, M5's start),
  `docs/LEGAL.md` §5 and §9, `docs/OWNER-SETUP.md` §3 and `docs/RELEASE.md` change with this record.
- The counts stay as built; until the launch they count the owner's own visits and stray requests,
  so gate 1's weeks start from the launch's first share, whose date the owner writes in #852.
- ADR-0063's host retention sentence from Pro's runtime-log period is true from the day Pro is on.
- Whether strangers want the record is first measured on the reworked app.

## Disagreement

The session recommended "This page, once my list is done": the four-week test first, at about EUR 23
to 46 of Pro, so the owner would learn whether strangers want the page before M4's 45 to 70
sessions. The owner chose the whole app first, and the plan follows.

## Corrections recorded on 2026-12-27

- 2026-12-27: superseded as a whole by ADR-0070: the landing page and the Portuguese tool pages are public by 28
  February 2027, the free app by 1 April. Until the first public page, item 5's facts still describe the site: Hobby, no
  processor contract, visible placeholders. The costs stay as read.
