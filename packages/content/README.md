# @proofofcalm/content

Content as data: jurisdiction profiles and cards, templates (starting points), the coin catalogue,
education modules (MDX, M2), past-cycle data, the banned-words list, and the schemas that validate all
of it. Specifications: `docs/JURISDICTIONS.md`, `docs/EDUCATION.md`, `docs/CONTENT-STYLE.md`,
`docs/CONTENT-OPS.md`.

## Files

| Path | What | Written from |
|---|---|---|
| `jurisdictions/pt.json`, `de.json` | country profiles (M1) | `docs/JURISDICTIONS.md` §7.6, §7.7 and the research file |
| `jurisdictions/es.json` | country profile (M2) | `docs/JURISDICTIONS.md` §7.9 and the research file |
| `jurisdictions/fr.json` | country profile (M2) | `docs/JURISDICTIONS.md` §7.10 and the research file |
| `jurisdictions/gb.json` | country profile (M2) | `docs/JURISDICTIONS.md` §7.4 and the research file |
| `jurisdictions/ie.json` | country profile (M2) | `docs/JURISDICTIONS.md` §7.3 and the research file |
| `jurisdictions/it.json` | country profile (M2) | `docs/JURISDICTIONS.md` §7.1 and the research file |
| `jurisdictions/nl.json` | country profile (M2) | `docs/JURISDICTIONS.md` §7.8 and the research file |
| `jurisdictions/us.json` | country profile (M2) | `docs/JURISDICTIONS.md` §7.5 and the research file |
| `jurisdictions/xx.json` | the generic profile for every other country | `docs/JURISDICTIONS.md` §2 |
| `rules/<code>.json` | generated: the core's `CountryRules` of each profile, what the shell boots on (ADR-0049); never edited | `pnpm --filter @proofofcalm/content rules` (`scripts/rules.ts`); a test fails while one is stale |
| `rules/<language>/<code>.json` | generated: the same rules over each profile's translation, or over its English text where it has none, as Portugal's in German, one folder per content language with profiles under `i18n/<language>/jurisdictions/` (`pt-PT` and `de` today), with no `locales.json` of its own (ADR-0057); never edited | `pnpm --filter @proofofcalm/content rules` (`scripts/rules.ts`); a test fails while one is stale |
| `rules/locales.json` | generated: every profile's locales by code, shipped statically in the app's entry chunk as the fallback when a rules file fails to load (ADR-0049, Deviations of 2026-11-15); never edited | `pnpm --filter @proofofcalm/content rules` (`scripts/rules.ts`); a test fails while it is stale |
| `templates/*.json` | the four starting points | `docs/DOMAIN.md` §5, ADR-0009 |
| `cycles/drawdowns.json` | the completed cycles' maximum drawdowns per coin, each recomputed from its source | `docs/EDUCATION.md` §2, §6 and §9 |
| `coins.json` | the coin catalogue: the picker's coins and the price route's allow-list | ADR-0036, `docs/DESIGN.md` §5 rule 7 |
| `style/banned.json` | the banned-words lint | `docs/CONTENT-STYLE.md` §2, `docs/LEGAL.md` §6 |
| `sources.allow.json` | the domains a primary source may come from | `docs/CONTENT-OPS.md` §5 |
| `learn/*.mdx` | the Learn modules: flat front matter and a closed body | `docs/EDUCATION.md`, `docs/CONTENT-STYLE.md` §5, ADR-0048 |
| `i18n/pt-PT/` | the European Portuguese translations, sparse: prose only, at the English paths, under the English file name in `jurisdictions/`, `templates/`, `facts/` or `learn/` (what is translated so far: `i18n/pt-PT/README.md`; validated) | ADR-0057, ADR-0048 |
| `i18n/de/` | the German translations, sparse, in the same shape as pt-PT's (what is translated so far: `i18n/de/README.md`; validated) | ADR-0057, ADR-0048 |
| `guides/*.md` | the guide to Portugal's rule, whole in each language | A guide, below; `docs/research/` for each passage |

A profile's translation loads once `PROFILE_OVERLAYS` lists it, a template's once `TEMPLATE_OVERLAYS` does, a Learn
module's once `LEARN_TRANSLATIONS` lists it, and the facts' never, since their loader is cut.

