# ADR-0008: EU-first, worldwide-ready; i18n wired from day one

Status: Accepted; superseded in part by ADR-0065 (German next, more languages by demand) · Date: 2026-10-16 · Deciders: owner (before the session); recorded by the planning session · Amended by ADR-0041 (pt-PT and German ship with the launch in M2, not in M3)

## Context

The audience is European first (Portugal, Germany), not American: euros, comma decimals, day-month
dates, holding-period rules that differ per country, and languages other than English. Retrofitting
i18n and country formats into an English-only, dot-decimal app is the classic expensive rewrite.

## Options considered

1. **English and en-US formats at launch, i18n later.** Fastest; every string and every number and
   date format has to be revisited; the prototype's `en-GB`/`en-IE` formatting was already a patch.
2. **Full translation at launch.** Delays launch for content that will change weekly in the first
   months.
3. **English UI at launch, i18n infrastructure from day one**: every string externalised, number and
   date formatting driven by the user's country profile (an English UI can show `1 234,56 €` and
   `16/10/2026` for a Portuguese user), pt-PT and German next (M3), more by demand.

## Decision

Option 3. The library is ADR-0023. Country-specific content lives in `packages/content` as versioned,
dated, sourced data with a "last reviewed" field (ADR-0014, ADR-0031). The language suggestion follows
the country's main locale but is a separate, changeable setting.

## Consequences

- No string literal in a component; a lint rule flags user-visible literals outside the message files.
- Formatting is one layer at the edge (`apps/web/lib/format`) that takes decimal strings from the core
  and the country profile's locales; the core never formats.
- Pluralisation and ICU messages from the start (months, buys, entries).
- Date inputs show the country's format; numeric inputs accept the country's decimal separator
  (ADR-0034).
- Translators get context: each message key carries a description.

## Disagreement

None.

## Corrections recorded on 2026-10-18

The decision stands; these statements of the text above are not true of the repository, and are
corrected here instead of rewritten (`docs/ADR/README.md`).

- **Consequences, second bullet: "(`apps/web/lib/format`)".** The formatting layer is
  `packages/app/src/lib/format` (ADR-0032, `docs/ARCHITECTURE.md`); `apps/web/lib` has no format
  folder.
- **Consequences, last bullet: "each message key carries a description".** No message key carries a
  description: the message files hold plain strings, and the merge tool's `MessageTree`
  (`tools/messages/merge.ts`) allows only strings as leaves.
- **2026-10-20, Options considered, option 3: "`16/10/2026` for a Portuguese user".** The product
  never shows an all-numeric date: a date in copy is the day, the month's name and the year in the UI
  language (ADR-0023, corrections of 2026-10-20; `dateOptions` in
  `packages/app/src/lib/format/time.ts`), so a Portuguese user of the English UI reads `16 Oct 2026`.

## Deviations recorded on 2026-11-18

The decision stands but for one sentence; this is for the owner's sign-off at the end of M2.

- **Decision: "The language suggestion follows the country's main locale but is a separate, changeable
  setting".** The UI language follows the device's languages among the ones the build offers, never
  the country: the country step comes after the first words a person reads, and a language says what
  someone reads, not where they live (ADR-0023, Deviations of 2026-11-18, the default). It stays a
  separate, changeable device preference (Settings' picker, where two languages are offered). ADR-0014's
  "suggested language" in a country profile is not built.

**2026-11-23, the outcome: the deviation stands.** It was decided on the owner's delegation of
2026-11-18 by the session that
delegation started; the owner's own sign-off is not given, and the decision is on the list the owner
confirms at the end of M2 (#409). An audit of main at c5bea4df on 2026-11-19 (#271, the outcome
comment) found the code as the entry and ADR-0023's default say: both hosts call `readLanguage`
(`packages/app/src/lib/i18n/language.ts`) with the device's languages and no country, and only
Settings' picker writes `poc.language`. The sentence it replaces was never built: before #405 the UI
stayed English until a stored value said otherwise. The entry's two reasons are the design check's
(#271, the judge's verdict, Q1); ADR-0023's entry holds the mechanism. Accepted with it: a device
that lists English first stays in English whatever country is chosen, and where a build offers a
second language Settings' picker is the way to it. What pt-PT's visibility brings, an English-made
plan on a Portuguese device changing language with no notice, is #21's.

**2026-11-23, Consequences: "Date inputs show the country's format".** Not built, and decided on the
owner's delegation of 2026-11-18 to stay so; not the owner's own review or signature. The date field
is the native `<input type="date">` that ADR-0034 chose, and a native field shows the order of the
person's own browser or device, never the country's or the page's: ADR-0034's Reading of 2026-11-23
holds what each engine does. Its value is `YYYY-MM-DD` whatever it shows, and the Log and every
holding line show the saved date with the month's name (ADR-0023). Not taken: writing the picked
date out beside the field, which adds a line to a form meant to take under a minute.

## Corrections recorded on 2026-12-27

- 2026-12-27: German as the next language and languages "more by demand" are superseded by ADR-0065: Portuguese and
  English are the only languages, and Portugal comes first. Every string outside the code, one formatting layer, sourced
  content per country and the interface language taken from the device stand.
