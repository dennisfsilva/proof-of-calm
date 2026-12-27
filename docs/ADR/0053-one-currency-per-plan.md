# ADR-0053: One currency per plan: a change of country asks before it relabels

Status: Accepted; superseded in part by ADR-0072 (one currency per record; no display currency) · Date: 2026-11-09 · Deciders: the owner, from session 14's two blind designers and its walk along the defaults (#8, 2026-11-08); recorded by session 16 (#10)

## Context

A plan holds one pay currency, and every logged amount is in it, never converted (`docs/DOMAIN.md`
§2.1, ADR-0012). An entry carries no currency of its own.

ADR-0014 lets the country profile set the pay currency (its Decision), and a country change
"re-derives defaults" (its Consequences). The core did that literally: `changeCountry` set both
currencies to the new country's. A person in Portugal who moved to the United Kingdom saw every
€70 they had paid become £70, with no question and no conversion. The plan's monthly amount moved
the same way. §2.1 and §6 "Change country" of `docs/DOMAIN.md` disagreed.

Session 14's walk (Ana PT→GB, Ben's wrong onboarding pick, Carla GB→PT, Dan PT→FR) found two
reasons to change country with entries logged:

- a move: the amounts were paid in the old currency;
- a correction: the country was wrong at onboarding, and the amounts were paid in the new
  country's currency.

Only the person knows which. Most supported countries share EUR; only GB and US change the currency.

## Options considered

1. **Relabel silently** (the code before this ADR). Wrong for every move.
2. **Convert the logged amounts at some rate.** Rejected by both designers. Nothing is converted
   (§2.1, ADR-0012), there is no FX source in v1, and a converted figure could pass for a tax value.
3. **Refuse a change of country while entries exist.** Rejected by both designers. It blocks the
   onboarding correction.
4. **A currency per entry** (designer 2): entry v4 with an optional `currency`, and a plan v4
   `formerCountries` history; about 820 lines in six PRs. Every sum would split by currency or
   hide: Today, Portfolio's P/L and average, the Plan's totals, the Log's totals and the charts. The
   entry form would need a currency select, and both tax-year files a currency column. Moving is
   rare, and only two countries change the currency.
5. **One currency per plan, and the person says which** (designer 1).

## Decision

Option 5.

- A change of country converts nothing, and relabels logged amounts only on the person's answer to
  the question below. `docs/DOMAIN.md` §2.1 wins over §6.
- The question is needed when the new country's currency differs from the plan's pay currency and a
  live entry holds an amount or a fee (`currencyQuestion(plan, entries, rules)`, which returns the
  two currencies and the count and first and last dates of those entries, or null).
- The confirmation then asks one required question, with nothing preselected:
  - keep the plan's currency, for a move: the amounts were paid in it, and new ones are logged in it;
  - change to the country's currency, for a correction: the amounts were paid in it, and they show
    as typed; nothing is converted.
  Confirming with no answer is refused, as the rule tick is.
- The answer reaches the core as `changeCountry(plan, rules, now, currency: 'keep' | 'country')`.
  `keep` leaves the pay and display currencies as they are; `country` sets both to the country's.
  The answer moves the plan's own amounts with the logged ones. With no question needed, the
  currencies follow the country: no logged amount changes meaning, and the plan's own amounts (the
  monthly amount, the starting amount) take the new currency as typed, as the confirmation's summary
  rows show before the person confirms (the row below adds the monthly amount, planned: M2).
- To pay in the new currency from now on after a move, the person keeps the old one, exports a copy,
  and starts a plan in the new currency with the coins already held.
- The write re-runs the question on the stored entries (`changeCountryOf`). A question the screen
  never showed, because another tab logged an amount since, refuses the change as `plan-changed`. An
  answer the stored entries no longer need still stands: `keep` relabels nothing, and the person's
  word is not swapped for another.

The same design adds, around the question (planned: M2), in feat/currency-question:

- a block above the confirm button that offers the current country's tax-year files before the
  rules change, when live entries exist;
- a row saying the plan's monthly amount moves to the new currency ("€300 becomes £300. Check it in
  Plan.");
- a line in Currency & data while the plan's currency and the country's differ, with a button that
  calls the core's `changePayCurrency`, so a wrong "keep" is fixed without changing country again.

## Consequences

- The relabel stops at once (fix/country-keeps-currency). Until the question is shown, Currency &
  data answers `keep` whenever a question is needed, so correcting a wrong onboarding country's
  currency waits for feat/currency-question (planned: M2).
- A plan's currency can differ from its country's. Storage already allowed it: the prototype import
  stores such plans. No schema or row version changes; the rollback read test is
  `packages/app/src/lib/adapters/idb-store.currency.test.ts`.
- The data stays clean, so a currency per entry can still come later with nothing to repair.
- Partly supersedes ADR-0014: the pay currency its profile sets is the default at setup only, and a
  country change re-derives the currency only on the person's word (ADR-0014's Corrections of
  2026-11-09).