`pnpm validate:content` (`scripts/validate.ts` over `src/validate.ts`) checks every file against its
schema and the rules of `docs/JURISDICTIONS.md` §2: owner review, review dates, sources on the
allow-list, the 60-word card, and the banned words in everything the app shows (the card, the
taxable-event notes, the rates, the holding rule's conditions, its words where the profile holds them
(`holdingRuleWords`) and its override notes, the pending changes; source titles
are quoted as published), each literal percentage with the number locale's joiner (`percent-joiner`)
and its decimal separator (`decimal-separator`, D8, #292; `docs/CONTENT-STYLE.md` §4), each money figure on a comma-decimal page grouped as that page writes it (`number-group`, `docs/CONTENT-STYLE.md` §4), each currency code and form name joined to its figure by U+00A0 on every page, and in a profile a law's name to its number, a figure to its unit and a date's parts (`figure-join`), each dash or hyphen between two digits or inside a law number with a word joiner after it (`range-join`), each citation's brackets with a word joiner between them (`citation-join`; all three `src/join-validate.ts`, read in an en, pt, es, fr or it source title too, and in an nl one for the code and form joins only, `docs/CONTENT-STYLE.md` §4), U+2011 in a source title of any language (`range-join`), no `;` in a profile text the tax-year header copies, English or overlay (`header-semicolon`, #298), and each locale tag well formed (`locale-tag`), as `docs/JURISDICTIONS.md` §2 says. It refuses an ordinary
hyphen between a numeral and its unit in text a screen shows (`number-unit-hyphen`; which text:
`docs/CONTENT-STYLE.md` §4). Templates must split exactly 100 over their own coins, each coin as the
catalogue lists it, and keep each paragraph of the explanation (paragraphs as `paragraphsOf` reads them,
the split the template step renders) to five sentences (`docs/CONTENT-STYLE.md` §1 rule 4). A template writes each date as a
`{date:<field>}` placeholder in `oneLine` or `explanation` (`docs/CONTENT-STYLE.md` §4): the
validator refuses one that names no date of the template or is cut short (`template-date-unresolved`),
one in the name or the risk label (`template-date-field`) and a written month name
(`template-date-month`), in the English file and in each translation. Each template carries at least one drawdown,
its sources and any `lowSource` on the facts allow-list and `accessed` no later than `lastReviewed` once signed off (below);
the validator refuses a low before its high (`drawdown-low-before-high`), a coin the template does
not buy (`drawdown-unknown-coin`), drawdown rows that are not one per coin in the order of `coins`
(`drawdown-coins`) and a fall of 0 or of more than 100 percent
(`drawdown-fall-out-of-range`).

The falls tables split a publisher on ` and ` into the names of its two series,
so the validator holds each publisher to a closed grammar (`drawdown-publisher-joined`, `src/publisher-validate.ts`).
A word is letters of any script, digits, full stops, ampersands, hyphens and apostrophes (' or ’). A name is words
separated by single spaces, its first word starting with a letter or a digit. A name may end with one note in
parentheses after a space, the note's first word also starting with a letter or a digit. A publisher is one name or
two names joined by ` and `. The validator refuses more than two names. It refuses any other sign, such as a comma,
a slash, a bracket or a quote. It refuses an empty name, two spaces in a row and a space at a name's edge. It refuses
a name or a note that starts with neither a letter nor a digit. It refuses a second note, a note before the name's end and a
note with no space before it. It refuses a name that is the word "and", starts with it or ends with it.

In the English explanation, `src/template-figures.ts` reads each sentence that holds
a percentage or a drawdown date against the closed shapes of `docs/CONTENT-STYLE.md` §4 (F1, F2 and S1 to S4), whole.
It refuses a dated sentence that matches neither fall shape, a fall that names another row's coin, or a coin given
two shares (`figure-form`), a figure other than its row's fall or its coin's share (`figure-mismatch`), and a
percentage in a sentence of no shape (`figure-unclassed`). Each detail quotes the sentence and names the figure, its
coin, the row's fall or the coin's share, and the rule. A translation's figures are tied to English's by
`overlay-number-mismatch`. In every explanation, English or translated, `src/percent-token.ts` refuses a percentage
written other than `N %` with an ordinary space, the token the onboarding step formats (`percent-token`). The
cycles file takes the same drawdown checks against the catalogue's
tickers and adds 4 of its own: whole percents (`drawdown-fall-not-whole`), rows in catalogue order
then by high (`cycles-out-of-order`), each coin's high once (`cycles-duplicate`), and the one name
`cycles/drawdowns.json` (`file-name`). The owner's sign-off is `reviewedBy: owner` (`agent-draft` until
the owner sets it), and the reviewer still recomputes every fall from its source. The review reads an
`agent-draft` file's sources again, so `accessed` may pass `lastReviewed` until the owner signs the
file off. `accessed-after-review` and `src/facts.test.ts` refuse such a date only once `reviewedBy` is
`owner`. The catalogue lists unique tickers and CoinGecko ids in ticker order, an order that ranks no
coin. Each Learn module's body also goes through the build's own compiler and element list
(`scripts/closed-body.ts`, ADR-0048 Deviations): one `module-closed-body` problem, with the line, per
module the build would refuse. On the page that compiler gives, `src/module-figures.ts` reads the chart's section
of each module and translation against the cycles file and the catalogue (`docs/CONTENT-STYLE.md` §4, R5 and R6): a
sentence there that holds one of §4's triggers and matches neither closed shape (`src/module-shapes.ts`), or in a translation any sentence
neither shape nor `LISTED` holds, or a figure that is not its row's, is `figure-chart`, and a coin
the chart draws whose rows no sentence states is `figure-unstated`, and a B sentence whose count meets its
noun through anything but one U+00A0 is `figure-join` (R6). In every English, pt-PT and German module,
`src/module-counts.ts` reads the front matter's `title`, `idea` and `caveat` and each compiled block that holds text
(R7). A count before a noun on its language's closed list, joined to it by anything but one U+00A0, is
`figure-join`. A bare year from 1900 to 2099 is not a count. `scripts/validate.ts` takes the root it reads as
its first argument.
A translation under `i18n/`, every `.json` file at any depth (`scripts/overlay-paths.ts`), is checked
against its English file (`src/i18n/overlay-validate.ts`, ADR-0057): the `overlay-*` problems for its
shape, its numbers and its date placeholders (`overlay-date-mismatch`: each text names the
English text's `{date:<field>}` placeholders, each as often, in any order; a swap of two stays with
the copy review, as a swap of two numbers does), and in a template every percentage it writes, with
any of six signs and any white space, hyphen, dash (every `\p{Pd}`) or format character before the
sign (`overlay-percent-mismatch`, templates only, #295; ADR-0057, Corrections of 2026-11-16 and
2026-11-18), then the schema and the English field's checks on
each text it changes. Every detail that quotes a file's text or a gap prints it one way
(`src/percent-gap.ts`). It prints each space but U+0020, each format or control character, each
other default-ignorable code point, and U+2010 and U+2011 by its code point, followed by one space
that is not in the text (for example `fellU+2009 50 %`, `inU+034F puts`). A Learn module's quoted
text first folds each run of spaces, tabs, line feeds, carriage returns and form feeds into one
space, as the page does, and shows its own
joiners as written only where its check accepts them: before a percent sign, B's U+00A0 after its
count, and a U+00A0 inside a count R7 reads (`docs/CONTENT-STYLE.md` §4 R6 and R7; ADR-0057,
Corrections of 2026-11-18). A pair that a `figure-chart` detail builds from the values it read
(`"5 falls"`, `"more than 75 %"`) is written with plain spaces.

## A guide

A guide is one Markdown file per language, `portugal.en.md` and `portugal.pt-PT.md` in `guides/`. The
owner reads it on GitHub and merges it, so what GitHub draws is what the page says, but for one thing: a paragraph in a
section that links a page of this site not built yet shows on the page only once that one is. Both files are whole and stand
side by side, not under `i18n/`: that folder holds sparse translations of an English file, and each guide is read
against the law by itself. `src/loaders/guides.ts` names what is allowed, as below, and refuses every other line with
its number and what may stand there. `src/guide-fixture.ts` holds an invented guide with every construct, and a list of
GitHub's other constructs, each refused.

| Construct | Written as | Why |
|---|---|---|
| Front matter | `country`, `lastReviewed`, `nextReviewDue`, `reviewedBy`, no quotes | the review dates mean what they mean in a profile, and the same checks read them |
| Title | `# Title`, once, first | the page's heading |
| Opening | four paragraphs: the answer in short, the day of the check, the ways on from there, and that the page speaks in general | the page gives each its own place, so none may be missing, and one that links a page not built stops the build |
| Section | `## Title <!-- #id -->` | the index names every section; GitHub hides the comment, and the id stays when the title changes |
| Heading in a section | `### Title <!-- #id -->`, or `<!-- #id, index -->` where the index names it | the index stays short |
| Paragraph | one line, an empty line before the next block | a change shows as one line in a pull request |
| Open question | a paragraph that opens with `**Open**`, in Portuguese `**Em aberto**` | the page marks what the law leaves open; its first mark leads to the heading with the id `g-open`, so a text with an open question has that heading, and without it the build stops |
| Quotation | `> «…»`, one line, `[…]` for words left out | the law speaks Portuguese in both files, so each is checked as Portuguese |
| Table | a head, `\| --- \| --- \| --- \|`, and rows, always three columns; a cell may be empty | both tables have that shape, and a missing cell is then a slip |
| Link | `[text](https://…)` with the address as a browser writes it, `[text](/en/…)`, in the Portuguese file `[text](/pt/…)`, for a page of this site, `[text](#id)` for a heading | an outside address is on the allow-list and stands under Sources too |
| The day of the check | `{date:lastReviewed}` in a text | one date in one place; the page writes it |
| Basis | on the lines under each block but those of Sources, one or more items with "; " between them, each a list of passages, with "words: " before it and " (words)" behind it where they help, or words that hold "our own": `<!-- the cost: T1.q1, G1.q9 (article 3); our own count -->`. T1.q1 is the number of a passage in `docs/research/`, and "our own" says that we wrote it without a source. Outside ( ), use plain words with only commas, colons, hyphens and apostrophes. Figures, acronyms and other signs go in ( ). The check skips what is in ( ), so never put a passage there | what a block rests on, for whoever changes it; `src/guide-passages.test.ts` looks each number up |
| A note for the next review | `<!-- look again: … -->` under a block | a reminder for whoever checks the page next; a passage named here does not count as a source |
| End | `---`, then one paragraph | the last word stands apart from Sources, the last section |

A text holds letters, digits, spaces and the signs `, . : ; ? ! … - – ( ) / € % ’ “ ” « »`. Nothing else is read: no
list, no emphasis, no image, no HTML, no address in the open. A comment stands alone on its line, with no `--` in it.
Spaces that must not break are typed as U+00A0, as in every other text here, and `pnpm validate:content` names each one
that is missing. It also compares the two languages (`src/guide-languages.ts`): the same headings by id, as many blocks
under each, and block by block the same kind, basis, addresses and quotation. In a table the same cells are empty, and
each cell holds the same addresses. Where one language links to a page of this site the other does too; which page is
not compared.

## The catalogue

`coins.json` follows one rule (ADR-0052, #578):

- **Sources (S1).** Only coins Kraken or Bitstamp lists count; no Coinbase data is read until it
  consents in writing (ADR-0036).
- **Size (S2).** The catalogue holds the 100 largest eligible coins by CoinGecko's market-value
  ranking that Kraken or Bitstamp lists against EUR or USD. A coin stays while it ranks within the
  125th, and is retired beyond it, or at once when both exchanges delist it or it becomes excluded;
  a retired coin back within the 100th is restored.
- **Exclusions (S6).** A coin in any of CoinGecko's 15 categories in `CATEGORIES`
  (`tools/catalogue/sources.ts`: stablecoins, wrapped, bridged, liquid-staking and tokenized assets) is
  not eligible; `real-world-assets-rwa` is never one of them. `tools/catalogue/overrides.json` keeps or
  excludes a CoinGecko id by hand, each with its reason (SPX6900, filed under bridged tokens, is kept).
  It also confirms Bitstamp pairs that only a description matched (the confirmation step, below).
- **The retired mark (S7).** A retired coin keeps its entry with `retired`, the review's date: it is
  still priced and charted for the plans that hold it (`COINS`), and never offered to a new plan
  (`OFFERED`). The validator refuses a `retired` date after today (`coin-retired-later`) and a template
  that names a retired coin (`coin-retired`).
- **Names and decimals (S5).** A name is the asset's own, never with CoinGecko's note in parentheses
  or an invisible character (the schema). An entering coin's `decimals` follow `docs/DESIGN.md` §5
  rule 7, from the last price of its pair on Kraken's public ticker (Bitstamp's for a coin Kraken does
  not list), read once and never printed or stored; a coin already in the catalogue keeps its decimals.

The review, once a quarter: `node tools/catalogue/review.ts` reads the sources (`COINGECKO_API_KEY`,
when set, goes in a header only; without it the calls are 15 s apart) and prints each URL with its UTC
time, each coin that enters, is restored or retires with its position, the names CoinGecko now gives
differently, and what needs a human, ending on a summary line. It writes nothing; `--write` applies the
proposal to `coins.json` and `tools/data/pairs.json` and sets `coins-review.json` to the review's date,
which the picker's rule then names (`null` until the first review writes; `CATALOGUE_REVIEWED`), then
`pnpm lint:fix` wraps the long lines.
`--today`, `--size` and `--keep` change the date and the two positions. It exits 2 when a source
cannot be read. An entering coin's line shows CoinGecko's name beside Bitstamp's description: check
that both name the same asset before the content PR.
When you settle a coin by hand, check its ticker against `KRAKEN_HELD_CODES` (packages/core's Kraken
code map, ADR-0056). A plan holding a coin under LIGHTER, LUNA or APENFT takes Kraken's rows under that
code only when its CoinGecko ID is the code map's coin's or the code in lower case; the review still
leaves such a ticker to a person.

The confirmation step: CoinGecko maps none of Bitstamp's markets to some coins that Bitstamp trades
under the same ticker. For a coin of the catalogue or an entering one without such a market, the
review takes Bitstamp's active EUR and USD pairs whose base is the coin's ticker. Their description,
Bitstamp's own name for the base, must equal the coin's name without CoinGecko's note. The review
prints these pairs as needing a human and records no pair.

A person who checks that both name the same asset adds an entry to the `bitstamp` list of
`tools/catalogue/overrides.json`: `id` (the ticker), `symbols` (Bitstamp's pair symbols, such as
`apteur`), and `reason`. From then on the review records each confirmed pair while Bitstamp keeps it
active. Between reviews a confirmed pair is written into `tools/data/pairs.json` by hand only on
the terms of ADR-0052's Reading of 2026-12-01. The review prints a confirmation as needing a human,
and never applies it, in three cases:

- the coin is neither in the catalogue nor entering;
- its ticker is in `KRAKEN_HELD_CODES`;
- Bitstamp does not list the pair for that ticker against EUR or USD.

The first review ran on 2026-11-30 (#578), without a key, at size 100 and margin 125. It read, in
UTC:

- `https://api.kraken.com/0/public/AssetPairs` at 15:31:40
- `https://api.kraken.com/0/public/Ticker` at 15:31:41
- `https://www.bitstamp.net/api/v2/trading-pairs-info/` at 15:31:41
- `https://www.bitstamp.net/api/v2/ticker/` at 15:31:43
- `https://api.coingecko.com/api/v3/coins/markets` from 15:31:43 to 15:36:09 (three ranking pages,
  then the 15 categories)
- `https://api.coingecko.com/api/v3/exchanges/kraken/tickers` from 15:36:24 to 15:40:14
- `https://api.coingecko.com/api/v3/exchanges/bitstamp/tickers` from 15:40:29 to 15:41:00

75 coins entered (71 by the script, 4 settled by hand), none was retired or restored, and all 101
are offered. The pairs per exchange are in `tools/data/README.md` (The pairs).

Five lines needed a person; CoinGecko's `coin_id` for each exchange market settled each one (its
exchange tickers filtered by `coin_ids`, read from 15:41 to 15:43 UTC):

- **TON** keeps its key and the name Toncoin and gains Bitstamp's `grameur` and `gramusd`:
  Bitstamp's GRAM maps to `the-open-network`.
- **LIT** is Lighter: Kraken's `LIGHTERUSD` maps to `lighter`, and Bitstamp describes `liteur` and
  `litusd` as Lighter. Kraken's own LIT/EUR and LIT/USD are another coin.
- **LUNC** (Terra Luna Classic) and **NFT** (AINFT) take Kraken's `LUNAEUR` and `LUNAUSD`, and
  `APENFTEUR` and `APENFTUSD`, which map to `terra-luna` and `apenft`.
- **STABLE** enters as Stable: CoinGecko's name starts with two zero-width spaces (U+200B), and
  `/coins/stable-2` shows a layer-1 chain's token, priced far from 1 US dollar, in none of the 15
  categories.

Their decimals follow the other coins' rule: from Kraken's ticker, read once and never printed.

## Loaders (the public index)

| Export | Gives | For |
|---|---|---|
| `loadProfile(code, language)`, `loadProfiles(language)` | `CountryProfile` (the content type: card, sources, status) in `language` (default `'en'`): the English profile with its translation from `PROFILE_OVERLAYS` applied; the English profile for a language without a translation or when the translation's chunk fails to load (why: ADR-0057, Corrections of 2026-11-16) | the card, the onboarding, Settings |
| `loadRules(code, language)` | the core's `CountryRules` from the generated `rules/<code>.json`, or `rules/<language>/<code>.json` for a language in `RULES_LANGUAGES` (default `'en'`), one chunk each; the English file for a language without one or when its chunk fails to load (ADR-0057, Corrections of 2026-11-16); `null` for a code without a profile | the shell's boot (`packages/app/src/lib/services/browser.ts`), the generic country's rules standing in |
| `spokenLocale(language, profile)`, `numberLocaleFor(language, profile)` | the profile's locale in `language`'s language (de-BE for German), if it has one; the locale its numbers take in `language`, that locale else `numberFormatLocale` (ADR-0023) | the app's formats (`packages/app/src/lib/i18n/locale.ts`), the percentage check over a translation (`src/percent-validate.ts`) |
| `CONTENT_LANGUAGES`, `ContentLanguage`, `OverlayLanguage` | the languages content is written in, its type, and the same without English (the languages an overlay holds) | the loaders' `language` argument, the overlay validation, the app's language list |
| `PROFILE_OVERLAYS`, `RULES_LANGUAGES` | one import per translated profile file by overlay language and code: each language's record holds the profiles that have a file under `i18n/<language>/jurisdictions/` (`src/loaders/countries.test.ts` holds the two equal); the languages with generated rules folders | `loadProfile`'s translation; the tests that hold both to the files under `i18n/` |
| `countryLocales(code)`, `CountryLocales` | a country's `locales`, `numberFormatLocale` and `dateFormatLocale` from the generated `rules/locales.json`, synchronously; the generic country's for a code without a profile | the number and date locale when a country's rules did not load (`useNumberInput` and `useFormatters` in `packages/app/src/lib/services/hooks.ts`, `packages/app/src/lib/i18n/locale.ts`, the entry and move forms) |
| `loadedProfile(code, language)` | the `CountryProfile` in `language` (default `'en'`) a load has already read, synchronously, else `null`; the English one for a code without a translation in that language; it answers after any load, not at boot (ADR-0049) | `useProfile` (`packages/app/src/lib/services/use-profile.ts`), which the holding conditions (`packages/app/src/features/learn/components/holding-conditions.tsx`) and Settings' holding-rule card (`packages/app/src/features/settings/components/use-holding-country.ts`) read; the country card does not call it |
| `ruleSource(profile, rule)` | the URL of the source `ruleSources[rule]` names (`rates`, `holdingRule`, `lotRule`, `losses`, `reporting`), or `null` | the country card's Sources link after each rule |
| `holdingRuleSource(profile)` | `ruleSource(profile, 'holdingRule')` | the date line's Sources link |
| `countryRules(profile)` | the core's `CountryRules` | `holdingContext`, `ruleChangeNotice`, `changeCountry` |
| `suggestionProfiles(profiles)` | what `suggestCountry` reads, without `XX` | the onboarding's suggestion |
| `countryChoices(profiles, suggestion)` | the picker's order | the onboarding, Settings |
| `TEMPLATES`, `templateById(id)` | `OfferedTemplate`: the core's `Template` with its `drawdowns` and its `dates`, each date field by its `{date:<field>}` path | `planFromTemplate`, `followsTemplate`, the card's dated band, the template step's texts |
| `loadTemplateTexts(language)`, `TemplateTexts` | every template's `name`, `oneLine`, `riskLabel` and `explanation` in `language` (default `'en'`) by template id, in `TEMPLATES`' order: the English texts with the template's translation from `TEMPLATE_OVERLAYS` applied, kept once loaded; the English texts, not kept, for a template without a translation or when its import fails or resolves to undefined (ADR-0057, Corrections of 2026-11-16) | the template step and the onboarding summary in the UI language |
| `TEMPLATE_OVERLAYS` | one lazy import per translated template file by overlay language and template id (the four templates in pt-PT and in de today) | `loadTemplateTexts`; the test that holds it to the files under `i18n/<language>/templates/` |
| `contentLanguageOf(value)` | the language of the text in a profile, a rules file or a template's texts as its loader returned it (`'en'` for English and every fallback, an overlay's language where it applied), `undefined` for an object no loader returned, a copy or a parse (`src/loaders/language.ts`; ADR-0057, Corrections of 2026-11-16) | `textLang` (`packages/app/src/lib/i18n/text-lang.ts`), which marks English text on a screen in another language `lang="en"` |
| `fillTemplateDates(text, dates, formatDate)`, `templateDatePaths(template)` | the text with each `{date:<field>}` placeholder written by `formatDate`; every date field of a content template by its path | the template step (`packages/app/src/features/onboarding/components/template-step.tsx`), which writes each date with `format.date`; the loader, which builds `dates` |
| `COINS`, `OFFERED`, `RETIRED` | every catalogue coin as the core's `Coin`, the `retired` mark stripped; the coins without the mark; each retired coin's review date by ticker | `/api/prices` and the price history (`COINS`), the coin picker (`OFFERED`), a retired coin's date (`RETIRED`) |

