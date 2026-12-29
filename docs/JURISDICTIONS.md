# Jurisdictions: the country content model

> 2026-12-27: ADR-0069 replaces ADR-0047 on where legal words stand. Beside a computed date stands
> the rule in one plain sentence, with its conditions and its source one tap away, and no legal line.
> The surfaces named below describe the app as built.

How Proof of Calm knows a country's holding rule, tax year, formats and the short jurisdiction card, and
how that knowledge stays honest. Everything here is general information, never advice, and the app
says so wherever the holding rule's computed date is shown (once per jurisdiction on a screen, and
in the card's date line; `docs/LEGAL.md` §4, ADR-0047). Decision record: ADR-0014 and ADR-0031. Review pipeline:
`docs/CONTENT-OPS.md`. Country facts with sources: §7 (added from `docs/research/jurisdictions-*.md`).

## 1. The honesty rule

- The app never claims a benefit the country does not give. With no holding exemption, the hold phase
  is still a hold, "tax-free from" disappears, the sellable-now line disappears, and the card says
  every sale is a taxable event.
- The app never computes a tax bill. It flags holding status per lot (a date computed from the user's
  own entries and the rule, with no rate and no amount; on the public holding-date page the entry is
  a purchase date a visitor types, which the page neither sends nor keeps beyond what `docs/LEGAL.md`
  §4 states) and offers a tax-year export. The German line does not wait for the StBerG check
  (`docs/BENCHMARK.md` §4), which is the owner's to weigh (`docs/LEGAL.md` §9). What it says is
  decided in ADR-0065 item 4: dates for purchases up to 2026-12-31 under § 23 EStG as in force, later
  ones marked as depending on a law not yet made; the profile does not carry that distinction yet.
  Counsel reads copy and exports against the hard lines (ADR-0069).
- Every card shows its `lastReviewed` date and links to its sources. A card more than twelve months
  past `nextReviewDue` is under review: it keeps its title, shows neither its rule's words nor its
  Sources, and its date line takes the under-review form (`docs/LEGAL.md` §4 owns the words). On
  every surface `docs/LEGAL.md` §4 names the profile's conditions stay beside the holding-status
  date, followed by that line; on the public record page the computed-from line is that line's
  form (`docs/LEGAL.md` §6 Q7), and a card under review shows no such date there.
- A rule change is announced once, dated, and asks the user to review the plan; it never silently
  changes the plan.

## 2. Data model