- Not decided here: holding rules that apply backwards after a move, the tax years offered after a
  change, and the last fee copied across currencies. Session 16's plan (#10) holds them.

## Corrections recorded on 2026-11-09

- What the Decision and the Consequences mark as planned for feat/currency-question shipped there:
  the confirmation asks the question with nothing chosen and refuses a confirm without an answer;
  the files-first block shows with any live entry; Currency & data shows the line and its "Change
  to" button while the plan's currency and the country's differ. Currency & data no longer answers
  `keep` for the person, so the interim Consequence has ended.
- The amount row is one row for each of the plan's own amounts that is not zero, the starting
  amount as well as the monthly amount, shown whenever the change moves the pay currency.
- Currency & data's button calls `changePayCurrencyOf` in
  `packages/app/src/features/settings/actions.ts`, which wraps the core's `changePayCurrency`. The
  display currency follows the pay currency when the two were equal, so the button stores the same
  plan as the question's "Change to" answer. A display currency set apart from the pay currency
  stays, since no screen can set it again (`docs/DOMAIN.md` §2.1).
- The Decision's "relabels logged amounts only on the person's answer" now also holds for a delete's
  Undo: the delete notes the plan's pay currency, and an Undo after a change of country or of the pay
  currency refuses (`currency-changed`) when an entry it would restore holds an amount or a fee, so
  euros deleted before a move to GBP never come back reading as pounds. Nothing is restored or
  converted, and the Log's toast says so (`docs/DOMAIN.md` §6, Delete entry).

## Readings

### Reading of 2026-11-26: an import with no plan keeps the entries stored, in the file's currency

With the plan row set aside by the quarantine (ADR-0019) and live entries stored, the import with no
plan takes the file's plan and keeps every stored entry, adding the file's missing ones
(`applyImport`, `docs/DOMAIN.md` §3.13). No plan is left to compare the file's currency with, and an
entry carries no currency of its own (`packages/core/src/schema/entry.ts`), so the kept entries read
in the file's plan's pay currency, whatever the set-aside plan paid in. Nothing is converted. Decided
by the session on 2026-11-26: keeping them was chosen over tombstoning them, a silent loss no later
import can undo, since a deletion on this device wins, and over refusing the import, which would
block the recovery the quarantine notice points a person to. Onboarding asks before it writes (the
next Reading). The import sends what its screen showed, whether a plan was stored and the kept
currency question (`importShown`, `packages/app/src/features/settings/import-guard.ts`), and its
write checks both again in its own turn: a plan stored since a screen that showed none, or a
question other than the one shown, refuses the import with `changed` and writes nothing, so an
import with no plan never replaces a plan another tab stored. The file's currency is read before
the import as the import reads it (`prototypePayCurrency` for a DCA plan page file). The import's
screen that asks the question is the next Reading's last paragraph.
`packages/core/src/export/backup.test.ts` pins the reading;
`packages/app/src/features/settings/import-guard.test.ts` pins the guard, with a forward read (an
import in GBP read back through the row readers) and a rollback read (a refusal leaves every store
unchanged).

### Reading of 2026-11-26: onboarding asks before a plan is written beside kept entries

With live entries kept and no plan read, onboarding's summary asks which currency they were paid in
whenever one of them holds an amount (`keptCurrencyQuestion`, `docs/DOMAIN.md` §2): one card per
currency, the set-aside plan's first when its row names one, then the new plan's; with none named,
the new plan's and then the rest. Nothing is chosen, Start refuses until a card is, and the rows and
the plan Start writes take the answered currency for both pay and display; nothing is converted.
Start sends the question it showed, and the write is checked again in its own turn: when another tab
changed the entries so that the question is no longer the one shown, nothing is written and the
summary says so in an alert, keeping the draft; a plan or newer row stored meanwhile is kept, as
before. With entries that need no question, one line says they stay and show in the plan. The
words are `docs/CONTENT-STYLE.md` §3's (Summary, onboarding).

The import with no plan, of a backup or a DCA plan page file, asks before it writes when the file's
plan would show the kept entries in another currency than the one they were kept in, or when that
currency could not be read (`packages/app/src/features/settings/components/kept-import-dialog.tsx`).
It offers two outcomes and no card: "Do not import" writes nothing, keeps the file chosen and gives
the focus back to the button that asked; "Import in {file}" imports, and the kept entries show in
the file's currency, nothing converted. The dialog stays open until the write lands, and the write's
turn checks the question the dialog showed: a plan or entries changed in another tab refuse the
import with `changed`. The words are `docs/CONTENT-STYLE.md` §3's (Import with no plan).

## Corrections recorded on 2026-12-27

- 2026-12-27, the re-plan of the same day: the one currency belongs to the record, which may have no plan, and the display
  currency is dropped (ADR-0072). The question on a change of country is kept as decided here, only when the currencies
  differ and something is recorded.