Three exports sit apart, on the subpaths `@proofofcalm/content/modules`, `@proofofcalm/content/guides` and `@proofofcalm/content/cycles`, because they need zod at run time:

| Export | Gives | For |
|---|---|---|
| `parseModule(path, source)` | `LearnModule`: the front matter, the body, `words` and `readingMinutes`, or its problems | the hosts' Learn plugin, `pnpm validate:content`, the content test |
| `parseGuide(path, source)` (`./guides`) | `Guide`: the review dates, the opening, the sections with their blocks and what each rests on, and the end, or its problems with their lines | `pnpm validate:content`; the guide's page (`apps/web/src/site/guides.ts`) |
| `loadCycleDrawdowns(source?)` (`./cycles`) | the cycles file's rows in its order, each with its publisher, parsed with the `zod/mini` cycles schema, or one line per issue | the red-day model's earlier falls (`packages/app/src/lib/services/red-day-model.ts`), loaded on demand |

Three decisions shape them:

- **No zod in the browser.** The files are validated in CI and by this package's tests, with the
  content schemas and, after mapping, with the core's own schemas. The loaders import the schemas as
  types only and assert the core's brands (dates, tickers, decimals) in one place,
  `src/loaders/brands.ts`; an app that imports a loader from the index ships the data and nothing
  else (checked in the web build on 2026-10-17: the price route's chunk holds `coins.json` and two
  small modules). So Today's entry carries no zod from content; the red-day model's lazy chunk alone
  parses the cycles file with `zod/mini`, through the `./cycles` subpath (checked in the web build's
  chunks on 2026-11-09: content's schemas sit only in that chunk, and Today's static chunks hold
  content's loaders alone, their zod coming from the app's own boundaries).