One file per country in `packages/content/jurisdictions/<code>.json`, validated by this schema in
`packages/content/src/schema/jurisdiction.ts` (the build session writes the code; the shape is fixed
here). The code makes every object a `z.strictObject`, so an unknown key fails validation. A text
field's `max` counts what a reader sees, so a word joiner (U+2060) does not count. The core's limit
on an override's `note` (`packages/core/src/schema/holding-rule.ts`), which the Learn holding tool
parses again, counts the same way (decided 2026-11-18). Types are inferred from the schema. The core consumes `CountryRules` (`packages/core/src/schema/country.ts`),
which `countryRules(profile)` from `packages/content` derives from a profile (the shell boots on that
derivation's generated `packages/content/rules/<code>.json`, ADR-0049); the card and the sources stay
with the profile.

```ts
import { z } from 'zod';

const CalendarDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const MonthDay = z.string().regex(/^\d{2}-\d{2}$/);
const Confidence = z.enum(['high', 'medium', 'low']);

const HoldingEffect = z.enum(['exempt', 'lower-rate']);   // what passing the period does; drives the label "tax-free from" vs "long-term rate from"

export const HoldingRuleSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('days'), days: z.number().int().min(1).max(36_500), effect: HoldingEffect }),     // Portugal: 365 days, exempt
  z.object({ kind: z.literal('years'), years: z.number().int().min(1).max(100), effect: HoldingEffect }),   // Germany: 1 year, exempt; US: 1 year, lower-rate; eligible the day after the anniversary
]);

export const SourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url(),
  publisher: z.string().min(1),           // e.g. "Autoridade Tributária e Aduaneira"
  kind: z.enum(['law', 'authority', 'court', 'secondary']),
  published: CalendarDate.nullable(),     // publication or last-updated date if the page states one
  accessed: CalendarDate,
});

const SourceKey = z.string().regex(/^[a-z0-9-]+$/);   // names what the source is: "pt-cirs-art10", "de-estg-23"
export const ProfileSourceSchema = SourceSchema.extend({
  key: SourceKey,                         // unique within the profile
  lang: z.string().regex(/^[a-z]{2,3}$/), // the language the title is written in, a primary subtag: "de", "en"
});

export const TaxableEventSchema = z.object({
  event: z.enum(['sale-to-fiat', 'crypto-to-crypto', 'crypto-to-stablecoin', 'spending', 'own-wallet-transfer', 'gift-or-inheritance', 'staking-or-airdrop']),
  // 'crypto-to-stablecoin' exists because Italy taxes a swap into a euro e-money token but not a like-for-like swap
  taxable: z.enum(['yes', 'no', 'depends']),
  note: z.string().max(240),              // one plain sentence
});

export const RateSchema = z.object({
  label: z.string().max(80),              // "Flat rate on gains", "Income tax rate", "Box 3 notional return"
  value: z.string().max(80),              // "28 %", "19–30 % by bracket", "your marginal rate"; text, because rates are not always a number
  validFrom: CalendarDate,                // first DISPOSAL date the value applies to (Ireland changed its rate on 2026-10-07, mid tax year)
  validTo: CalendarDate.nullable(),       // last disposal date, null = still current
  note: z.string().max(240).optional(),
});

export const PendingChangeSchema = z.object({
  title: z.string().max(160),
  status: z.enum(['proposed', 'enacted', 'in-force']),
  effectiveFrom: CalendarDate.nullable(),
  summary: z.string().max(400),
  source: SourceSchema,
});

export const JurisdictionCardSchema = z.object({
  classification: z.string().max(240),    // how the country classifies privately held crypto
  taxableEvents: z.array(TaxableEventSchema).min(1),
  rates: z.array(RateSchema).min(1),
  allowances: z.array(z.string().max(240)),
  holdingRuleText: z.string().max(400),   // the rule in words, or "No holding exemption: every sale is a taxable event."
  lotRuleText: z.string().max(240),
  losses: z.string().max(240),
  reporting: z.array(z.string().max(240)).min(1),
  caveats: z.array(z.string().max(240)).min(1),   // what needs an accountant
  summary60: z.string().max(420),         // the 60-word card text shown in the app
});

export const ComputationModelSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('per-lot') }),                            // PT, DE, ES, IT, BE, IE, GB, US: each lot has a cost and a date
  z.object({ kind: z.literal('portfolio-wide') }),                     // FR: gain = price − total acquisition cost × price ÷ value of the whole portfolio at the sale
  z.object({ kind: z.literal('wealth-snapshot'), date: MonthDay }),    // NL: no gains tax; a deemed return on the value held on 1 January
]);

export const HoldingRuleOverrideSchema = z.object({
  acquiredFrom: CalendarDate,            // applies to lots acquired on or after this date (Germany's draft reform would set 2027-01-01 → none)
  rule: HoldingRuleSchema,
  note: z.string().max(240),
});                                       // only ENACTED rules; proposals stay in pendingChanges until they are law

export const CountryProfileSchema = z.object({
  schemaVersion: z.literal(1),
  code: z.string().regex(/^[A-Z]{2}$/),   // ISO 3166-1 alpha-2; "XX" is the generic no-exemption profile
  name: z.string(),
  currency: z.enum(['EUR', 'USD', 'GBP', 'CHF']),   // the v1 set of docs/DOMAIN.md §1; another currency needs its minor unit in the core first
  locales: z.array(z.string()).min(1),    // BCP 47; the country suggestion reads them (§3); the UI language follows the device, never these (ADR-0023)
  numberFormatLocale: z.string(),         // drives Intl.NumberFormat
  dateFormatLocale: z.string(),           // the numeric date order where digits are needed; dates in copy follow the UI language (ADR-0023)
  timezones: z.array(z.string()).min(1),  // IANA, used for the suggestion logic
  englishConfidence: z.enum(['medium', 'low']).optional(),   // §3: 'low' where many English speakers in the zone are visitors (PT)
  taxYear: z.object({ start: MonthDay, end: MonthDay }),   // "01-01"/"12-31"; GB "04-06"/"04-05"
  filingNote: z.string().max(240),
  computationModel: ComputationModelSchema,
  holdingRule: HoldingRuleSchema,
  holdingRuleOverrides: z.array(HoldingRuleOverrideSchema),   // empty until the core applies them everywhere (below)
  holdingRuleConditions: z.array(z.string().max(240)),        // conditions the app cannot verify, shown beside the first holding-status date on the surfaces docs/LEGAL.md §4 names: Portugal's EU/EEA counterparty rule, the swap question. List a condition that can deny the date first; the rest wait behind the control (docs/CONTENT-STYLE.md §3). The country card in Learn lists every condition in a plain list
  holdingRuleWords: z.object({            // the sentence and the conditions docs/LEGAL.md §4 approves, copied whole; not the card's `holdingRuleText`. Absent where a country has none yet
    sentence: z.string().max(160),        // the core takes this one as `holdingRuleSentence` (docs/DOMAIN.md §4)
    conditions: z.array(z.string().max(400)).min(1),   // the paragraphs behind "Conditions and source" on the new screens, one each; the field `holdingRuleConditions` stays for the app as built, in its shorter form, and states the same law: the pull request that brings a country's words corrects it too. A ruling that docs/LEGAL.md §4 mentions without approved words is not entered here; the card may name it, as Portugal's note on `crypto-to-stablecoin` does
    checked: CalendarDate,                // the day the words were last read against the law; the line that says so is the screen's, never a text here. The pull request that writes or corrects the words sets it, to the day of that reading and not to its own, and the owner merges it; in a review the owner sets it, in the flip (docs/CONTENT-OPS.md §8), never the agent
  }).optional(),
  lotRule: z.enum(['fifo', 'lifo', 'average', 'pooled', 'specific', 'unspecified']),
  lotScope: z.enum(['global', 'per-venue']),                  // Portugal: FIFO per platform; Germany and the US: per wallet or account
  lotRuleNote: z.string().max(240),       // the matching rules that modify it: UK same-day and 30-day rules; Ireland 4-week rules; US per-wallet identification
  card: JurisdictionCardSchema,
  pendingChanges: z.array(PendingChangeSchema),
  sources: z.array(ProfileSourceSchema).min(1),
  ruleSources: z.object({                 // the key of the source each rule of the card links to
    holdingRule: SourceKey, lotRule: SourceKey, rates: SourceKey, losses: SourceKey, reporting: SourceKey,
  }),
  status: z.object({
    confidence: Confidence,
    version: z.number().int().positive(),  // bumped on every substantive change; the app compares it with the plan's stored version
    changedOn: CalendarDate,               // the day the country's rule changed, from the source; not the day this file changed;
                                           // for a correction of our own (§6), where no rule changed, and for `XX`, which states
                                           // no country's rule, the day the profile's text changed
    changeNotice: z.string().max(240).nullable(),   // "Portugal updated its rule for 2027. Review your plan."
    lastReviewed: CalendarDate,
    nextReviewDue: CalendarDate,
    reviewedBy: z.enum(['owner', 'agent-draft']),  // a file can only be published with 'owner'
  }),
});
export type CountryProfile = z.infer<typeof CountryProfileSchema>;
```

Validation tests in `packages/content` fail CI when: a file does not parse; `reviewedBy` is
`agent-draft` (on a pull request too, so the owner flips it before the merge); `nextReviewDue` is more
than twelve months past at build time (`docs/CONTENT-OPS.md` §2; from then the app shows "under
review"); a source URL is not `https`; a source other than a `secondary` one is off the country's
allow-list (`sources.allow.json`, with the `EU` domains for every country), or every source is
secondary; the file name is not the lower-case code; `summary60` exceeds 60 words; any banned word
appears in what users read (`docs/CONTENT-STYLE.md`); two sources share a key (`source-key-duplicate`);
a `ruleSources` key names no source (`source-key-unknown`); `holdingRuleOverrides` is not empty
(`overrides-unapplied`); a literal percentage in the profile's text, or a `locales` entry, does not use
the joiner of `numberFormatLocale` between number and sign (`percent-joiner`, `docs/CONTENT-STYLE.md`
§4); a profile text the app shows joins a numeral to its unit with an ordinary hyphen
(`number-unit-hyphen`, `docs/CONTENT-STYLE.md` §4); the name, the lot-rule note, a holding-rule condition
or the URL of the lot or holding rule's source holds a `;`
(`header-semicolon`, `docs/DOMAIN.md` §3.13; `holdingRuleWords` may hold one, since the tax-year file does not copy it); a locale tag is malformed, which is reported rather than thrown (`locale-tag`). The gate is `pnpm validate:content`
(`packages/content/scripts/validate.ts`), which also lints every UI message file.

A profile in Portuguese or German is its English file under a sparse translation in
`packages/content/i18n/<language>/jurisdictions/` (ADR-0057): only the prose the app shows is translated
(the name, the filing note, the lot-rule note, the conditions of the holding rule, the sentence and the
conditions of its words, the card's texts, each
holding rule override's note, the pending changes' titles and summaries, the change notice); every code,
number, date, rule and source stays the English file's. Each translated text carries the same number
values as the English text (`overlay-number-mismatch`) and takes the checks above, with the percent joiner of the number
locale the app uses for that profile in that language. The app reads each profile and its generated rules
file (`packages/content/rules/<language>/`) in the UI language it booted. In a language with a rules
folder, the rules loader reads that folder's generated file, which equals English until an overlay
translates it. In a language without an overlay, the profile loader answers the English profile. Where a
chunk fails to load, either loader answers the English file (ADR-0057's Corrections of 2026-11-16).

The holding card links the source `ruleSources.holdingRule` names; each other rule links to the source its
`ruleSources` key names once a card shows that rule. No link points to a position in `sources`, so
reordering or adding a source cannot move one. A source's key names what it is (`pt-cirs-art10`), not
the rule it backs, and stays fixed once published. The country card in Learn ends with every source in
`sources`, in the file's order, with its publisher and its published date, else its accessed date. `sources`
hold only sources that back a current card line, so a pending change's source lives in `pendingChanges` and
enters `sources` only when a card line cites it; the card's foot lists `sources` as they stand. That list backs
the classification, the taxable events and the allowances, which have no `ruleSources` key.

A source's `lang` is the language its title is written in, not the country's: an HMRC title is `en`, a
Bundesfinanzhof title `de`, and a profile may hold sources in more than one. The card's foot marks each
source link with it, whatever the screen's language (WCAG 2.2 SC 3.1.2); the publisher line under it is the
app's sentence around a proper name, which SC 3.1.2 exempts, and carries no mark. Neither `locales` nor a
profile-level field gives it (decided 2026-11-17): `XX`'s `locales` is `und`, and one profile-level value
would mark a title in another language wrong. A pending change's source has no `lang`, since the card shows
no pending change.

Holding-rule overrides are built when the first profile needs one (decided 2026-10-30): the early-window
check and `saleWarning`'s per-lot effect do not apply them yet (`docs/ROADMAP.md` M2, "Carried from M1"),
so `overrides-unapplied` fails any profile that holds one. The build that applies them everywhere removes
the check in the same pull request as the profile that needs it. An override that leaves a purchase with no
period while the country's rule sets one would give the holding-date tool a form `docs/LEGAL.md` §4 does not
list, so that pull request also adds the tool's no-period form for that country's block (its holding-rule
text, as §4 states it).

### Generic profile `XX`

`holdingRule: none`, `lotRule: unspecified`, currency chosen by the user (EUR default), formats from
the browser locale, card: "Proof of Calm has no reviewed rule set for your country. Treat every sale as a
possibly taxable event and check with a local accountant. You can still use the plan, the log and the
portfolio." `confidence: high` (the statement is about us, not about a country).

The one exception to §1's source link: the `XX` card shows its `lastReviewed` date but links no source.
Its source, DAC8 (Directive (EU) 2023/2226), is a reporting directive, not the source of a holding rule,
and the profile states no holding rule; a link beside the card would present the directive as the source of
one. Its `ruleSources` names that one source for every rule only because the schema wants a key; the app
links none of them for `XX`. The `XX` card is never under review (§1): it states no country's rule, so a late
review leaves nothing stale to withdraw.

## 3. Locale and timezone suggestion (never IP)

Inputs: `navigator.languages` (ordered), `Intl.DateTimeFormat().resolvedOptions().timeZone`.
Output: `{ country, confidence: 'high' | 'medium' | 'low', languageDiffers }`, or `{ country: null,
confidence: null, languageDiffers }` when nothing is named. The onboarding (and Settings' prototype import)
names any suggested country and lists it first: `high` and `medium` are preselected, one tap to confirm;
`low` is named but not preselected, and "Continue with …" appears once a country is chosen; with nothing
named "Other country" comes first. `languageDiffers` adds the line "Residence, not language, decides tax.",
named country or not.

Algorithm (pure, in `packages/core/src/country/suggest.ts`, tested against the table below, which it
reproduces row by row; the build session rewrote the first draft's steps on 2026-10-17 because the
steps and the table disagreed):

1. Read each language tag in order: its language and, if present, its region subtag (`pt-PT` → `pt`,
   `PT`; `es-419` → `es`, `419`); a tag that cannot be read is skipped.
2. A timezone says where the device is unless it is missing, `UTC` or `Etc/*`. If it is listed in
   exactly one profile's `timezones`, that is the timezone country. A known timezone in no profile (or
   in several) suggests nothing: residence, not language, decides tax, so a German-language device in
   Vienna or a Portuguese-language one in São Paulo gets the list.
3. If any tag's region is the timezone country and its language is one of that country's `locales` →
   `high` (`en-US` in New York, `fr-BE` in Brussels; not `es-US`, which the US profile does not list).
4. Else if the first tag's language is not English and its region is another country with a profile
   (`de-DE` in Madrid, `nl-BE` in Amsterdam) → the timezone country, `low`, `languageDiffers`. English
   is a lingua franca and never points elsewhere. A region points elsewhere only when it names a profile
   the shell passes to `suggestCountry` (`codes.has(first.region)`), not one the table knows. `nl-BE` in
   Amsterdam reads `NL medium` until Belgium ships a profile and `NL low` after. The same reading sets
   `languageDiffers` for every outcome: the first readable tag is not English, has a region, and that
   region is a passed profile other than the named country (any profile when nothing is named), so
   `pt-PT` first in Berlin reads `DE high` with the line when `de-DE` follows, and `pt-PT` in `UTC` names
   nothing with the line; `medium` never carries it, since this step catches that case first.
5. Else if the first language is English and the profile's `englishConfidence` is `low` (Portugal: many
   English speakers in Lisbon are visitors, not residents) → the timezone country, `low`.
6. Else → the timezone country, `medium` (people travel; expats are common; the tap confirms).
7. No suggestion without a usable timezone: a language says what someone reads, not where they live, so
   nothing is named and the list opens with "Other country" (the language-only fallback went on
   2026-11-18, ADR-0014's Deviations).

Ambiguity table (kept in the profiles' test fixtures):

| Signal | Suggest | Confidence |
|---|---|---|
| `pt-BR`, `America/Sao_Paulo` | none (XX offered first in the list) | — |
| `nl-BE`, `Europe/Brussels` | BE | high |
| `fr-BE`, `Europe/Brussels` | BE | high |
| `fr-CH`, `de-CH`, `Europe/Zurich` | none (CH not a profile) | — |
| `de-AT`, `Europe/Vienna` | none | — |
| `en-GB`, `Europe/Dublin` | IE | medium |
| `en-IE`, `Europe/London` | GB | medium |
| `en-US`, `Europe/Berlin` | DE | medium |
| `es-MX`, `America/Mexico_City` | none | — |
| `en`, `America/New_York` | US | medium |
| `en-US`, any `America/*` zone that is US territory (not Toronto, Vancouver, Mexico_City, Sao_Paulo…) | US | high |
| `es-US`, US zone | US | medium |
| `en-CA`, `fr-CA`, `America/Toronto` | none | — |
| `it-CH`, `Europe/Zurich` | none | — |
| `en-GB`, `Europe/Dublin` | IE | medium |
| `en-*`, `Europe/Rome` or `Europe/Brussels` | IT or BE (the timezone country) | medium |
| `pt-BR`, `Europe/Lisbon` | PT | medium (Brazilian residents in Portugal are common) |
| `de-AT`, `de-CH`, `de-LU`, `Europe/Berlin` | DE | medium (the timezone wins) |
| `fr-CH`, `fr-LU`, `fr-CA`, `Europe/Paris` | FR | medium |
| `fr-BE`, `Europe/Paris` | FR | low once Belgium ships a profile, medium until then (step 4; as `nl-BE` in Amsterdam; the first draft listed it with the row above) |
| `es-MX`, `es-AR`, `es-419`, `Europe/Madrid` or `Atlantic/Canary` | ES | medium |
| `nl-BE`, `Europe/Amsterdam` | NL | low once Belgium ships a profile, medium until then (step 4) |
| `en-*`, `Europe/Lisbon` | PT | low (expats; the full list stays visible) |
| `en-*`, `Europe/Berlin`, `Europe/Amsterdam`, `Europe/Madrid`, `Europe/Paris` | the timezone country | medium |
| language and timezone disagree (`de-DE` + `Europe/Madrid`) | the timezone country | low, with the line "Residence, not language, decides tax." |
| `en-*`, or a first language naming no profile (`de-AT`, `it-CH`), `Europe/Monaco`, `Europe/Andorra`, `Europe/Gibraltar`, `Europe/Luxembourg`, `Europe/Vienna`, `Europe/Zurich` | none | — |
| a first language naming a profile: `fr-FR`, `Europe/Monaco` or `Europe/Luxembourg`; `es-ES`, `Europe/Andorra`; `de-DE`, `Europe/Vienna` or `Europe/Zurich` | none (the line still shows when the first language names a profile) | — |
| any locale, `Asia/*` or `Australia/*` | none (the line still shows when the first language names a profile) | — |
| timezone unavailable, `UTC` or `Etc/*` | none (the line still shows when the first language names a profile) | — |

The US zone list is explicit in the US profile (`America/New_York`, `America/Chicago`, `America/Denver`,
`America/Phoenix`, `America/Los_Angeles`, `America/Anchorage`, `Pacific/Honolulu`);
a Canadian or Mexican zone never maps to US.

The country is stored on the plan; the timezone used for `today` and reminders is stored separately
and re-read from the device (a user who moves keeps the country until they change it).

## 4. Tax year and the tax-year export

`taxYear` is `{ start, end }` as month-day. The export (M2) takes the span of one tax year, named by
the calendar year it ends in (`taxYearEndingIn: number`). Its rows, columns, rounding and file name
are in `docs/DOMAIN.md` §3.13. Its header names the country, the span and the lot rule used, with the
sentence "Data from your log. Not a tax computation." Calendar-year countries: 01-01 to 12-31. The UK: 6 April to 5 April,
the year 2026-27 ending in 2027.
Ireland's two CGT payment windows (initial period to 30 November, later period 1 to 31 December) are a
`filingNote`, not logic.

## 5. Holding rules and lot rules in the core

`HoldingRule` and `lotRule` are passed from the profile into `packages/core` (`docs/DOMAIN.md` §3.7).
The user may override the holding rule in Settings ("Hold & sell"). The plan stores the rule itself;
the core compares it with the country's rule field by field (`sameHoldingRule`), and a rule that
differs applies to every purchase, without the country's acquisition-date overrides. The card still
shows the country's rule.

## 6. Rule changes and reviews

- `status.version` increases on any substantive change (rate, allowance, holding rule, taxable event,
  reporting duty). The plan stores `countryRuleVersion` at setup and whenever the user dismisses a
  notice or follows its `Review`. When `profile.status.version > plan.countryRuleVersion`, Today shows
  the `rule-change` banner (priority below Red day), once: `changeNotice` after its date, or the generic
  sentence when the profile has none (`docs/CONTENT-STYLE.md` §3). A plan on the generic profile `XX`
  gets the notice: its `changeNotice` after its date, or, with none, the generic form, which names
  the general profile (`docs/CONTENT-STYLE.md` §3, the Rule change notice row); a plan in a country
  with no profile of its own, which falls back to the general profile, or whose profile is not
  loaded, gets none. A plan on `XX` in a country that gains its own profile keeps `XX` and gets no
  notice (`docs/DOMAIN.md` §3.12). A version bump for a correction of our own file sets a
  `changeNotice` that says so, since the generic sentence names the country's rules.
- A typographic change, such as the percent sign's joiner (`docs/CONTENT-STYLE.md` §4), keeps a
  profile's `version`, `lastReviewed`, `reviewedBy` and `holdingRuleWords.checked`: a raised version
  fires the rule-change notice, and nobody has read the law again.
- When the owner flips `reviewedBy` to `owner`, they set `lastReviewed` only once every source is
  read, even if nothing changed. Every source is read when the review draft's `reviewed` row for the
  profile shows `read` equal to `of`. A partial review leaves `lastReviewed` and `nextReviewDue`
  unchanged.
- The review agent sets neither date. It does not fetch an off-list `secondary` source; the owner
  reads that source on its site before setting `lastReviewed` (`docs/CONTENT-OPS.md` §3, step 4,
  and §8).
- `nextReviewDue` defaults to `lastReviewed + 12 months`, or the next known effective date of a
  pending change if earlier.
- The owner's run of the review (`docs/CONTENT-OPS.md` §3) proposes changes as PRs with `reviewedBy: agent-draft`;
  the owner flips it to `owner` when merging. CI blocks `agent-draft` on `main`.

## 7. Country facts

One section per country with the card fields, the pending changes and the decisive sources with
dates; the full source lists (about 80 for IT/BE/IE/GB/US alone) are in
`docs/research/jurisdictions-it-be-ie-uk-us.md` and `docs/research/jurisdictions-pt-de-nl-es-fr.md`,
which are the audit trail. Confidence is per country. These sections are the source for the JSON
files the build session creates in M1 (PT, DE, XX) and M2 (the rest); the JSON must not contain
anything that is not traceable to a source listed in this document or the research files, or added
later through the review pipeline. All facts below were researched on 2026-10-16 and are general
information, not advice.

The §7 tables keep one compact form: tax years as 2024/25, the usual abbreviations (CGT, BNC, BIC,
IRPF), ISO dates, and numerals for every number outside quotations. Beyond that form, a row restates its
card in the card's words and never disagrees with it on a fact (decided in the owner's delegated read of
2026-11-05).

A finding that shapes the whole feature: of the ten countries, only Portugal and Germany give a
holding **exemption**; the US changes the **rate** after one year; the other seven have no holding
rule at all. "No holding rule here: every sale is a taxable event" is the common case, not the
exception, and the UI copy, the templates and the onboarding are written with that in mind. Two
countries do not even fit the per-lot model: France computes each gain on the whole portfolio (form 2086
asks for the estimated portfolio value at each sale; what the export carries: §7.10, Product note). The Netherlands taxes a deemed
return on the value held on 1 January (the export is a snapshot, and the Portfolio page shows the
1 January value for Dutch users). Portugal applies FIFO per platform and Germany per wallet, which
is why entries carry an optional venue label.

### 7.1 Italy (IT) — confidence high

| Field | Value |
|---|---|
| Identity | EUR · it-IT · `1.234,56 €` · `16/10/2026` · Europe/Rome · Agenzia delle Entrate, https://www.agenziaentrate.gov.it · tax year = calendar year · Redditi PF by 31 October of the following year (Modello 730 by 30 September) |
| Classification | Cripto-attività; gains are "redditi diversi di natura finanziaria" taxed by a flat substitute tax (art. 67 c. 1 lett. c-sexies TUIR, L. 197/2022) |
| Computation model | per-lot |
| Taxable events | sale-to-fiat: yes · crypto-to-crypto: **depends** (swaps between assets "with the same characteristics and functions", e.g. BTC→ETH, are not taxable; the new asset inherits the euro cost; Circ. 30/E example) · crypto-to-stablecoin: depends (a swap into an e-money token is a realisation; into an asset-referenced token it is not) · spending: yes · own-wallet transfer: no · gift: not a realisation for the donor; donee takes the donor's cost · staking/airdrop: yes, taxed gross (classification can differ by set-up) |
| Rates | 26 % substitute tax, validFrom 2023-01-01, validTo 2025-12-31 · **33 %** validFrom 2026-01-01 (L. 207/2024 art. 1 c. 24) · 26 % for proceeds from euro-denominated e-money tokens validFrom 2026-01-01 (L. 199/2025 art. 1 c. 28) |
| Allowances | none since 2025-01-01 (the EUR 2000 franchigia was removed by L. 207/2024 art. 1 c. 25) |
| Holding rule | `none` |
| Lot rule | `lifo`, `lotScope: global` — the cost or acquisition value "must be taken as the one determined with the L.I.F.O. (last in first out) method" ("deve essere assunto come costo o valore di acquisto quello determinato con il metodo L.I.F.O. (last in first out)", Circ. 30/E §3.2.1, regime dichiarativo); cost must be proven "with certain and precise elements", otherwise the cost counts as EUR 0 |
| Losses | offset gains of the same category in the year; the excess carries forward up to the 4th following year, only if declared in the year realised |
| Reporting | Quadro RT sezione V (gains; quadro T of the 730) · Quadro RW monitoring of crypto held in wallets or on exchanges (asset code 21) plus the 0.2 % yearly tax on the 31 December value (code 1727), unless an Italian intermediary already applied stamp duty · DAC8 reporting by service providers from 2026-01-01 · penalties: omitted RW 3–15 % of the undeclared value; unfaithful return 70 % of the extra tax |
| Pending changes | Proposal (not a bill): a parliamentary intergroup draft would return the rate to 26 % from 2027 and allow cross-asset loss offset (named by SpazioCrypto, 2026-09-24; text not fetched). The DDL Bilancio 2027 (AC 3174, presented 2026-10-30) holds no crypto change as presented (read 2026-11-05). The 18 % "affrancamento" step-up window closed on 2025-11-30. |
| summary60 | "Italy taxes crypto gains at a flat 33% from 1 January 2026 (26% in 2025), with no exempt amount or holding-period exemption. Swapping one crypto for a similar one is not taxed; selling for euro or e-money tokens is. Last-in, first-out. Losses carry forward 4 years. Holdings are reported yearly (Quadro RW, 0,2% tax on value held)." |
| Caveats | which swaps count as "same characteristics and functions" (stablecoins, NFTs); staking classification; whether 2025 disposals paid in 2026 stay at 26 %; the RW details; any 2027 rate change |
| Decisive sources | Fisco Oggi (Agenzia delle Entrate magazine), "Bilancio 2026: aliquota più leggera per le criptoattività in euro", 2026-02-12, https://www.fiscooggi.it/portale/-/bilancio-2026-aliquota-pi%C3%B9-leggera-per-le-criptoattivit%C3%A0-in-euro · Circolare 30/E, 2023-10-27 (mirror) https://www.dirittobancario.it/wp-content/uploads/2023/10/Circolare-Agenzia-delle-Entrate-27-ottobre-2023-n.-30-E.pdf · Istruzioni Redditi PF 2026 fascicolo 2, 2026-05-13, https://www.agenziaentrate.gov.it/portale/documents/d/guest/pf2_istruzioni_2026_agg-13-05-2026 · SpazioCrypto on the intergroup draft, 2026-09-24 (medium) |

### 7.2 Belgium (BE) — confidence high for the law, medium for reporting (sources re-read on 2026-12-04)

| Field | Value |
|---|---|
| Identity | EUR · nl-BE, fr-BE, de-BE · `1.234,56 €` (nl-BE) / `1 234,56 €` (fr-BE) · `16/10/2026` · Europe/Brussels · SPF Finances / FOD Financiën, https://finances.belgium.be (its pages, and the documents now under https://fin.belgium.be, showed an image captcha on 2026-12-04 and were not read) · income year = calendar year, assessed the following year (income 2026 = assessment year 2027) · return for income 2026 due mid-2027 (dates published spring 2027; unverified on 2026-12-04, the SPF pages that would hold them behind the same captcha) |
| Classification | 3 regimes by facts and circumstances: normal management of private assets (from 2026-01-01 inside the new capital-gains tax on financial assets, art. 90, para. 1, 9°, c) CIR 92), speculative (art. 90, para. 1, 1°, the existing regime), professional (professional income) (the memorandum). The law of 2026-04-06 was published in the Moniteur belge on 2026-04-21, p. 22432, and takes effect on 2026-01-01 (the law, art. 35); the Chamber's vote on 2026-04-03 is unverified (secondary sources give 2 or 3 April). Crypto-assets are "financial assets" (art. 92, § 1, c)) in the residual 10 % category, art. 90, para. 1, 9°, c) (the law, arts 3 and 4) |
| Taxable events | sale-to-fiat: yes · crypto-to-crypto: yes · crypto-to-stablecoin: yes (e-money tokens are crypto-assets) · spending: yes (the memorandum: buying goods or services "is also a realisation") · own-wallet transfer: no, stated by the memorandum ("there is no realisation") · gift: not a realisation (the memorandum); the recipient takes the donor's value as "predecessor in title" (the law, art. 11; the date is not stated in what was read); regional gift and inheritance taxes apply separately · emigration: treated as a disposal (exit tax), payment deferred for EU, EEA and treaty states, the obligation lapsing after 24 months (the law, arts 4 and 31) · airdrops: acquired at their value when allocated (the memorandum) · staking: yes, as income from movable property (30 % per practitioners; not fully settled; unverified on 2026-12-04, the memorandum has no staking passage) |
| Rates | **10 %** on gains realised from 2026-01-01 under normal management (the law, art. 14; the memorandum), with no communal surcharge (the law, art. 32; the memorandum), measured from the asset's value on 2025-12-31; for disposals until 2030-12-31 of assets acquired before 2026-01-01, the taxpayer can ask for the higher, evidenced acquisition value instead, for gains only (losses count from the 2025-12-31 value) (the law, art. 11) · 33 % if speculative (the memorandum), with no exemption (the law, art. 10); the communal surcharge on the 33 % and the absent 2025-12-31 reset are unverified · taxed as professional income if professional (the memorandum) |
| Allowances | EUR 10,000 per taxpayer for income 2026, the law's base of EUR 4,855 indexed for assessment year 2027, only within the 10 % regime (the law, art. 10; the memorandum); claimed in the return, never applied at source for crypto · carry-forward: when less than EUR 1,000 of the exemption is used in a year, EUR 1,000 minus the part used carries forward; carried amounts are capped at EUR 5,000 a year (base EUR 2,426), oldest first, with no expiry in the law; at most EUR 15,000 in one year (the law, art. 10; the memorandum) |
| Holding rule | `none` — the law sets no holding period; holding time weighs in the normal-versus-speculative test. The memorandum names 4 crypto factors: the share of movable wealth in crypto, borrowing, an automated process or software, and the number of transactions. That crypto gains are "not automatically" speculative is secondary (Vandelanotte on circular 2026/C/74; not found in the part of the circular's copy read) |
| Lot rule | `fifo` by law: "the first financial asset acquired is deemed the first disposed of" (the law, art. 11). The average acquisition value per asset applies only to the historical-cost option (assets acquired before 2026-01-01, disposals until 2030-12-31; the law, art. 11). Missing proof of acquisition value means the whole sale price is taxed (the law, art. 11). Fees of buying or selling are not deductible (the memorandum; circular point 130). Foreign-currency amounts convert to euro at the rate on the day of purchase and on the day of sale (the law, art. 11) |
| Losses | 10 % regime: gains are reduced by the same taxpayer's losses of the same year on category-c assets, crypto and shares alike (the law, art. 11; the memorandum; circular point 174); a loss counts only with proven cost; no loss carry-forward (only the exemption carries forward) |
| Reporting | no withholding on crypto gains (the law, art. 22: withholding covers only art. 92, § 1, a) and b) assets): declared in the return for income 2026, also with no Belgian intermediary (the memorandum) · unverified, the SPF pages behind a captcha on 2026-12-04: new codes in the 2027 form; speculative gains in part 2, box XV, codes 1440/2440; foreign accounts, including foreign exchanges, in box XIII and at the National Bank's Central Point of Contact; penalties of 10–200 % tax increases and fines of EUR 50–1,250 · DAC8 collection from 2026-01-01, first exchange by 2027-09-30 (European Commission) |
| Pending changes | Central Point of Contact: secondary sources say the law of 18 December 2025 already added crypto-account data and an amendment to the royal decree of 7 April 2019 is still needed (unverified at a primary source; the draft law of 2025-10-14 this row named was not found; the MiCA bill, Chamber DOC 56 1067/001, has no passage on it) · the indexed exemption for income year 2027 and the first EUR 1,000 carry-forward from 2027-01-01 (the law, art. 33; its royal decree not checked) · the assessment-year-2027 return codes (spring 2027) · annulment actions at the Constitutional Court: 8661 dismissed by judgment 114/2026 of 2026-09-24 and 8662 by judgment 106/2026 of 2026-09-17; 8663 (filed 2026-05-15, notice in the Moniteur belge of 2026-06-10) pending with 16 cases joined to it; 8790 and 8795 pending, not shown as joined; no hearing or ruling date shown on 2026-12-04 |
| summary60 | "Belgium taxes gains on crypto and other financial assets at 10% from 1 January 2026. Holdings bought earlier count from their value on 31 December 2025. The first EUR 10 000 of gains in 2026 is exempt. Swaps and spending count as sales. No holding-period exemption. Lots are matched first in, first out. Speculative gains are taxed at 33%." |
| Caveats | normal versus speculative versus professional qualification (the app cannot determine it); the 2025-12-31 valuation and proof of cost; staking; the 2027 declaration codes; foreign-account reporting; the official text of circular 2026/C/74 (read only as a secondary copy) |
| Decisive sources | Law of 2026-04-06 introducing a tax on capital gains on financial assets, consolidated JUSTEL text, accessed 2026-12-04, https://www.ejustice.just.fgov.be/cgi_loi/change_lg.pl?language=fr&la=F&cn=2026040609&table_name=loi (the same text as the printout https://www.ejustice.just.fgov.be/img_l/pdf/2026/04/06/2026002780_F.pdf; Moniteur belge of 2026-04-21, p. 22432, no. 2026002780) · Chamber DOC 56 1244/001, the bill and its explanatory memorandum, filed 2025-12-17, accessed 2026-12-04, https://www.lachambre.be/FLWB/PDF/56/1244/56K1244001.pdf · Circular 2026/C/74 of 2026-07-22: the official Fisconetplus page shows only a JavaScript shell (https://www.minfin.fgov.be/myminfin-web/pages/public/fisconet/document/d52fa056-d8bf-4115-a68e-8d20c8b83e9d); read as reproduced by blog.oeccbb.be (secondary; its first 200,000 of 337,092 characters), accessed 2026-12-04, https://blog.oeccbb.be/fr/article/circulaire-2026c74-concernant-limpot-sur-les-plus-values-sur-les-actifs-financiers-a-limpot-des-personnes-physiques/31949 · Constitutional Court, judgments 114/2026 and 106/2026, accessed 2026-12-04, https://fr.const-court.be/public/f/2026/2026-114f.pdf and https://fr.const-court.be/public/f/2026/2026-106f.pdf · Constitutional Court, pending cases, accessed 2026-12-04, https://fr.const-court.be/judgments/pending-cases · Moniteur belge of 2026-06-10, p. 31362, numac 2026003852 (the notice of case 8663), accessed 2026-12-04, https://www.ejustice.just.fgov.be/cgi/article.pl?language=fr&sum_date=2026-06-10&lg_txt=f&caller=sum&s_editie=1&2026003852=36&numac_search=2026003852&view_numac= · Chamber DOC 56 1067/001, the MiCA bill, filed 2025-10-09, accessed 2026-12-04, https://www.lachambre.be/FLWB/PDF/56/1067/56K1067001.pdf · European Commission, DAC8 page, accessed 2026-12-04, https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/directive-administrative-cooperation-dac/dac8_en · secondary, for facts no primary source read holds: Vandelanotte on circular 2026/C/74, 2026-07-31, https://www.vandelanotte.be/nl/nieuws/meerwaardebelasting-dit-verduidelijkt-de-nieuwe-circulaire · Andersen Belgium on the 3 regimes and the staking ruling, 2025-10-29, https://be.andersen.com/en/news/tax-challenges-for-cryptocurrency-investors |

### 7.3 Ireland (IE) — confidence high (the 31 % rate rests on a Dáil resolution until the Finance (No. 2) Act)

| Field | Value |
|---|---|
| Identity | EUR · en-IE · `€1,234.56` · `16/10/2026` · Europe/Dublin · Revenue Commissioners, https://www.revenue.ie · tax year = calendar year · CGT **payment**: disposals 1 January–30 November by 15 December of the same year, December disposals by 31 January · **return** by 31 October of the following year (Form CG1, Form 11 or Form 12); a return is due even if no tax is due because of reliefs or losses |
| Classification | Chargeable assets for Capital Gains Tax (Revenue Tax and Duty Manual Part 02-01-03, reviewed January 2026); income tax only where there is a trade |
| Computation model | per-lot |
| Taxable events | sale-to-fiat: yes · crypto-to-crypto: yes · crypto-to-stablecoin: yes · spending: yes (TDM example: paying in a café) · own-wallet transfer: no · gift: a disposal for the giver (CGT; market value unless to a spouse or civil partner, How to calculate CGT) and a CAT event for the recipient; on death no CGT · staking/airdrop: depends; the manual is silent; a trade of dealing falls under income tax |
| Rates | 33 %, validFrom 2012-12-06 (Finance Act 2013 s. 43; Revenue's table prints 2021-12-06), validTo 2026-10-06 · **31 %** validFrom 2026-10-07 (Budget 2027, Financial Resolution No. 3 of 2026-10-06 with temporary statutory effect; Revenue pages updated 2026-10-07; Finance (No. 2) Bill 2026, section 36, initiated 2026-10-19, passed Dáil Second Stage 2026-10-20 and referred to the Select Committee, not enacted on 2026-11-05). Tax year 2026 is therefore split by disposal date |
| Allowances | EUR 1,270 per person per year, applied after losses; a part left over cannot be used; not transferable between spouses or civil partners (TDM Part 19-07-01 §1.2) |
| Holding rule | `none` |
| Lot rule | `fifo`, `lotScope: global`; the 4-week rules for shares (disposals within 4 weeks of an acquisition matched to it; a loss followed by re-acquisition within 4 weeks restricted) may apply to crypto: Revenue's crypto manual is silent. Default FIFO, flagged "may apply" |
| Losses | offset same-year gains first; unused losses carry forward against the next available gains; no carry-back except in the year of death |
| Reporting | CG1 / Form 11 / Form 12 with a computation attached · late filing surcharge on 2025 returns: 5 % of the tax due, up to EUR 12,695, if filed between 2026-11-01 and 2026-12-31; 10 % of the tax due, up to EUR 63,485, if filed after 2026-12-31 (Revenue, Form CG1 helpsheet 2025, https://www.revenue.ie/en/gains-gifts-and-inheritance/documents/form-cg1-helpsheet.pdf) · CARF/DAC8 in force from 2026-01-01 (s. 891HA TCA; providers report by 31 May for the previous year, first on 2027-05-31; users receive a copy of their data) |
| Pending changes | Finance (No. 2) Bill 2026, section 36, enacting the 31 % rate (status `proposed`; its source is the Dáil record of 2026-10-20, Second Stage and referral to the Select Committee, which no card line cites) |
| summary60 | "Ireland charges Capital Gains Tax on every crypto disposal: selling, swapping, spending, or gifting. Rate 33% to 6 October 2026 and 31% from 7 October 2026, after a EUR 1,270 yearly exemption. No holding-period exemption. Pay by 15 December for January to November disposals, by 31 January for December's; file by 31 October next year. Losses carry forward." |
| Caveats | the 4-week rules; staking and airdrop income; trading versus investing; Capital Acquisitions Tax on gifts; enactment of the 31 % rate |
| Decisive sources | Revenue TDM Part 02-01-03, reviewed 2026-01, https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-02/02-01-03.pdf · Revenue TDM Part 19-07-01 (Annual exempt amount, s. 601), reviewed 2024-12, https://www.revenue.ie/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-19/19-07-01.pdf · Revenue, "When and how do you pay and file CGT", 2026-10-27, https://revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/when-and-how-do-you-pay-and-file-cgt.aspx · Revenue, "How to calculate CGT", 2026-10-07, https://www.revenue.ie/en/gains-gifts-and-inheritance/transfering-an-asset/how-to-calculate-cgt.aspx · Financial Resolution No. 3, Dáil record of 2026-10-06, https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-10-06/debate/mul@/main.xml · Finance (No. 2) Bill 2026, section 36, https://data.oireachtas.ie/ie/oireachtas/bill/2026/98/eng/initiated/b9826d.pdf · Finance (No. 2) Bill 2026 Second Stage, Dáil record of 2026-10-20, https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-10-20/debate/mul@/main.xml · Department of Finance, Budget 2027 tax policy changes, 2026-10-06, https://assets.gov.ie/static/documents/c6792805/Budget_2027_-_Tax_Policy_Changes_-_Publication_Version.pdf · Revenue DAC8/CARF page, 2026-03-30, https://www.revenue.ie/en/companies-and-charities/international-tax/aeoi/dac8/index.aspx · Finance Act 2013 s. 43, Irish Statute Book, accessed 2026-11-05, https://www.irishstatutebook.ie/eli/2013/act/8/section/43/enacted/en/html |

### 7.4 United Kingdom (GB) — confidence high (product handling: ADR-0029)

| Field | Value |
|---|---|
| Identity | GBP · en-GB · `£1,234.56` · `16/10/2026` · Europe/London · HM Revenue & Customs · tax year **6 April to 5 April** · online Self Assessment by 31 January after the tax year; the real time Capital Gains Tax service by 31 December after the tax year; payment by 31 January |
| Classification | Most individuals hold tokens as a personal investment and pay CGT on disposal; Income Tax on tokens received from an employer, mining, transaction confirmation, or some airdrops (an airdrop received for nothing in return is not Income Tax at receipt), and when the activity is a trade (HMRC Cryptoassets Manual CRYPTO20050 and CRYPTO21250, updated 2025-11-28) |
| Computation model | per-lot |
| Taxable events | sale-to-fiat: yes · crypto-to-crypto: yes ("exchanging tokens for a different type of token") · crypto-to-stablecoin: yes (an exchange for a different type of token) · spending: yes · own-wallet transfer: no · gift: a disposal at sterling market value except to a spouse or civil partner; a gift to charity has no CGT unless tainted; inherited tokens are not covered by the card · staking: depends (miscellaneous income at receipt if not a trade; airdrops for nothing: CGT only later) |
| Rates | 10 % within the basic-rate band and 20 % above, validFrom 2024-04-06, validTo 2024-10-29, so tax year 2024/25 is split by disposal date (GOV.UK rates and allowances table) · 18 % within the basic-rate band and 24 % above, validFrom 2024-10-30; 18 % and 24 % again for 2025/26 and from 2026-04-06 (GOV.UK rates and allowances table, updated 2026-04-13: "6 April 2026 onwards ... 18% and 24% for individuals") and for 2027/28 (OOTLAR Annex A) |
| Allowances | Annual exempt amount £3,000 for individuals for 2024/25, 2025/26 and 2026/27; tax is due only on gains above it |
| Holding rule | `none` |
| Lot rule | `pooled`, `lotScope: global` — section 104 pool with an average cost per token type, after the same-day rule (TCGA 1992 s. 105) and the 30-day rule (s. 106A: tokens bought within 30 days after a disposal are matched to that disposal, earliest first). For a DCA plan: any purchase within 30 days after a sale is matched to that sale, not to the pool |
| Losses | must be claimed (within 4 years); set against same-year gains before the exempt amount; carry the rest forward to a future tax year; negligible-value claims for worthless tokens |
| Reporting | SA108 has a dedicated Cryptoassets section (boxes 13.1–13.8) for tax year 2024/25 · the real time Capital Gains Tax service: a report by 31 December after the tax year and payment by 31 January; the gain or loss already reported goes in SA108 box 13.7, the tax paid in box 13.8, the reference numbers in box 54 · CARF: UK providers collect data from 2026-01-01 and file their first report by 2027-05-31 |
| Pending changes | Budget 2026 of 2026-10-28 (OOTLAR 1.48): legislation in Finance Bill 2026-27 for cryptoasset loans and liquidity pools: certain transfers by individuals and trustees into and out of qualifying arrangements on a no gain no loss basis until an economic disposal, to take effect from 2027-04-06 once enacted (status `proposed`); announced 2026-07-13 with draft legislation (TCGA 1992 Part 4A, ss. 151YA–151YK) · the Budget left the 18 % and 24 % rates and the £3,000 exempt amount unchanged for 2027/28 (OOTLAR Annex A) · first CARF data at HMRC by 2027-05-31 |
| summary60 | "The UK taxes crypto gains at 18% or 24% by income band, after a £3,000 allowance. Selling, swapping, spending, and gifting (except to a spouse or civil partner) are disposals; own-wallet moves are not. No holding exemption. Costs pool per token with same-day and 30-day matching. Self Assessment by 31 January; real time service by 31 December." |
| Caveats | which band the gains fall in; the 30-day rule around any sale; the pooled cost per token type (Proof of Calm lists each purchase and leaves the pooling to the accountant); staking and airdrop income; inherited tokens; negligible-value claims; cryptoasset loans and liquidity pools from 2027-04-06 (a proposal in Finance Bill 2026-27) |
| Decisive sources | GOV.UK CGT rates, https://www.gov.uk/capital-gains-tax/rates · GOV.UK CGT rates and allowances by tax year, updated 2026-04-13, https://www.gov.uk/guidance/capital-gains-tax-rates-and-allowances · HMRC Cryptoassets Manual CRYPTO20050, CRYPTO21200, CRYPTO21250, CRYPTO22100, CRYPTO22200 and CRYPTO22500, updated 2025-11-28, https://www.gov.uk/hmrc-internal-manuals/cryptoassets-manual/crypto22100 and its siblings · GOV.UK CGT losses, https://www.gov.uk/capital-gains-tax/losses · GOV.UK Self Assessment deadlines, https://www.gov.uk/self-assessment-tax-returns/deadlines · GOV.UK Report and pay your CGT, other gains (the real time Capital Gains Tax service), https://www.gov.uk/report-and-pay-your-capital-gains-tax/if-you-have-other-capital-gains-to-report · HMRC SA108 Notes 2025, https://assets.publishing.service.gov.uk/media/67e1612564220b68ed6a7009/SA108-Notes-2025.pdf · HMRC, Budget 2026 OOTLAR, 2026-10-28, https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/budget-2026-overview-of-tax-legislation-and-rates-ootlar · HMRC, "Cryptoasset loans and liquidity pools", 2026-07-13 (updated 2026-10-28), https://www.gov.uk/government/publications/cryptoasset-loans-and-liquidity-pools · GOV.UK CARF guidance, updated 2026-11-02, https://www.gov.uk/guidance/reporting-cryptoasset-user-and-transaction-data |

### 7.5 United States (US), federal only — confidence high (state taxes are extra and vary)

| Field | Value |
|---|---|
| Identity | USD · en-US · `$1,234.56` · `10/16/2026` · America/New_York, America/Chicago, America/Denver, America/Phoenix, America/Los_Angeles, America/Anchorage, Pacific/Honolulu · Internal Revenue Service, https://www.irs.gov · tax year = calendar year · Form 1040 by 15 April of the following year (an automatic 6-month extension moves the date to file, not the date to pay) |
| Classification | Digital assets are property, not currency (Notice 2014-21); held for investment they are capital assets; receipts for services, mining, staking or airdrops are ordinary income |
| Computation model | per-lot |
| Taxable events | sale-to-fiat: yes · crypto-to-crypto: yes (no like-kind deferral since 2018) · crypto-to-stablecoin: yes · spending: yes (paying a network fee in crypto is also a disposal of the fee units) · own-wallet transfer: no · gift: not a capital-gains event for the giver (gift-tax rules; $19,000 annual exclusion in 2026); the recipient takes carryover basis and the giver's holding period; inherited assets are stepped up and long-term · staking/mining/airdrop: ordinary income at receipt (Rev. Rul. 2019-24, 2023-14) |
| Rates | Short-term (held 1 year or less): ordinary rates 10–37 % by 2026 bracket · **Long-term (held more than 1 year): 0 %, 15 %, 20 %**; 2026 thresholds of taxable income (Rev. Proc. 2025-32): 0 % up to $49,450 single / $98,900 married filing jointly, 15 % up to $545,500 / $613,700, 20 % above · plus 3.8 % Net Investment Income Tax above $200,000 single / $250,000 joint (not indexed) · collectibles up to 28 % (some NFTs) |
| Allowances | none specific to crypto (no de minimis for personal transactions); net capital losses offset up to $3,000 of ordinary income a year |
| Holding rule | `{ kind: 'years', years: 1, effect: 'lower-rate' }` — "more than one year", counted from the day after acquisition to the day of disposal; the label is "long-term rate from", never "tax-free from" |
| Lot rule | `specific`, `lotScope: per-venue` — adequate identification per wallet or account since 2025-01-01 (Treas. Reg. 1.1012-1(j); the "universal" method ended; one-time allocation safe harbour of Rev. Proc. 2024-28), otherwise FIFO; Notice 2026-20 (2026-03-18) extends the relief for broker-held units to 2026-12-31 · no wash-sale rule for digital assets at present |
| Losses | short- and long-term netted; net losses offset $3,000 of ordinary income a year and carry forward indefinitely |
| Reporting | Form 1040 digital-asset question · Form 8949 and Schedule D; Schedule 1 for staking and airdrop income · Form 1099-DA from brokers: gross proceeds for sales from 2025-01-01 (first forms February 2026), adjusted basis for covered assets acquired from 2026-01-01 (first in early 2027) · penalties: failure to file 5 % a month up to 25 %; failure to pay 0.5 % a month; accuracy-related 20 % |
| Pending changes | H.R. 10357 "Digital Asset Tax Certainty Act" ($10 de minimis for network or transaction fees, wash-sale extension, staking and mining as ordinary income; Ways and Means markup scheduled for 2026-09-16; named by Decrypt via Yahoo Finance, 2026-09-15; text not fetched) · S. 2207 (de minimis for personal transactions with a gain under $300, capped at $5,000 a year; wash-sale extension; named by NTU Foundation, 2025-08-13; text not fetched) · Notice 2026-20 relief ends 2026-12-31 · 2027 thresholds in the autumn revenue procedure |
| summary60 | "The US taxes crypto as property. Selling, swapping or spending is a taxable event; moving between your own wallets is not. Held more than one year, gains use the lower long-term rates; one year or less, ordinary rates up to 37%. Sales match purchases per wallet. Losses offset gains, then USD 3,000 of income a year. Federal rules only." |
| Caveats (the first is mandatory on the card; the first holding condition, "Federal rate only … Confirm your state.", carries the state warning on the Log and the Plan) | "State income tax: 42 states levy one, with top rates from 2.5% to 13.3%; the other 8 levy none, and Washington taxes capital gains only (Tax Foundation, 2026; medium confidence)." · identification method and standing orders per broker (Notice 2026-20 relief ends 2026-12-31) · NFT collectibles rate (Notice 2023-27 look-through; Topic 409) · pending de minimis or wash-sale legislation · 1099-DA reconciliation · staking and airdrop income · gifts and inheritances · NIIT |
| Decisive sources | IRS, Digital assets, reviewed 2026-09-02, https://www.irs.gov/filing/digital-assets · Rev. Proc. 2025-32, 2025-10-09, https://www.irs.gov/pub/irs-drop/rp-25-32.pdf · IRS Topic 409, reviewed 2026-09-24, https://www.irs.gov/taxtopics/tc409 · IRS virtual-currency FAQ, reviewed 2026-06-30, https://www.irs.gov/individuals/international-taxpayers/frequently-asked-questions-on-virtual-currency-transactions · Rev. Proc. 2024-28, https://www.irs.gov/pub/irs-drop/rp-24-28.pdf · Notice 2026-20, 2026-03-18, https://www.irs.gov/pub/irs-drop/n-26-20.pdf · Instructions for Form 1099-DA (2026), reviewed 2026-04-30, https://www.irs.gov/instructions/i1099da · Tax Foundation, State individual income tax rates and brackets, 2026, 2026-02-17, https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/ |

### 7.6 Portugal (PT) — confidence high · ships in M1

| Field | Value |
|---|---|
| Identity | EUR · pt-PT · `1 234 567,89` (official: space thousands, comma decimal) · `16/10/2026` · Europe/Lisbon, Atlantic/Madeira, Atlantic/Azores · Autoridade Tributária e Aduaneira, Portal das Finanças, https://www.portaldasfinancas.gov.pt · tax year = calendar year · Modelo 3 filed 1 April–30 June of the following year |
| Classification | Category G (mais-valias), art. 10(1)(k) CIRS, for disposals of crypto-assets that are not securities · Category E (28 %) for staking or lending paid in fiat; paid in crypto it is taxed on later disposal · Category B when habitual or professional, and always for mining and validation · NFTs are outside the crypto definition · gratuitous transfers: stamp duty, not IRS |
| Computation model | per-lot |
| Taxable events | sale-to-fiat: yes (excluded when held ≥ 365 days and the counterparty is tax-resident in the EU, the EEA, or a treaty jurisdiction, but still declared in Anexo G1 Q7) · crypto-to-crypto: **no, deferred** (art. 10 n.º 23: the received crypto takes the acquisition value of the one given; no deferral when either party is tax-resident outside the EU/EEA or a treaty jurisdiction, n.º 24) · crypto-to-stablecoin: no, deferred like any swap (AT ruling PIV 28969 of 2025-10-31 treats an immediate technical conversion as a non-event; medium) · spending: yes · own-wallet transfer: no · gift or inheritance: no IRS; stamp duty 10 % on crypto deposited with an institution in Portugal, or with no institution when a gift's recipient or, for an inheritance, the deceased is domiciled there (CIS art. 4 n.º 4 e)); spouses, partners, descendants, and ascendants exempt (medium) · staking/lending: yes (Category E at 28 % when paid in fiat) |
| Rates | **28 %** autonomous rate on the positive balance of category-G crypto gains (art. 72(1)(c)), validFrom 2023-01-01 · optional aggregation (englobamento) at the progressive scale, 12.2–48 % in 2026 plus the solidarity surcharge (art. 68(1) as amended by Decreto-Lei n.º 212/2026 of 2026-11-04, in force 2026-11-05, for 2026 income from 2026-01-01) · the 35 % blacklisted-jurisdiction rate does not list art. 10(1)(k); the anti-haven mechanism for crypto is the loss of the exclusion and of the swap deferral |
| Allowances | none; the only relief is the 365-day exclusion · fees "necessárias e efetivamente suportadas" are deductible · purchases before 2023 count toward the 365 days (art. 220 Lei 24-D/2022) |
| Holding rule | `{ kind: 'days', days: 365, effect: 'exempt' }` — gains **and losses** on crypto "detidos por um período igual ou superior a 365 dias" are excluded (art. 10 n.º 22, numbered n.º 19 in 2023–2025 documents); a unit bought on 2026-03-01 qualifies on 2027-03-01 |
| Holding-rule conditions (shown beside the date) | "Tax-free only when the counterparty is tax-resident in the EU, the EEA, or a treaty jurisdiction (declared in Anexo G Q18B otherwise)." · "Exempt sales must still be declared (Anexo G1 Q7)." · "Whether the holding period carries across a crypto-to-crypto swap is unsettled. Proof of Calm treats a swap as a sale and a new purchase, so a new holding period starts for the coins received." · "Loss of Portuguese tax residence counts as a disposal (art. 10 n.º 25 CIRS, numbered n.º 22 in 2023–2025 documents)." |
| Lot rule | `fifo`, `lotScope: per-venue` — "os alienados são os adquiridos há mais tempo" (art. 43 n.º 8(g)), applied separately per custodian or platform when held at more than one (art. 43 n.º 9) |
| Losses | netted against crypto gains of the same year in category G; losses on units held ≥ 365 days are excluded along with the gains; the net loss carries forward 5 years **only** with englobamento (art. 55(1)(d)); losses against blacklisted-regime counterparties never count (art. 43 n.º 7) |
| Reporting | Modelo 3: Anexo G Quadro 18A (disposals held < 365 days, per operation with counterparty country), Quadro 18B (non-EU/EEA counterparties), **Anexo G1 Quadro 7 (exempt disposals, mandatory)**, Anexo J 9.4 for income treated as foreign-sourced (which annex applies to a foreign exchange is a recurring practitioner question), Anexo E code E21, Anexo B fields 419/422 · DAC8: Lei n.º 26/2026 de 3 de junho, effects from 2026-01-01; providers report residents to the AT by 31 May of the following year, first on 2027-05-31 |
| Pending changes | OE2027 proposal delivered 2026-10-08 with no crypto measure (general debate from 2026-10-27, final vote late November 2026) · OE2026 (Lei n.º 73-A/2025) had no crypto change (as reported by Montepio, 2025-10-10; the law itself located, not read) · "Lower rates in 6 IRS brackets" (Decreto-Lei n.º 212/2026), in force: the 28 % rate of art. 72(1)(c) does not change; Decreto-Lei n.º 212/2026 of 2026-11-04 (DR n.º 214/2026, Série I; approved 2026-10-29, promulgated 2026-11-02, in force 2026-11-05, the day after publication), under the authorisation Lei n.º 64-B/2026 of 2026-10-22 (Proposta de Lei n.º 108/XVII/2.ª), lowers the first 6 art. 68 n.º 1 rates to 12.2 %, 15.2 %, 20.7 %, 23.6 %, 30.6 %, and 34.6 %; its preamble applies the cut to 2026 income with effect from 2026-01-01, and its articles carry no other date; the AT consolidated text of 2026-11-05 holds the new table; `effectiveFrom` is 2026-01-01, `status.version` 2, `changedOn` 2026-11-05, `changeNotice` names the lower rates and the unchanged 28 % rate and 365-day rule · AT rulings PIV 28969 (2025-10-31) and PIV 29052 (2025-12-04: 2019 purchases qualify; exclusion limited to EU/EEA/treaty counterparties; habituality test) · the AT consolidated text renumbered the crypto rules to art. 10 n.ºs 20–25 (formerly 17–22); the data file stores both numberings |
| summary60 | "Portugal: gains on crypto held under 365 days are taxed at 28% by default. Units held 365 days or more are exempt when the counterparty is tax-resident in the EU, the EEA, or a treaty jurisdiction, but every sale must be declared. Crypto-to-crypto swaps are not taxed at the time. First-in, first-out per platform. Return filed April to June." |
| Caveats | counterparties outside the EU/EEA; the holding period across swaps; Anexo G 18A versus J 9.4 for foreign platforms; losses usable only with aggregation; staking; professional-activity risk; stamp duty on gifts |
| Decisive sources | CIRS art. 10, 43, 55, 72, AT consolidated text, accessed 2026-10-16 (art. 10 again on 2026-11-03), https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs10.aspx (and irs43, irs55, irs72) · CIRS art. 68, AT consolidated text, accessed 2026-11-02 and again on 2026-11-05 with the table of Decreto-Lei n.º 212/2026, https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cirs_rep/Pages/irs68.aspx · AT leaflet "Criptoativos – Conceito fiscal e tributação", 2024-03, https://info.portaldasfinancas.gov.pt/pt/apoio_contribuinte/Folhetos_informativos/Documents/Criptoativos.pdf · Ofício Circulado n.º 20269/2024, 2024-03-24, https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/instrucoes_administrativas/Documents/Oficio_Circulado_20269_2024.pdf · PIV 28969, 2025-10-31, https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/informacoes_vinculativas/rendimento/cirs/Documents/PIV_28969.pdf · PIV 29052, 2025-12-04, https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/informacoes_vinculativas/rendimento/cirs/Documents/PIV_29052.pdf · Lei n.º 26/2026, DR n.º 107/2026 Série I, 2026-06-03, https://files.diariodarepublica.pt/1s/2026/06/10700/0001000066.pdf · Lei n.º 24-D/2022 (art. 220), DR n.º 251/2022 Série I, 2.º supplement, 2022-12-30, accessed 2026-11-04, https://files.diariodarepublica.pt/1s/2022/12/25102/0009000377.pdf · Código do Imposto do Selo art. 1, 4, 6 and the Tabela Geral (verba 1.2), AT consolidated text, accessed 2026-11-04, https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/selo/Pages/selo1.aspx (and selo4, selo6, ccod-selo-tabgiselo) · Lei n.º 64-B/2026, DR n.º 205/2026 Série I, supplement, 2026-10-22, https://files.diariodarepublica.pt/1s/2026/10/20501/0000400004.pdf · Decreto-Lei n.º 212/2026, DR n.º 214/2026 Série I, pages 5–6, 2026-11-04, accessed 2026-11-05, https://files.diariodarepublica.pt/1s/2026/11/21400/0000500006.pdf · Comunicado do Conselho de Ministros, 2026-10-29, accessed 2026-11-02, https://portugal.gov.pt/gc25/governo/comunicados-do-conselho-de-ministros/comunicado-do-conselho-de-ministros-de-29-de-outubro-de-2026 · Presidência da República, note of 2026-11-02, accessed 2026-11-02, https://www.presidencia.pt/atualidade/toda-a-atualidade/2026/11/presidente-da-republica-promulga-dois-diplomas-do-governo/ · KPMG Portugal on the OE2027 proposal, 2026-10 (medium) |

### 7.7 Germany (DE) — confidence high for 2026, medium for 2027 · ships in M1

| Field | Value |
|---|---|
| Identity | EUR · de-DE · `1.234.567,89` · `16.10.2026` · Europe/Berlin, Europe/Busingen · Bundesministerium der Finanzen (policy and BMF-Schreiben), Bundeszentralamt für Steuern (DAC8), the local Finanzamt, filing via ELSTER · tax year = calendar year · return for 2026 due 2027-07-31 (with an adviser 2028-02-29) |
| Classification | Private Veräußerungsgeschäft, § 23(1) sentence 1 no. 2 EStG, taxed at the personal progressive rate (not Abgeltungsteuer) · staking and lending rewards § 22 no. 3 EStG · administrative basis BMF-Schreiben of 2025-03-06 "Einzelfragen zur ertragsteuerrechtlichen Behandlung bestimmter Kryptowerte" · BFH judgment of 2023-02-14, IX R 3/22 |
| Computation model | per-lot |
| Taxable events | sale-to-fiat: yes when 1 year or less between acquisition and sale; tax-free after more than 1 year · crypto-to-crypto: yes (a disposal at market value and a new acquisition; a new holding period starts for the coin received) · crypto-to-stablecoin: yes (same) · spending: yes · own-wallet transfer: no (keep records so the holding period can be traced) · gift: no income tax; Schenkungsteuer may apply; the recipient steps into the giver's acquisition date and cost (§ 23(1) sentence 3) · staking/lending: yes, § 22 no. 3 income at receipt (Freigrenze EUR 256); passive staking or lending does **not** extend the holding period to 10 years (BMF 2022 and 2025) |
| Rates | personal progressive scale § 32a EStG for 2026: 0 % to EUR 12 348; 14 % rising to 42 % at EUR 69 879; 45 % from EUR 277 826; plus Solidaritätszuschlag 5.5 % of the income tax above EUR 20 350 (single) / 40 700 (joint) with a sliding zone; plus church tax 8–9 % where applicable (validFrom 2026-01-01) · proposed from 2027 for new acquisitions only: 25 % plus Soli (26.375 %) (draft, see pending) |
| Allowances | **Freigrenze EUR 1000 per calendar year** on the total of all § 23 gains (crypto plus other private sales): at EUR 1000 or more the entire amount is taxable (a cliff, not an allowance); in force since assessment year 2024 (previously EUR 600) · Freigrenze EUR 256 per year for § 22 no. 3 income · the Sparer-Pauschbetrag does not apply to § 23 gains today |
| Holding rule | `{ kind: 'years', years: 1, effect: 'exempt' }` (the in-app "tax-free from" line: what it may say is in §1) — taxable only when "der Zeitraum zwischen Anschaffung und Veräußerung nicht mehr als ein Jahr beträgt"; the day of acquisition is excluded and the period ends on the corresponding calendar day 1 year later (§ 108 AO with §§ 187–188 BGB): bought 2026-03-15 → a sale on 2027-03-15 is still inside the year; from 2027-03-16 it is tax-free. "365 days" is wrong in leap years; the core's `years` rule (anniversary plus 1 day) is right |
| Holding-rule conditions | "A swap or a purchase paid in crypto starts a new holding period for the coins received." · "Gifts keep the giver's holding period." |
| Lot rule | `fifo`, `lotScope: per-venue` — "walletbezogene Betrachtung"; the BMF accepts FIFO or individual identification elected per wallet and per crypto-asset, applied consistently; average cost as the fallback (medium-high) |
| Losses | only against § 23 gains (not salary or capital income); carry-back 1 year, carry-forward unlimited within § 23; § 22 no. 3 losses only against § 22 no. 3 income |
| Reporting | the taxpayer bears the burden of proof; software tax reports accepted if plausible and consistent (BMF-Schreiben of 2025-03-06), as CMS 2025-06-26 holds it, the source the card links for reporting |
| Pending changes | **BMF Referentenentwurf of 2026-09-30, "Gesetz zur Reform der Besteuerung bestimmter Kryptowerte im Privatvermögen" — status: proposed.** "Tauschkryptowerte" (MiCA crypto-assets used as a means of exchange, e.g. BTC and ETH) acquired **after 2026-12-31** would become § 20 EStG capital income: 25 % plus Soli regardless of holding period; staking and lending rewards as § 20(1) no. 12-E; withholding by domestic providers from 2028-01-01; substitute base of 50 % of proceeds when the cost is unknown; e-money tokens, NFTs, security and RWA tokens excluded; pre-2027 holdings grandfathered under §§ 22/23. The cabinet slot of 2026-10-14 passed without a decision; the Bundestag rejected a Greens bill to abolish the holding period immediately on 2026-10-08 (445–132). If enacted, the profile gets `holdingRuleOverrides: [{ acquiredFrom: '2027-01-01', rule: { kind: 'none' } }]` and the card changes · 2027 tariff values (Grundfreibetrag) and Soli thresholds arrive with the annual tax law |
| summary60 | "Germany: crypto sold more than one year after purchase is tax-free. Sold within a year, the gain is taxed at the personal income-tax rate, and swaps and purchases with crypto count as sales. Such gains totalling under EUR 1000 a year are tax-free. First-in, first-out per wallet. A draft law would end the one-year rule for coins bought from 2027." |
| Caveats | the exact day count; the EUR 1000 cliff; staking and lending (EUR 256 rule); the reform's cut-off and grandfathering (a draft, may change); losses; church tax; the records the Finanzamt expects |
| Decisive sources | § 23 EStG, § 22 EStG, § 32a EStG, gesetze-im-internet.de, accessed 2026-10-16 (§ 23 again on 2026-11-03), https://www.gesetze-im-internet.de/estg/__23.html (and __22, __32a) · § 3 SolZG 1995, https://www.gesetze-im-internet.de/solzg_1995/__3.html · BMF-Schreiben 2025-03-06, IV C 1 - S 2256/00042/064/043, https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2025-03-06-einzelfragen-kryptowerte.html (server error on 2026-10-16; content via Forvis Mazars 2025 and CMS 2025-06-26, medium-high; the letter's PDF read on 2026-11-04, https://www.bundesfinanzministerium.de/Content/DE/Downloads/BMF_Schreiben/Steuerarten/Einkommensteuer/2025-03-06-einzelfragen-kryptowerte-bmf-schreiben.pdf?__blob=publicationFile&v=2) · BMF-Schreiben 2022-05-10, IV C 1 - S 2256/19/10003 :001, accessed 2026-11-04, https://www.bundesfinanzministerium.de/Content/DE/Pressemitteilungen/Finanzpolitik/2022/05/2022-05-09-einzelfragen-zur-ertragsteuerrechtlichen-behandlung-von-virtuellen-waehrungen-und-von-sonstigen-token-bmf-schreiben.pdf?__blob=publicationFile&v=1 · BFH, Urteil of 2023-02-14, IX R 3/22, accessed 2026-11-04, https://www.bundesfinanzhof.de/en/entscheidungen/entscheidungen-online/decision-detail/STRE202310057/ · § 108 AO, §§ 187–188 BGB, gesetze-im-internet.de, accessed 2026-11-04, https://www.gesetze-im-internet.de/ao_1977/__108.html (and bgb/__187, bgb/__188) · PwC Germany on the Referentenentwurf, 2026-10-05, https://blogs.pwc.de/de/steuern-und-recht/article/257144/ · Grant Thornton, 2026-09-25, https://www.grantthornton.de/themen/2026/bmf-plant-reform-der-krypto-besteuerung/ · ETL, 2026-10-12, https://www.etl.de/aktuelles/kryptobesteuerung-soll-sich-ab-2027-aendern/ · Haufe on the DAC8-Umsetzungsgesetz, 2025-12-19, https://www.haufe.de/steuern/gesetzgebung-politik/dac8-umsetzungsgesetz_168_635554.html · the BMF draft PDF (to be read by the reviewer): https://www.bundesfinanzministerium.de/Content/DE/Gesetzestexte/Gesetze_Gesetzesvorhaben/Abteilungen/Abteilung_IV/21_Legislaturperiode/2026-09-30-Reform-Besteuerung-Kryptowerte-PV/1-Referentenentwurf.pdf |

Queued for the next full review (due 2027-01-01), decided 2026-11-23 on the owner's delegation of
2026-11-18 (not the owner's own review or signature; #409). The lot rule and the reporting line keep
their two secondary sources, `de-forvis-mazars-bmf-2025` and `de-cms-bmf-2025`, until then: a
truthful change rewords three lines a person reads and adds a source, so the card's "Reviewed on"
date must move with a read of every source of the file, which is the owner's full review. What that
review applies, from the BMF letter of 6 March 2025 as read on 2026-11-19:

- `lotRule` and `reporting` point to `de-bmf-2025-03-06`, the BMF letter and already a source of the
  file, and the entries `de-forvis-mazars-bmf-2025` and `de-cms-bmf-2025` go.
- The lot-rule text and its note follow Rz. 61 and 62: unit by unit where each unit can be
  identified; otherwise first in, first out per wallet and per crypto-asset for the holding period,
  with cost by the average method or, as a simplification, first in, first out. Write "the average
  method", never "average cost", which is Portfolio's own label.
- The reporting line follows Rz. 87 to 90: the facts lie with the taxpayer, who must cooperate;
  missing records count against the taxpayer; a tax report that appears plausible can be the basis
  of the assessment. It drops "bears the burden of proof" and does not write "must keep records":
  the letter says neither.
- A source `de-solzg-4` is added (§ 4 SolZG 1995, which states the 5.5 % and the sliding zone;
  https://www.gesetze-im-internet.de/solzg_1995/__4.html, read 2026-11-19), and the rate's label
  names §§ 3 and 4.
- The pt-PT overlay follows with the same figures.
- Then the two exceptions in `packages/content/src/profiles/invariants.test.ts` go and the rule
  moves into the validator.

Reworded on 2026-11-25 without a new read of the sources, so `lastReviewed` stays: `summary60` says
that the year's § 23 gains together stay tax-free under EUR 1000, as the Allowances row does, where
it could read as each gain, and writes "the personal income-tax rate", since a country's rule is not
the reader's plan (`docs/LEGAL.md` §3, behaviour 5).

One more lead for that review: `filingNote`'s 31 July 2027 falls on a Saturday, and § 108(3) AO
moves a deadline that ends on a Saturday to the next working day
(https://www.gesetze-im-internet.de/ao_1977/__108.html, read 2026-11-19); check it.

### 7.8 Netherlands (NL) — confidence high

| Field | Value |
|---|---|
| Identity | EUR · nl-NL · `1.234.567,89` (`€ 1.234,56`) · `16-10-2026` · Europe/Amsterdam · Belastingdienst, https://www.belastingdienst.nl · tax year = calendar year · aangifte inkomstenbelasting due by the date in the aangiftebrief, often 1 May of the following year (extension to 1 September on request, with an aangiftebrief) |
| Classification | Box 3 (inkomen uit sparen en beleggen): crypto is an "overige bezitting"; a deemed (forfaitair) return on the value at 1 January is taxed, not the actual gain; the tegenbewijsregeling lets the taxpayer prove a lower actual return (which counts realised and unrealised changes, with no allowance) · box 1 only when activity exceeds normal asset management |
| Computation model | `wealth-snapshot`, date `01-01` |
| Taxable events | none of sale, swap, stablecoin swap, spending or own-wallet transfer is a taxable event; what matters is what is held on 1 January 00:00 · gifts and inheritance: schenk- or erfbelasting for the recipient (the 2026 exemption figures are queued, §7.12) · staking rewards: no separate tax under the forfait (they raise next year's value); direct return under the tegenbewijsregeling (the Belastingdienst pages the profile cites name neither staking nor airdrops, read 2026-11-05) |
| Rates | box 3 rate **36 %** on the deemed return (the rate's source: Belastingdienst, "Moet ik aangifte doen en belasting betalen over mijn crypto's?", which states the rate and the deemed percentages) · forfait for overige bezittingen **6.00 %** for 2026 (final; 2025: 5.88 %; 2024: 6.04 %), so the effective burden on crypto is about 2.16 % of the 1 January value above the allowance · 2027 (Belastingplan 2027, Kamerstuk 37022, pending): 36 %, forfait 6.37 % (Deloitte 2026-09-17; a primary Kamerstuk is queued, §7.12); allowance at the bill's indexation, factor 1.01248 raised to 1.015548 by the third nota van wijziging (2026-11-04); the cabinet's 2026-09-29 cut to EUR 30 846 and +1.5 points on the forfait withdrawn 2026-11-03 |
| Allowances | heffingsvrij vermogen **EUR 59 357** per person for 2026, EUR 118 714 for fiscal partners (2025: EUR 57 684); the Belastingplan 2026 bill's EUR 51 396 and 7.78 % were removed by a Tweede Kamer amendment in November 2025 · no allowance under the tegenbewijsregeling · minors' crypto is attributed to the parents |
| Holding rule | `none` (no gains tax exists; "the Netherlands does not tax your sale; it taxes a deemed return on what you hold on 1 January") |
| Lot rule | `unspecified`, `lotScope: global` (irrelevant under the forfait; under the tegenbewijsregeling the year's totals of purchases and sales plus the 1 January and 31 December values are needed, not lots) |
| Losses | no loss concept under the forfait; a negative actual return counts as EUR 0 with no carry-forward or carry-back; the box 3 bill as adopted by the Tweede Kamer (start proposed for 2029, 2028 if feasible, in the cabinet's letter of 2026-11-03) would allow carry-forward above a EUR 500 threshold |
| Reporting | tick "Cryptobezittingen" (from tax year 2025) and enter the 1 January value using the rate of the exchange used; inaccessible crypto can be valued at nil if proven · the return asks whether to report werkelijk rendement · DAC8: Wet implementatie EU-richtlijn gegevensuitwisseling cryptoactiva, Stb. 2026/79 (2026-04-10), effective from 2026-01-01; providers report to the Belastingdienst by 2027-01-31 for 2026; the Belastingdienst states no 1 January balances are delivered, so self-reporting stays · penalties: verzuimboete EUR 385 for late filing (medium), vergrijpboete up to 300 % for concealed box 3 assets, 12-year recovery for foreign assets |
| Pending changes | **Wet werkelijk rendement box 3**: adopted by the Tweede Kamer 2026-02-12 (Rijksoverheid timeline); the Eerste Kamer postponed its vote on 2026-06-30 pending a novelle; cabinet letters of 2026-09-15 and 2026-09-29 ("scenario 4": a realisation-based vermogenswinstbelasting for financial instruments from 2028 and all assets by 2030; heffingsvrij inkomen EUR 1000); novelle to the Raad van State 2026-10-02; Eerste Kamer January 2027 at the earliest; start proposed for 2029-01-01, 2028-01-01 if feasible (letter of 2026-11-03); whether crypto counts as a "financial instrument" is not yet published · amendment sent to the Tweede Kamer 2026-11-03 (Rijksoverheid timeline): the vermogenswinstbelasting of the new box 3 system extends to all financial instruments, shares and tradable debt instruments such as bonds and options included · Belastingplan 2027 votes 2026-11-12 (TK), then the Eerste Kamer |
| summary60 | "Netherlands: selling, swapping, or spending crypto is not taxed. Your crypto's value on 1 January counts in box 3: in 2026 a deemed 6,00% of assets above EUR 59 357 per person is taxed at 36%. If what you actually made was lower, you can report that instead. A system taxing what you actually make is proposed for 2029." |
| Caveats | whether to use the tegenbewijsregeling (unrealised gains count); the 2027 allowance (which depends on the Belastingplan 2027) and forfait; the reform proposed for 2029 (2028 if feasible) and crypto's treatment under it; box 1 risk for very active traders; the valuation source at 1 January; DAC8 data matching |
| Product note | Dutch users get a "Value on 1 January <year>" line on Portfolio, for the current calendar year (built: the holdings at the start of 1 January are those at the end of 31 December of the year before, priced at the daily closes dated that day, the price at 00:00 UTC on 1 January, ADR-0036, shown only from a copy fetched at or after 00:10:30 UTC on 1 January, since CoinGecko serves that point from 00:10 UTC and caches its answer 30 s (ADR-0036's Readings of 2026-11-08); in the currency of the closes Portfolio loads, never stored; labelled as an estimate with the closes' date, the coins it covers and the credit, and with the past-performance line when the value chart above it shows none; `docs/CONTENT-STYLE.md` §3 words it, `docs/DOMAIN.md` §3.13 owns `snapshotValue`) and a snapshot export (1 January value, totals of purchases and sales, 31 December value) instead of a lot export: the 1 January units, then the year's purchases, `held` entries and sales, and the 31 December units, empty while the year runs (built 2026-11-08 on `taxYearSnapshot`, `docs/DOMAIN.md` §3.13). The file's value cells stay empty while `PUBLISH.csv` of `packages/data` is off, since no downloaded file holds values derived from CoinGecko data (ADR-0036 Readings, 2026-11-08). With the switch on, the value cells of each coin with a published file fill from its reference closes (built 2026-12-02, #699, behind the switch; `docs/DOMAIN.md` §3.13 names the closes and when a cell stays empty). The file names no box, rate, allowance or deadline |
| Decisive sources | Belastingdienst, "Moet ik aangifte doen en belasting betalen over mijn crypto's?", accessed 2026-10-16, https://www.belastingdienst.nl/wps/wcm/connect/nl/werk-en-inkomen/content/aangifte-doen-en-belasting-betalen-met-cryptos · Belastingdienst, "Wat is mijn werkelijk rendement?", https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3/content/wat-is-mijn-werkelijk-rendement · Belastingdienst, "Box 3: uitleg en tarieven", https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/boxen_en_tarieven/box_3/box_3 · Belastingdienst DAC8 page, https://www.belastingdienst.nl/wps/wcm/connect/nl/ondernemers/content/wet-implementatie-eu-richtlijn-gegevensuitwisseling-cryptoactiva · Eerste Kamer dossier 36.782, https://www.eerstekamer.nl/wetsvoorstel/36782_wet_implementatie_eu · Rijksoverheid, "Tijdlijn Wet werkelijk rendement box 3", latest entry 2026-11-03 (read 2026-11-05), https://www.rijksoverheid.nl/themas/werk/inkomstenbelasting/plannen-werkelijk-rendement-box-3/tijdlijn-werkelijk-rendement-box-3 · Ministerie van Financiën, letter of 2026-11-03 (Kamerstuk 37053, nr. 5; read 2026-11-05), https://www.eerstekamer.nl/behandeling/20261103/brief_regering_aanbiedingsbrief/document3/f=/vn2boh2krkzv.pdf · Belastingdienst, "Wanneer moet mijn aangifte inkomstenbelasting binnen zijn?", accessed 2026-11-05, https://www.belastingdienst.nl/wps/wcm/connect/nl/belastingaangifte/content/wanneer-moet-ik-aangifte-doen · TaxLive dossier, updated 2026-10-06 (medium-high) · SRA, box 3 figures 2026, 2026-01-08 (medium) |

### 7.9 Spain (ES) — confidence high

| Field | Value |
|---|---|
| Identity | EUR · es-ES (also ca-ES, gl-ES, eu-ES) · `1.234.567,89` · `16/10/2026` · Europe/Madrid, Atlantic/Canary (Africa/Ceuta) · Agencia Estatal de Administración Tributaria, https://sede.agenciatributaria.gob.es (the Basque and Navarre foral haciendas have their own IRPF) · tax year = calendar year · Renta (Modelo D-100) for 2025: 8 April to 30 June 2026, set each year by order; Modelo 721 from 1 January to 31 March |
| Classification | ganancias y pérdidas patrimoniales in the savings base (art. 46(b) LIRPF); each type of coin is a distinct asset · professional trading or mining: economic activity · the regional wealth tax (Impuesto sobre el Patrimonio, 31 December value) and the temporary solidarity tax above EUR 3 million also exist |
| Computation model | per-lot |
| Taxable events | sale-to-fiat: yes · crypto-to-crypto: yes (a permuta, art. 37.1.h: gain against the higher of the market values of the coin given or received, which becomes the new cost) · crypto-to-stablecoin: yes · spending: yes · own-wallet transfer: no (the estate's composition does not change, art. 33.1 LIRPF) · gift: **the giver realises a taxable gain** on the ISD value, capped at market value (art. 36 LIRPF); losses from gifts are not deductible (art. 33.5.c); the recipient pays regional ISD; inheritance: no IRPF gain for the deceased · staking/airdrop: depends (no AEAT page read covers them) |
| Rates | savings scale (state plus regional halves, identical): **19 %** to EUR 6000; **21 %** to 50 000; **23 %** to 200 000; **27 %** to 300 000; **30 %** above 300 000, applied progressively to the whole savings base; validFrom 2025-01-01 (Ley 7/2024 added the 30 % bracket; 2024 top rate 28 %); unchanged for 2026 because no 2026 tax law passed · general base 19–47 % (up to about 54 % in some regions) for professional income |
| Allowances | none for crypto gains · Modelo 721 only when crypto held with a **foreign custodian** exceeds EUR 50 000 at 31 December (art. 42 quater RGAT); later returns once that balance has grown by more than EUR 20 000 since the last one filed; self-custody wallets excluded · wealth tax: state allowance EUR 700 000 plus EUR 300 000 main home, regions vary |
| Holding rule | `none` |
| Lot rule | `fifo` per type of coin (AEAT manual updated 2026-03-17); the TSJ del País Vasco (judgment of 2025-01-09, ECLI:ES:TSJPV:2025:41, a Bizkaia foral case, as reported by Cuatrecasas on 2025-02-28; text not fetched) held that FIFO is not mandatory for crypto; the AEAT manual still states FIFO. Working rule FIFO, dispute flagged |
| Losses | gains and losses from transfers netted within the savings base; a remaining negative balance offsets positive capital income up to 25 %; the rest carries forward 4 years (art. 49 LIRPF) · losses from platform insolvency only under art. 14.2.k conditions · losses from gifts not deductible |
| Reporting | Modelo D-100: a specific section for transfers and exchanges of virtual currencies; losses pending carry-forward in annex C · Modelo 721 (Orden HFP/886/2023) · Modelos 172/173 are filed by Spanish-resident providers, not individuals · **DAC8 not transposed**: the LGT reform bill 121/000060 (filed 2025-06-05, "Caducado" on the Congreso de los Diputados initiative page read 2026-11-05) lapsed when the Cortes were dissolved (RD 806/2026, BOE 2026-10-06, https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-20742); foreign providers still report Spanish residents to their own member state, which exchanges with the AEAT · penalties LGT arts. 191 ff.: 50–150 % of unpaid tax plus interest (the former Modelo 720 "super-penalties" were struck down by the CJEU in 2022) |
| Pending changes | none (`pendingChanges` holds rule changes only) · caveat: "What changes after the election of 29 November 2026" · the watched facts: §7.12 |
| summary60 | "Spain: every sale, crypto-to-crypto swap, or payment with crypto is a taxable event. No holding-period exemption. Net gains are taxed in the savings base at 19 % to 30 %. First-in, first-out per coin. Losses offset gains and carry forward 4 years. Crypto held with a foreign custodian above EUR 50 000 must be reported on Modelo 721 by 31 March." |
| Caveats | the FIFO dispute; staking and airdrop classification; the 25 % cross-offset; gifts (the giver pays); regional wealth tax; Basque and Navarre foral rules; the pending DAC8 law; post-election changes |
| Decisive sources | AEAT, Manual práctico de Renta 2025, "Compra y venta de monedas virtuales", updated 2026-03-17, https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025/c11-ganancias-perdidas-patrimoniales/monedas-virtuales/compra-venta-monedas-virtuales-tributacion-inversor.html · AEAT manual, savings-base scale (gravamen estatal / autonómico) and integración y compensación pages (same manual) · AEAT, Modelo 721 FAQ and deadlines, https://sede.agenciatributaria.gob.es/Sede/todas-gestiones/impuestos-tasas/declaraciones-informativas/modelo-721-decla-sobre-monedas-extranjero/preguntas-frecuentes-sobre-modelo-721.html, and its deadlines page, published 2026-09-08, https://sede.agenciatributaria.gob.es/Sede/todas-gestiones/impuestos-tasas/declaraciones-informativas/modelo-721-decla-sobre-monedas-extranjero/plazos-presentacion.html · BOE, RD 1065/2007 (RGAT) art. 42 quater, https://www.boe.es/buscar/act.php?id=BOE-A-2007-15984 · La Moncloa, election announcement, 2026-10-05, https://www.lamoncloa.gob.es/presidente/actividades/Paginas/2026/051026-sanchez-convocatoria-elecciones.aspx · Ministerio de Hacienda, prórroga PGE, 2025-12-23 · Cuatrecasas, "El TSJPV resuelve que el método FIFO no se aplica a criptomonedas", 2025-02-28, https://www.cuatrecasas.com/es/spain/fiscalidad/art/criptomonedas-metodo-fifo-hacienda-foral (medium; the judgment's text not fetched) · Congreso de los Diputados, initiative 121/000060 (proyecto de ley, presented 2025-06-05, "Caducado"), read 2026-11-05, https://www.congreso.es/es/busqueda-de-iniciativas?p_p_id=iniciativas&p_p_lifecycle=0&p_p_state=normal&p_p_mode=view&_iniciativas_mode=mostrarDetalle&_iniciativas_legislatura=XV&_iniciativas_id=121%2F000060 |

For the full review of 1 January 2027 (`docs/CONTENT-OPS.md` §2; Spain's own `nextReviewDue` is
2027-11-05), noted on 2026-11-23: `summary60` says that crypto held
with a foreign custodian above EUR 50,000 must be reported on Modelo 721 by 31 March, while art. 42
quater.6 RGAT makes a return in later years obligatory only after the joint balance has risen by
more than EUR 20,000 over the one of the last return filed
(https://www.boe.es/buscar/act.php?id=BOE-A-2007-15984, read 2026-11-19). The card's Allowances row
already holds the later-years rule. The summary is at its 60-word limit in English and in pt-PT, so
the review agent cannot make the change, and the owner rewrites the sentence by hand.

### 7.10 France (FR) — confidence high

| Field | Value |
|---|---|
| Identity | EUR · fr-FR · `1 234 567,89` (`1 234,56 €`, narrow no-break space) · `16/10/2026` · Europe/Paris plus overseas zones · Direction générale des Finances publiques, https://www.impots.gouv.fr, doctrine at https://bofip.impots.gouv.fr · tax year = calendar year · online declaration opens in April of the following year (the card's note cites no page for the month; queued, §7.12); the closing date differs by département (14 April 2026; online closing 21 May, 28 May or 4 June 2026 by département number; impots.gouv.fr calendrier fiscal 2026-04, https://www.impots.gouv.fr/particulier/calendrier-fiscal/2026-04, read 2026-11-05) |
| Classification | plus-values de cession d'actifs numériques, art. 150 VH bis CGI, for occasional disposals; since loi n° 2026-534 of 2026-06-25 (art. 91) the article covers only MiCA crypto-assets for disposals from 2026-01-01; NFTs under the new art. 150 VH ter · activity like a professional one: BNC; commercial activity: BIC |
| Computation model | **`portfolio-wide`**: for each taxable cession, gain = cession price − (total acquisition price of the whole portfolio × cession price ÷ global value of the whole portfolio immediately before the cession); fractions used in earlier cessions reduce the total acquisition price; fees reduce the cession price. The app cannot flag a lot as exempt; form 2086 asks for the estimated global portfolio value at each sale; what the export carries: the Product note |
| Taxable events | sale-to-fiat: yes · crypto-to-crypto: **no, deferred** (sursis; an exchange with a cash balancing payment is taxable) · crypto-to-stablecoin: no, deferred like any swap (I-3898, adopted 2026-10-16 in a bill rejected 2026-11-04) · spending: yes · own-wallet transfer: no · gift: not a cession à titre onéreux; gift and inheritance duties apply · staking/airdrop: mining and staking rewards are BNC (FAQ); airdrops not addressed by the FAQ |
| Rates | **PFU 31.4 %** = 12.8 % income tax + 18.6 % social levies (CSG 10.6 % after the LFSS 2026, CRDS 0.5 %, prélèvement de solidarité 7.5 %), validFrom 2025-01-01 (LOI n° 2025-1403 du 30 décembre 2025, art. 12, read on Légifrance on 2026-11-05: « A compter de l'imposition des revenus de l'année 2025 »; the social levies were 17.2 % and the flat total 30 % before, BOI-RPPM-PVBMC-30-30 § 10; the card's note holds only the FAQ's split and option) · irrevocable yearly option for the progressive scale instead of the 12.8 % (BOI-RPPM-PVBMC-30-30 § 15: exercised for all the year's gains, irrevocable; the FAQ: box 3CN, « Cette option est définitive ») · CEHR 3 %/4 % and the CDHR 20 % floor for high incomes |
| Allowances | **EUR 305** threshold (art. 150 VH bis II B; BOI-RPPM-PVBMC-30-10 § 90) on the household's total gross disposal prices (not gains) of taxable cessions in the year, excluding deferred swaps: at or below it, all gains are exempt; above it, everything is taxable from the first euro (a cliff; not indexed since 2019); PLF 2027 amendments to raise it were not supported (named by ORWL Avocats, 2026-10-16) |
| Holding rule | `none` |
| Lot rule | `unspecified` (no lots; see the computation model); a per-asset weighted-average cost method was in I-3898, adopted 2026-10-16 in a bill rejected 2026-11-04 |
| Losses | a loss offsets only gains of the same nature in the same year (art. 150 VH bis IV); no carry-forward (a 10-year carry-forward amendment was rejected on 2026-10-16, named by ORWL Avocats, 2026-10-16) |
| Reporting | form 2042 C boxes 3AN (gain), 3BN (loss), 3CN (progressive option) · **annexe 2086** listing every taxable cession (date, global portfolio value, cession price, fees, total acquisition price, fractions already used) · **3916 / 3916-bis** for every account opened, held, used or closed abroad (foreign exchanges), each year with the income return (BOI-RPPM-PVBMC-30-30 § 70): EUR 750 per undeclared account, EUR 125 per omission, at most EUR 10 000 per return; EUR 1500 and EUR 250 when the accounts exceed EUR 50 000 at any time in the year (art. 1736 X CGI, § 80); loi 2026-534 extended this to wallet references (the card holds neither the yearly filing nor the fines; queued, §7.12) |
| Pending changes | **PLF 2027** (n° 3210, filed 2026-10-01) rejected by the Assemblée nationale on 2026-11-04 (T.A. n° 362, AN dossier, read 2026-11-05); amendment I-3898 had been adopted on 2026-10-16 (AN amendment page https://www.assemblee-nationale.fr/dyn/17/amendements/3210A/AN/3898) · other amendments to the bill, named by ORWL Avocats, 2026-10-16: an exit tax on crypto, a self-hosted wallet declaration, a personal wealth-type tax including crypto · a BOFiP update for the MiCA scope (the BOI-RPPM-PVBMC-30 series still shows the 2019 text) |
| summary60 | "France: selling crypto for euros or paying with crypto is taxable; swapping one crypto for another is not. Gains are taxed at a flat 31,4 %, or at your progressive rate on request. If your household's sales in a year total EUR 305 or less, nothing is due. Gains are computed on your whole portfolio, not per coin." |
| Caveats | the portfolio-wide formula (the value of all holdings at each sale); the EUR 305 cliff; losses same-year only; foreign-platform declarations and their penalties; staking and airdrops; CEHR and CDHR; the PLF 2027 measures (not law yet) |
| Product note | the French tax-year export (built 2026-11-08 on `taxYearCessions`, `docs/DOMAIN.md` §3.13) lists each sale in the log as a block: a holding row per coin held just before it, then the sale row with the date, the proceeds and the fee as logged and the sums of the purchases and costed `held` entries logged before it, never reduced by earlier sales. While `PUBLISH.csv` of `packages/data` is off, the estimated global portfolio value form 2086 asks for fills only when the coin sold was the only coin held, since the file holds no market price but the sale's own and no downloaded file holds values derived from CoinGecko data (ADR-0036 Readings, 2026-11-08). With the switch on, the file values each other coin held at its reference close dated the sale day, and the estimate fills only when every coin held has a value (built 2026-12-02, #699, behind the switch; `docs/DOMAIN.md` §3.13). It computes nothing from line 221 on (no fraction, net cost, gain or EUR 305 test, §1) and names no form line |
| Decisive sources | impots.gouv.fr, "Comment déclarer les plus ou moins-values sur cessions d'actifs numériques ?", modified 2026-07-17, https://www.impots.gouv.fr/particulier/questions/comment-declarer-les-plus-ou-moins-values-sur-cessions-dactifs-numeriques · Légifrance, CGI art. 150 VH bis in the version in force since 2026-07-01 (LEGIARTI000050366751, not the 2019 text), read 2026-11-05, https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000050366751 · BOFiP BOI-RPPM-PVBMC-30-10, -20, -30 (2019-09-02; -30 also 2024-04-23), https://bofip.impots.gouv.fr/doctrine/pgp/11967-PGP · DGFiP formulaire 2086 for gains made in 2025, https://www.impots.gouv.fr/sites/default/files/formulaires/2086/2026/2086_5515.pdf · Assemblée nationale, PLF 2027 dossier, read 2026-11-05, https://www.assemblee-nationale.fr/dyn/17/dossiers/PLF_2027 · CMS Francis Lefebvre on loi 2026-534, 2026-06-10, https://cms.law/fr/fra/legal-updates/loi-fraudes-plusieurs-mesures-concernent-les-crypto-actifs · ORWL Avocats on the PLF 2027 amendments, 2026-10-16, https://www.orwl.fr/plf-2027-et-cryptos-ce-que-le-budget-pourrait-changer-pour-vos-impots/ · Légifrance, LOI n° 2025-1403 du 30 décembre 2025 de financement de la sécurité sociale pour 2026, art. 12, read 2026-11-05, https://www.legifrance.gouv.fr/jorf/article_jo/JORFARTI000053226452 · DLA Piper on the LFSS 2026 CSG rise, 2026-01 (medium, the secondary that reported the rise) · Légifrance, loi n° 2026-103 du 19 février 2026 de finances pour 2026 (identity only) |

### 7.11 Facts the owner's review run reads first (IT, BE, IE, GB, US)

1. Italy: the 33 % rate and the crypto-only loss ring-fence (intergroup draft of 2026-09-24; DDL Bilancio 2027 by 2026-12-31).
2. Ireland: enactment of 31 % (Finance (No. 2) Act 2026, December 2026); Budget 2028 (October 2027).
3. Belgium: the 2027 indexed exemption, the assessment-year-2027 return codes, further circulars on crypto valuation, the Constitutional Court's ruling on case 8663 and the cases joined to it (loss categories settled by the law and the memorandum, read 2026-12-04, §7.2).
4. US: the end of Notice 2026-20 relief on 2026-12-31; first basis-bearing 1099-DA forms in early 2027; H.R. 10357 (named by Decrypt via Yahoo Finance, 2026-09-15) and S. 2207 (named by NTU Foundation, 2025-08-13), texts not fetched; 2027 thresholds.
5. UK: Finance Bill 2026-27's passage (the loans and liquidity pools measure, in effect from 2027-04-06 once enacted); SA108 2026/27; first CARF data by 2027-05-31.

Open items the owner's review run must close: the official text of Belgian circular 2026/C/74 (read on 2026-12-04 only as a secondary copy, §7.2); the outcome of the US House markup; the official UK Autumn Budget 2025 overview document; the Gazzetta Ufficiale article text for L. 207/2024 c. 28 and 29.

Queue from the rehearsal of the review skill (2026-11-11, #125), carried over in #136, for the
owner's review run of Ireland:

1. Ireland, the annual exemption line: its source, Tax and Duty Manual Part 19-07-01 §1.2, is not in
   the profile's `sources`. The owner adds it with the day it was read.
2. Ireland, the classification and holding-rule lines rest only on Tax and Duty Manual Part 02-01-03.
   The 33 % row's start date, 2012-12-06, rests on Finance Act 2013 s. 43. The rehearsal read
   neither again; the owner's review run reads both.

### 7.12 Facts the owner's review run reads first (PT, DE, NL, ES, FR)

1. Germany: the end of the one-year holding period for new purchases (BMF draft of 2026-09-30; cabinet decision, Bundestag and Bundesrat readings, the final cut-off date, whether grandfathering survives). If enacted, the profile gets a holding-rule override by acquisition date.
2. France: PLF 2027 rejected by the Assemblée nationale on 2026-11-04 (T.A. n° 362); the Senate's reading and any new budget text.
3. Netherlands: the 2027 allowance and forfait: the Tweede Kamer vote on the Belastingplan 2027 (2026-11-12, Rijksoverheid), then the Eerste Kamer; the werkelijk-rendement novelle in the Eerste Kamer (January 2027 at the earliest); whether crypto is taxed on realised or unrealised gains in the box 3 reform proposed for 2029-01-01, 2028-01-01 if feasible (letter of 2026-11-03).
4. Spain: post-election legislation (election 2026-11-29; the lapsed DAC8/LGT bill and Modelo 175; a 2027 budget); the FIFO dispute.
5. Portugal: the OE2027 final text (votes from 2026-10-27 to late November 2026); the "Lower rates in 6 IRS brackets" (Decreto-Lei n.º 212/2026 of 2026-11-04 under Lei n.º 64-B/2026, in force 2026-11-05, for 2026 income from 2026-01-01): the AT's withholding tables and guidance that apply it, and the 2027 assessment of 2026 income under the new scale; AT positions on holding periods across swaps (PIV 28969 and successors); the first DAC8 reports by 2027-05-31 and any guidance on Anexo G versus J for foreign platforms.

Also watched: Germany's 2027 tariff values and Soli thresholds; the Dutch 2027 bank-deposit and debt percentages; the EU's first DAC8 exchange by 2027-09-30.

Verification queue for the owner's review run (gaps left by the research budget): read the BMF Referentenentwurf PDF directly (the BMF site returned an error on 2026-10-16 and 2026-10-17) when its host is on the sources allow-list, outside the draft's `of`; the draft's `queue` row names the passage and the `packages/content/jurisdictions/de.json` sources entry, with the day it was read, for the owner to add (until then the profile cites the secondary sources that carry its content; the BMF-Schreiben of 2025-03-06 is in those sources since #325, read on 2026-11-04 for Rz. 62 and 63); read Lei n.º 73-A/2025 (OE2026); the draft's `queue` row names the passage and the `packages/content/jurisdictions/pt.json` sources entry that replaces the press report, with the day it was read, for the owner to add; confirm the Dutch verzuimboete amount for 2026; confirm the Portuguese RGIT fine ranges; confirm the Renta 2026 campaign dates when the AEAT publishes them; read Council Directive (EU) 2023/2226 (DAC8) on EUR-Lex; the draft's `queue` row names the passage and each profile's sources entry, with the day it was read, for the owner to add.

Queue from the owner's delegated reads of France's and the Netherlands' profiles (2026-11-05,
`docs/content-review-log.md`), carried over in dennisfsilva/proof-of-calm-archive#269; each item names
the source that reported it:

1. France, §7.10's Reporting row: "each year" (BOI-RPPM-PVBMC-30-30 § 70) and the fines of art. 1736 X
   CGI (§ 80) are in the row; the card holds only what the FAQ holds. The card takes them from BOFiP, or
   the row drops them.
2. France, the filing note's "opens in April": the profile cites no page for the month. The impots.gouv.fr
   calendrier fiscal (https://www.impots.gouv.fr/particulier/calendrier-fiscal) holds one year's opening
   (14 April 2026, §7.10 Identity). When the spring calendar is up, the draft's `queue` row names the
   page and the `packages/content/jurisdictions/fr.json` sources entry, for the owner to add.
3. Netherlands, the Belastingplan 2027 figures: they rest on Deloitte (2026-09-17, medium). The
   draft's `queue` row names a primary Kamerstuk on officielebekendmakingen.nl and the
   `packages/content/jurisdictions/nl.json` sources entry that replaces Deloitte, for the owner to add.
4. Netherlands, gifts and inheritance: the note gives no exemption figure. The Belastingdienst's 2026
   schenk- and erfbelasting pages hold them, for the owner to add or leave out.
5. Portugal, the citation forms (named in the review plan of 2026-11-11): the profile writes "Anexo G
   Q18B" and "Anexo G1 Q7" beside "Anexo G Quadro 18B" and "Anexo G1 Quadro 7", and "Lei 24-D/2022"
   beside "Lei n.º 24-D/2022". Each item takes the form its own source uses.