- **One chunk per profile.** A profile is 1.3 to 4.0 kB brotli (quality 3) of card text and
  sources, so `loadProfile` imports its file dynamically, and the shell does not load it at all: it
  boots on the country's rules file, a small generated file (the measurement: ADR-0049), so Today pays for the
  plan's country's rules only; the profile loads where a card, a source link or the picker shows it; the
  onboarding loads all of them. If the onboarding's cost matters once eleven profiles exist (M2), a
  small index of names, locales and timezones, guarded by a test against the files, can replace
  `loadProfiles` there.
- **`XX` is never suggested.** It lists the locale `und` (undetermined), which `Intl` resolves to the
  browser's own locale, so it formats as the browser does; and the timezone `UTC`, which the suggestion
  treats as no timezone. `suggestionProfiles` leaves it out as well. With no suggestion, the picker
  shows it first ("pt-BR in São Paulo: XX first", `docs/JURISDICTIONS.md` §3); otherwise last.

Adding a profile in M2: its JSON file, a line in `COUNTRY_CODES` and `FILES` in
`src/loaders/countries.ts` (a test fails while a file has no loader), a line in `RULES` and, for each
overlay language (`pt-PT` and `de` today), in `TRANSLATED` in `src/loaders/rules.ts`, and its rules files from `pnpm --filter @proofofcalm/content rules` (a test
fails while the file is missing or stale), its domains in `sources.allow.json`, and its row, written by hand, in
`src/profiles/holding-rules.test.ts` (a test fails without it). The app's
`packages/app/src/features/learn/components/country-section.test.tsx` keeps its three-profile harness:
`countryChoices`' test proves every profile's position in the picker.
