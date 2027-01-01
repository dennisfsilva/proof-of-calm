# Proof of Calm domain model

> 2026-12-27: this is the app as built, and its arithmetic stands. Two parts are not built: the reminder
> email of §3.12, which is not coming, and the sync that the rows of §3.15 are made for, which nobody has
> decided. ADR-0067 changes six things, each in the pull request of the session that needs it: what
> "Invested" and the average price count (built, in §3.17 and §3.18, beside the planner's in §3.6);
> every price, which is then a daily close and never a live one (§3.4, §3.11, §6); the chart's ranges
> (built, in §3.20, beside the planner's in §2.3 and §3.11); where the country, the currency and the
> coins live once a record may have no plan (§2.1); how an entry says that its amount holds the fee
> (§2.2); and the backup's new version (§3.13). The screens and words named below are the old app's;
> the new ones are in `docs/UX.md` and `docs/BRAND.md` §3.

This is the behavioural specification of `packages/core`. It was extracted from the working prototype
(`P:\dev\repos\dca-plan\DCA-Plan.html`, 1,908 lines, the file dated 2026-10-16) and extended with the
features decided for v1. Where this document and the prototype disagree, this document wins; the
differences are listed in §12. Where this document is silent, port the prototype's behaviour and add a
test that pins it.

The core is pure TypeScript: no framework, no I/O, no clock, no `Math.random`, no floats for money or
units. Every function takes its inputs (including `today`) and returns a value. See
`docs/ENGINEERING.md` for the rules and `docs/ARCHITECTURE.md` for where the shell ends and the core
begins.

---

## 1. Primitives

| Type | Representation | Notes |
|---|---|---|
| `CalendarDate` | `YYYY-MM-DD` string, user's local calendar | Never a `Date` object inside the core. Comparison is string comparison. |
| `MonthKey` | `YYYY-MM` string | Identifies a monthly slot. |
| `Instant` | ISO 8601 with offset, e.g. `2026-10-16T08:00:00+01:00` | Only at the shell boundary (storage timestamps, sync). The core never derives a calendar date from an instant; the shell does, with the user's IANA timezone, and passes `today: CalendarDate` in. |
| `Decimal` | the chosen exact decimal type (ADR-0017) | All money, units, percentages. Serialised as plain decimal strings (`"1234.56"`, `"0.01234567"`). Never `number` in storage or in the core's public API except for integers (counts, days, percent shares that are whole numbers are still `Decimal`). |
| `Money` | `Decimal` in the plan's pay currency | Stored unrounded as typed; displayed rounded to the currency's minor unit at the edge. A coin's price is not money: it shows at `PRICE_FIGURES` significant figures (`docs/DESIGN.md` §5 rule 11). |
| `Units` | `Decimal`, at most 10 decimal places | Rounded to the coin's `decimals` only for display and for the one-tap estimate. |
| `Percent` | `Decimal` in 0..100 | Split shares. |
| `CurrencyCode` | ISO 4217 | v1 set: `EUR`, `USD`, `GBP`, `CHF`. The country profile may add others later (e.g. `SEK`, `PLN`). |
| `CountryCode` | ISO 3166-1 alpha-2, plus `XX` | `XX` is the generic "no exemption" profile. |
| `CoinId` | `^[A-Z0-9.$-]{1,12}$` | The ticker as the stable key, as in the prototype. Display name and CoinGecko id live beside it. |
| `EntityId` | UUID string (lowercase) | Generated in the shell (`crypto.randomUUID()`), passed in. Entries migrated from the prototype keep ids matching `^p[a-z0-9]+$` (§7), so importing the same file twice adds nothing. |

Rounding modes are explicit in every division (ADR-0017). Default: half-even for display rounding,
toward zero for the units an amount buys at a price (`unitsFor`, the one-tap estimate). Where a sum of
rounded parts must equal a rounded whole (splitting a monthly amount across coins; splitting a fee
across entries), use the largest-remainder method and test that the parts sum exactly. Where a part must
not move when later parts are added (a lot's cost and fee over its takes in the tax-year file, §3.13), use the
cumulative split `cumulativeShares` instead, whose parts sum exactly too. A purchase's cost over its sales
has a split of its own, `packages/core/src/money/cost-left.ts` (§3.17), because between two sales a fee can
take units and another purchase's cost can arrive. A value over age bands or years of purchase is split by
running totals, the oldest first (`valuesOf` in `packages/core/src/portfolio/worth-bands.ts`, §3.20).

---

## 2. Stored entities (plans v4, entries v4)

All entities are validated by zod schemas in `packages/core/src/schema/`; types are inferred from the
schemas. Storage (IndexedDB), export files and sync payloads all use these shapes. A stored row of a
later schema or encryption version than the build reads is left as it is and counted, and the app
shows the newer-version screen in place of a newer plan (ADR-0019 readings).

### 2.1 Plan

```ts
type Plan = {
  id: EntityId;
  schemaVersion: 4;
  country: CountryCode;                 // drives defaults; confirmed by the user, never taken from IP
  countryRuleVersion: number;           // the country profile version the user last saw; a newer one shows the dated notice (§3.12)
  payCurrency: CurrencyCode;            // every logged amount is in this currency; never converted
  displayCurrency: CurrencyCode;        // coin prices shown in this currency; defaults to payCurrency (ADR-0012)
  coins: Coin[];                        // ordered; a coin with 0 % share stays for extras and sales
  split: Record<CoinId, Percent>;       // shares over `coins`; the shares > 0 must sum to exactly 100
  monthlyAmount: Money;                 // 0 allowed only if startingAmount > 0
  startingAmount: Money;                // one-off deposit at the first buy, same split; 0 = none
  firstBuy: CalendarDate;
  buyDay: 1..28;                        // day of month for every slot after the first
  lastBuy: CalendarDate;                // >= firstBuy; <= firstBuy + 20 years
  holdingRule: HoldingRule;             // from the country profile at setup; editable (see §6 "Edit the plan")
  sellWindow: SellWindow | null;        // null = "accumulate, no sell window"
  references: { peakFrom?: CalendarDate; peakTo?: CalendarDate; halving?: CalendarDate };
  expectations: { bear?: Decimal; base?: Decimal; bull?: Decimal };   // a person's own multiples of total invested, kept from their file; {} on a plan started from a template (§5); no screen shows them
  pauses: Pause[];                      // see §3.2 and §6
  skips: Skip[];                        // see §3.2 and §6
  endedBuyingOn: CalendarDate | null;   // set by "End buying today"; lastBuy is moved to that date
                                        // an edit that changes lastBuy clears it (see §6 "Edit the plan")
  sellChecks: { part1: boolean; part2: boolean; part3: boolean };
  why: string;                          // the user's one sentence, shown on the Red day page; may be ""
  templateId: string | null;            // which starting point it came from, for analytics-free honesty in copy
  riskAcknowledgedAt: Instant | null;   // when the plan-creation disclosure was acknowledged (docs/LEGAL.md §4, ADR-0047)
  riskWordingVersion: number;           // integer >= 0: the version of the disclosure text acknowledged; carried by the export
                                        // null with 0: nothing recorded (a v2 row, a v2 backup or the prototype); onboarding and the re-ask below write both, together
  riskLanguage: LanguageTag | null;     // the language of the disclosure text acknowledged (`en`, `pt-PT`); null exactly when nothing is recorded
  createdAt: Instant;
  updatedAt: Instant;
};

type Coin = { id: CoinId; name: string; geckoId: string; decimals: 0..10; color?: string /* hex, optional override */ };

type HoldingRule =
  | { kind: 'none' }                                                    // no holding rule where the user lives
  | { kind: 'days'; days: number; effect: HoldingEffect }               // eligible when daysBetween(entry.date, at) >= days        (Portugal: 365, exempt)
  | { kind: 'years'; years: number; effect: HoldingEffect };            // eligible when at > addYearsClamped(entry.date, years)    (Germany: 1 year, exempt; US: 1 year, lower-rate)
type HoldingEffect = 'exempt' | 'lower-rate';   // what passing the period does: a tax exemption, or a lower (long-term) rate. The maths is identical; the label is not.

type SellWindow = { opens: CalendarDate; closes: CalendarDate; exitBy: CalendarDate; acceptedEarlyOpen?: true };
type Pause = { id: EntityId; from: CalendarDate; until: CalendarDate | null; note: string };
type Skip  = { id: EntityId; slot: MonthKey; note: string; createdAt: Instant };
```

Invariants (validated; each has a test):

- `split`: every key is in `coins`; every value is `>= 0`; the sum of all values is exactly `100`
  (decimal, not within 0.01 as the prototype did).
- Split shares have at most four decimals (ADR-0017).
- `monthlyAmount > 0 || startingAmount > 0`; neither is negative, and neither has more decimals than
  the pay currency's minor unit (two for the v1 set).
- `firstBuy <= lastBuy <= addYearsClamped(firstBuy, 20)`, and the plan has at most `MAX_SLOTS` (240)
  slots: a plan of exactly twenty years would have 241.
- If `sellWindow`: `opens <= closes <= exitBy`, and `opens >= eligibleFrom(lastBuy, holdingRule)` when the
  rule is not `none` (the prototype error "the sell window should open at least N days after the last
  buy" becomes: "the window opens before the last purchase passes the holding rule", shown as a
  warning the user can accept, not a hard error; the acceptance is recorded as `sellWindow.acceptedEarlyOpen = true`,
  and holds only for the dates it was given for: a later change of the last buy, the holding rule or the window
  drops it unless the person accepts again, and a window that no longer opens early is saved without it).
- If both `references.peakFrom` and `peakTo`: `peakFrom <= peakTo`.
- `pauses` do not overlap; `until` is `null` (open-ended) or `>= from`.
- `skips` have unique slots.
- `coins` have unique ids; every key of `split` is one of them.
- `riskLanguage` is null exactly when nothing is recorded (null and 0), and otherwise a language tag
  (two or three lowercase letters, optionally a hyphen and two capitals: `LanguageTagSchema`).

One currency per plan (ADR-0053): no invariant ties `payCurrency` to the country's currency. A change of
country converts nothing, and relabels the logged amounts only on the person's answer to the currency
question, asked when the new country's currency differs from the pay currency and a live entry holds an
amount or a fee (§6 "Change country"); the answer moves the plan's own amounts with them. With no question
needed, the pay and display currencies follow the country, so the plan's own amounts (`monthlyAmount`,
`startingAmount`) take the new currency as typed, as the confirmation's summary rows show before the person
confirms, with a row for each of them that is not zero ("€300 becomes £300. Check it in Plan.").
Currency & data's "Change to GBP" (§6 "Change pay currency") relabels the plan to its country's currency
alone, and the display currency follows the pay currency when the two were equal, so the button stores the
same plan as the question's "Change to" answer; a display currency set apart from the pay currency (the
prototype import's quote currency) stays, since no screen can set it again. Where §6 differs from this
paragraph, this one wins. The prototype import already stores such
plans, so neither the schema nor a row version changes for them.

A plan row set aside as unreadable (ADR-0019 Readings 2026-11-26) leaves its live entries with no plan, and
the snapshot names the currency each set-aside plan row's payload holds, or null when it does not read. Before
onboarding writes a plan beside such entries it asks which currency they were paid in, when no plan and no
newer build's plan row is stored and `keptCurrencyQuestion(entries, kept, next)` is not null
(`packages/core/src/actions/plan.ts`): a live entry holds an amount or a fee, and `kept`, the currency of the
set-aside plan rows with the latest time if they agree (`keptCurrency`), is not the new plan's `next`; an
unknown `kept` counts as different. The answer sets both currencies of the plan written, and converts nothing.
The write's turn checks again on the rows as stored: a plan or a newer plan row stored meanwhile is kept
(`stored`), and a kept currency the screen did not show writes nothing (`changed`).

A plan is written at the lowest schema version that holds it (`writtenPlan` in
`packages/core/src/schema/upgrade.ts`), in a storage row and in a backup alike. With nothing recorded
(null, 0 and null) it is the v2 plan exactly (`schemaVersion: 2`, without the three fields), which the
build before the acknowledgement reads. With an acknowledgement in English it is the v3 plan exactly
(`schemaVersion: 3`, without `riskLanguage`), which the previous build's strict v3 schema reads. With
one in a language other than English it is v4. So a rollback of one release reads every plan this
build writes (`docs/RELEASE.md`, Versioning) on one condition: the release rolled back to holds the v4
reader. pt-PT's approval, the first under which an acknowledgement writes a v4 plan, ships only
after a production deployment holds that reader (#275; `docs/ADR/0019-persistence.md`, its 2026-11-16 entries).

Reading takes all three versions through `upgradePlan`. A v2 plan is read with null, 0 and null. A v3
plan with an acknowledgement is read with `en`, since every acknowledgement before v4 was of the
English text. A v3 plan with nothing recorded is read with null.

The recorded language is the language of the disclosure text shown. It is the UI language when that
language is in `RISK_WORDING_LANGUAGES` (`packages/app/src/lib/brand/index.ts`), and `en` otherwise,
because every other UI language shows the English text. The list holds the languages whose own text
counsel approved as the English text's equal (`docs/LEGAL.md` §4). A wording version names the
English text and each approved translation. The list holds `en` and `pt-PT` (counsel's approval of #268, 2026-11-16, of the text at
`onboarding.disclosure.text` in `packages/app/src/features/onboarding/messages/pt-PT.json`), so a pt-PT acknowledgement writes v4.

The acknowledgement is asked again only when a recorded wording version (1 or more) is below the
disclosure text's current version (`acknowledgementDue`). That one comparison reads the plan as it
stands, so a new session, a device or an import triggers nothing new of its own, and a plan brought in
by "Replace everything" or the import with no plan (§3.13), with an older recorded version, is asked
once, on Today. A plan with nothing recorded (null and 0: a v2 row, a v2 backup or the prototype,
including the plan either of those imports takes whole from such a file, §3.13) is never asked again
because of that. The ask takes Today's place until it is answered, as a screen and never a modal, and
every other screen stays open; its button records the time, the current version and the language of
the text shown together (`acknowledge`). The current version is `RISK_WORDING_VERSION` in
`packages/app/src/lib/brand/index.ts`.

Each invariant is a coded issue (`planIssues`, `PLAN_ISSUE_CODES` in `packages/core/src/schema/plan.ts`):
the schema reports the codes as custom issues, and forms, storage reads and imports share them.

### 2.2 Entry

```ts
type Entry = {
  id: EntityId;
  kind: 'dca' | 'lump' | 'extra' | 'sell' | 'held' | 'move';
  date: CalendarDate;
  coin: CoinId;
  amount: Money | null;   // pay currency; > 0; for sells: what the units sold for, before the fee; for held: null (cost unknown) or >= 0 ('0': nothing paid); for move: null
  units: Units;           // > 0; for sells: units sold; for move: units sent
  fee: Money | null;      // pay currency; share of the transaction's fee attributed to this entry; null for held and move
  note: string;
  slot: MonthKey | null;  // required when kind === 'dca', null otherwise
  venue: string | null;   // optional free-text label ("Kraken", "Ledger"); used only to group lots where the country's lot scope is per venue (Portugal: per platform; Germany, US: per wallet). A label, never a checklist. For move: the venue the units were sent from (null: none named).
  to?: string;            // move only: the venue the units were sent to, VenueSchema, never equal to venue; absent (never undefined) on every other kind
  received?: Units;       // move only: the units that arrived at to, 0 < received <= units; units − received is the move's fee in the coin; absent on every other kind
  source: 'manual' | 'one-tap' | 'import-prototype' | 'import-json' | 'import-csv';
  createdAt: Instant;
  updatedAt: Instant;
  deletedAt: Instant | null;   // soft delete: undo window and sync tombstone
};
```

An entry is one coin. A "transaction" (what the Log shows as one row) is the group of entries with the
same `kind`, `date` and (for `dca`) `slot`; see §3.9. `amount` and `units` are stored exactly as the
user typed them; the implied price `amount / units` is derived, never stored.

An `amount` never includes `fee` (decided 2026-11-13, ADR-0056): a purchase's amount is what its units cost
before any fee, a sale's is what its units sold for before any fee, and `fee` is the transaction's fee on its
own, so a purchase paid out `amount + fee` and a sale brought in `amount − fee`. The one tap (§3.4) and the
form's fill (§6) store amounts so. The planner's figures leave fees out: Invested, the average cost, P/L
(§3.6) and the plan's totals. `heldOfCoin` counts them (§3.17): what was paid is the amount plus the fee, and
what a sale brought in is its amount less the fee. The tax-year files keep the fee in its own column
(§3.13). Entries stored before this rule stay as typed, since nothing stored tells how each was typed. A fee an
exchange took in the coin is valued at the trade's own price (§3.13, the exchange import). `held` is the
exception: it carries no fee (`fee-not-allowed`). A fee paid in money for its coins is in its cost when the
cost is recorded, so Invested and the average cost count it; a fee taken in the coin is off its units, as in
an exchange import's receipts at amount `'0'` (§3.13).

`source` says where an entry came from. A `one-tap` entry is an estimate (`isEstimate`): its units come
from the day's price (§3.4), and the Log labels them as estimated until the person edits them (ADR-0003),
so no other field marks it and no version rises. Only a save that changes the units in value clears it:
`saveTransaction` gives such a row `manual` (`savedSource`, §6). An edit of only the amount (the edit
form derives the price from it and keeps the units, §6 "Fill a form row"), the fee, venue, note, date
or slot, a save with no change, units retyped equal in value, a JSON import and sync keep `one-tap`; a
delete removes the entry and its mark. The cautious error: an estimate that equals the exchange's
figure stays labelled. Entries edited before 2026-11-07 (#375) kept `one-tap` whatever their units: a row
whose units were corrected then stays labelled, and its edit form's line still says the tap filled them, until a
save changes the units; only data from before launch holds such rows. An entry still labelled may carry an edited note, fee or venue. An exchange's import
replaces the entries still labelled as estimates, a month's estimates of a coin together (ADR-0039, ADR-0056;
§3.13, "Meeting the Log", step 5 names what each entry added takes). The one tap copies the last venue, so
its venue is a default; the write shipped on 2026-11-13 (§3.13, "The write").

`held` is coins the plan did not buy: held before it, or received as a gift. Its cost may be unknown
(`amount: null`) or nothing (`'0'`), and it carries no fee; only `held` may have either among the kinds
that carry a cost, and a purchase or sale keeps an amount above 0 (`entryIssues`: `amount-required` for
null on one, `amount-not-positive` for 0 or less on one, `fee-not-allowed` for a fee on `held`); a move
carries no amount at all (its paragraph below). Its rows are the
plan's coins: a coin outside the plan joins it at 0 % in Settings → Coins & split first (`unknown-coin`,
§6). The entries' payload is v3 since 2026-11-06 and v2 before: the same shape without `held`. An entry
is written at the lowest version that holds it (`writtenEntryVersion`: 3 for `held`, 2 for every other
kind), as plans are (§2.1), so the previous build, which reads entries at v2, reads every entry but a
`held` one and counts that one, its tombstone included, as newer (ADR-0019 Readings, "Row shape").
The Log's `Add coins you already have` writes `held` (`docs/CONTENT-STYLE.md` §3), with the units, a date,
an optional venue and note, a cost only when one is known (0 when nothing was paid) and no fee; v3 is read by
a release before one writes it (`docs/RELEASE.md`, Versioning).
The Dutch tax-year file lists `held` entries in their own columns, never as purchases, and its header names
those dated in the year (§3.13).

`move` is coins sent from one venue to another (ADR-0054): one entry per coin, `venue` the source, `units` the units
sent, `to` the destination and `received` the units that arrived; `units − received` is the network's fee, paid in the
coin. Its amount, fee and slot are null (`amount-not-allowed`, `fee-not-allowed`, `slot-not-allowed`), `to` and
`received` are required on a move (`move-required`) and absent on every other kind (`move-not-allowed`), `received` is
above 0 (`received-not-positive`) and at most `units` (`received-exceeds-units`) at no more than `MAX_UNIT_DECIMALS`
places (`units-precision`), and `to` differs from `venue` (`same-venue`). The two keys are optional, not nullable, so a
row of another kind has the v3 shape exactly: the previous build's strict schema reads it. The entries' payload is v4
since 2026-11-09: v3 with the `move` kind and its two keys. `writtenEntryVersion` gives 4 for a move, 3 for `held`, 2
for every other kind, so the previous build, which reads entries at v3, reads every entry but a move and counts that
one, its tombstone included, as newer. The release before the Log's move step read moves and recorded none, as
`docs/RELEASE.md` (Versioning) asks; the Log now records one ("Log coins you moved", `saveMove`), and a move row in
the Log offers Edit, which opens the move form on it, and Delete (§3.9).

### 2.3 Device-local preferences (not synced, not part of the plan)

`theme`, `chartRange` (`7d | 30d | 90d | 1y | all`), `lastBackupAt`, `changedAt`, `dismissedBanners`
(banner keys such as `red-day:<episode start>`, §3.11, and `set-aside:<n>`, the Log's Hide this line while
n entry rows are set aside as unreadable, ADR-0019 Readings 2026-11-26), `reviewedAt` (annual review, §3.12), `logShowAll`,
`motion` (`system | reduce`, the in-app reduced motion of `docs/DESIGN.md` §6; added on 2026-10-20 as an
additive field with the default `system`, no migration number: a record written before it reads as
`system`, and the build before it ignores the field on read and, since the fix of 2026-10-20, keeps it
on write; before that fix a rollback that changed a preference reset it, which no build before the
field could do because none wrote the prefs row).

---

## 3. Derived views

All functions are pure and take `today: CalendarDate` where time matters. Names are the contract for
`packages/core`; the build session may add helpers but keeps these.

### 3.1 Slots — `slots(plan): Slot[]`

Port of the prototype's `slots()`:

1. If `monthlyAmount <= 0` or `firstBuy`/`lastBuy` are missing, return `[]`.
2. For `i = 0, 1, 2, …`: let `monthStart = startOfMonth(addMonthsClamped(firstBuy, i))`. Stop when
   `monthStart > lastBuy`.
3. `due = i === 0 ? firstBuy : clampDay(monthStart, buyDay)` where `clampDay` picks
   `min(buyDay, daysInMonth)`. (`buyDay` is at most 28, so clamping only matters for data imported
   from elsewhere; keep it and test it with 29/30/31.)
4. Stop when `due > lastBuy`.
5. Push `{ key: monthKey(monthStart), due }`.

Hard cap: 240 slots (20 years), enforced by the plan invariant rather than a silent `break` as in the
prototype (which stopped at 72 without telling anyone).

Property tests: keys are strictly increasing and consecutive months; `due` is within its month;
the first due equals `firstBuy`; every due is `<= lastBuy`; changing `buyDay` never changes the number
of slots unless the clamp pushes a due past `lastBuy` in the final month.

### 3.2 Slot status — `slotStatuses(plan, entries, today): SlotStatus[]`

For each slot, in order:

| Status | Condition (first match wins) |
|---|---|
| `done` | at least one non-deleted entry with `kind === 'dca'` and `slot === key` |
| `skipped` | a `Skip` with this slot |
| `paused` | `due` falls inside a `Pause` (`from <= due && (until === null || due <= until)`) |
| `late` | `due < today` |
| `due` | `due === today` |
| `upcoming` | `due > today` |

`done` also carries `loggedAmount` (sum of the slot's entry amounts), `loggedOn` (earliest entry date)
and the entries. Nothing in the UI nags about `skipped` or `paused` slots; both appear in the Log and
the Plan progress as honest history ("Skipped · travelling").

A buy kept from before the plan counts for its month in the new plan (decided 2026-11-26, #552, settling
design check DC-G's A4, #545): a month is `done` when a live `dca` entry's `slot` equals it, whichever plan
the entry was logged under, so a buy kept from 5 October 2026 makes the new plan's Today say "October 2026 is
recorded", which is true, since that buy was made in October.

### 3.3 Focus slot and the actions for today — `focusSlot`, `actionsNow`, `primaryAction`, `leadAction`

Port of `focusSlot()`, `nowActions()`, `nextAction()`:

- `focusSlot`: the slot whose key equals `monthKey(today)`; otherwise the first slot that is not
  `done`/`skipped`/`paused` with `due >= today`; otherwise `null`.
- `actionsNow`:
  1. If `startingAmount > 0` and no `lump` entry exists: a `lump` action due on `firstBuy`,
     `late` if `firstBuy < today`.
  2. Every `late` slot (excluding the focus slot) as a `dca` action.
  3. The focus slot as a `dca` action (even when `done`, so the Today page can show the month as
     handled; its copy: `docs/CONTENT-STYLE.md` §3, "Today, the month handled").
  4. Sorted by `due`.
- `primaryAction`: the first action that still asks for a buy (status `late`, `due` or `upcoming`, so
  not `done`, `skipped` or `paused`); `null` if none. A skipped or paused current month stays the focus
  slot and is shown as handled, never as the thing to do. The Log's action uses it in every phase.
- `leadAction(actions, phase)` (in `packages/core/src/plan/phase.ts`, beside §3.5): `primaryAction` while
  the phase is `before` or `buy`, otherwise `null`, as the prototype's `heroMain()` leads (decision 1 of
  26 Oct 2026). The Today page shows exactly the lead action with its coin chips and its buttons, the one
  tap on a due or late action and the Record link otherwise; the rest go into the quiet pending list below
  it. From the hold phase on, the phase leads Today (§3.5) and a month still late waits in that list. The
  copy of both: `docs/CONTENT-STYLE.md` §3.

Each action carries its `kind`, `slot`, `due`, `status`, `plannedAmount` (the monthly or starting
amount) and `loggedAmount`; `plannedParts(plan, action.plannedAmount)` gives its coin chips (§3.4).

### 3.4 Planned parts and the one-tap fill — `plannedParts(plan, total)`, `oneTapEntries(...)`

`plannedParts(plan, total)` returns, for each coin with share > 0, an amount such that the amounts sum
exactly to `total`:

1. `raw[i] = total × share[i] / 100`.
2. Round each down to the currency's minor unit; distribute the remaining cents one by one to the
   parts with the largest fractional remainder (ties: plan order). Test: `sum(parts) === total` for
   random totals and splits.

`oneTapEntries({ plan, action, prices, today, fee, ids, now, venue })` builds the entries for "Bought as planned":

- one entry per planned part with `amount = part`, `units = roundTo(part / price[coin], coin.decimals)`
  using the day's price in the pay currency, `source: 'one-tap'`, `date: today`, `slot` from the
  action (`dca`) or `null` (`lump`);
- if a price is missing for a coin, that entry gets `units = null` in the *draft* and the shell must
  ask for the units before saving (the core never saves an entry without units); the one-tap divides
  by the stored live price, at `QUOTE_FIGURES` (§9), and the entry form by the `PRICE_FIGURES` price it
  shows (§6), so the two can give a coin under 0.1 different units for one amount;
- `fee`, if given, is split across the entries by largest remainder proportional to `amount`
  (the prototype's `round2(feeAll × amount / total)` drifted by a cent);
- `venue` goes on every entry as given. Today passes `defaultFee` of the live entries (below) as the
  fee and, as the venue, that of the latest live entry that named one, a purchase or a sale, coins
  added (`held`) and moves left out, "latest" as for `defaultFee` (`lastVenue` in `packages/core/src/plan/parts.ts`,
  which the Log form's venue reads too; whether a kind adds or removes units is its role, `entryRole`, §3.7);
- a part that rounds to zero (a total too small to give every coin a cent) is left out: a zero buy
  cannot be recorded;
- the result is a draft the user can edit before saving; typing exact units stays available.

A late action is tapped the same way, `date: today` at the day's price, never the buy day or its close;
Today's late card calls the tap `Bought today as planned` and offers `Bought on <buy day>`, which opens
the Log form dated the buy day (§6, Fill a form row).

`defaultFee(entries)`: the whole fee of the most recent transaction (§3.9) that recorded one, its
entries' shares summed, else `null`. It is a transaction's fee, not one entry's share, because the
one-tap fill and the log form split it across the new entries again. "Most recent" is the latest date,
then the latest `createdAt`, compared as moments (`compareInstants`), not as strings. A move's fee is
null, so `defaultFee` never takes one: its fee is units, not money.

### 3.5 Phase — `phase(plan, today): Phase`

Port of `phase()`, extended for plans without a sell window and for pauses:

```
before   today < firstBuy
buy      today <= lastBuy
hold     sellWindow && today < sellWindow.opens        (or: no sellWindow → 'hold' forever, label "Holding")
sell     sellWindow && today <= sellWindow.closes
exit     sellWindow && today <= sellWindow.exitBy
done     otherwise (only reachable with a sell window)
```

`phase` returns `{ kind, openEnded, pause }`: `openEnded` is true for the hold of a plan without a sell
window; `pause` is the pause containing `today` during the buy phase (the phase is still `buy`; the
Today page shows the pause's status line, `docs/CONTENT-STYLE.md` §3, and offers "Resume"), otherwise `null`.
Once buying ended (`endedBuyingOn` set) `pause` is `null`, also on the end day under the pause it ended
in: the end wins over a pause, as on the Plan screen, and an ended plan can be neither resumed nor paused
(`buying-over`; §6, "Resume" and "Pause").

### 3.6 Portfolio — `portfolio(plan, entries, prices?, context?)`

> 2026-12-29: these are the planner's figures, and they stay until it leaves (ADR-0072, Consequences). What
> the new screens call Invested, and what the units of a sale had cost, is §3.17. Their average price, value
> and difference are §3.18. The golden files stay as they are. Once the planner is gone, the golden tests
> (`packages/core/test/golden/golden.test.ts`, `apps/web/e2e/prototype-golden.spec.ts`) compare the
> prototype's figures with a sum over all purchases.

Port of `portfolio()`, per coin over non-deleted entries, for the plan's coins in order and then any
other coin that has entries:

- `boughtUnits = Σ unitsIn` and `soldUnits = Σ unitsOut` over the coin's entries: the units of its purchases
  (`dca`, `lump`, `extra`, `held`) and of its sales, by the kind's role (§3.7); a move's `unitsOut` is its fee in
  the coin, so `units`, the value and P/L drop by the fee while `invested`, the average and `fees` stay as they were.
  A move with `received = units` changes no figure.
- `units = max(0, boughtUnits − soldUnits)`.
- The value counts every unit held. Invested and the average count only the purchases with a recorded
  cost, and P/L only the units with one: a `held` entry with no cost (§2.2) adds its units to `units`
  and `value` and nothing else; when a sale takes its units, the sale's proceeds for them are uncosted
  (§3.7), which can change P/L, as it does under LIFO. A `held` entry at cost 0 is a purchase like any other.
- `invested = Σ amount` of buys with a recorded cost; `proceeds = Σ amount` of sells; `fees = Σ fee`.
- `unrecordedUnits`: the remaining units of the lots with no cost, after the sales are matched by the
  profile's lot scope and rule (`matchLots`, §3.7, the `HoldingContext` the Log's holding dates and the
  sale warning use; `DEFAULT_HOLDING_CONTEXT` when none is passed), where the units a sale's own venue
  cannot cover come from other venues' lots held at its date, and read through `heldLots` (§3.7), so the
  lots left are the ones `sellableNow` splits into now and later, and never more units than `units`.
- `average = Σ units of buys with a cost > 0 ? invested / Σ those units : null` (pay currency per unit;
  display rounding only).
- `price = prices[coin] in payCurrency` or `null`.
- `value = price !== null ? units × price : null`.
- Costed proceeds: each sale's `amount − amount × uncosted / units`, the quotient half-even at ten
  decimals, where `uncosted` is how many of the sale's units it took from lots with no cost (§3.7), at any
  venue, in matching or in `heldLots`' cover of units no lot held at the sale's date covers (imported
  data). A no-cost unit is held (`unrecordedUnits`) or sold uncosted, never costed.
- `pnl = (units − unrecordedUnits) × price + costed proceeds − invested`, or `null` without a price, or
  when the coin has purchases and none with a cost; `pnlPct = invested > 0 ? pnl / invested × 100 : null`.
  Without an entry of unknown cost this is `value + proceeds − invested`, whatever the context.
- `weight`: by value when every held coin is priced, else by invested (a coin without units and without
  a price weighs zero and does not stop the portfolio being priced; a coin with no cost and no price
  weighs zero too).
- `average` carries ten decimals and `price` is the price as the routes give it, at `QUOTE_FIGURES`
  significant figures and never at fewer than `QUOTE_DP` decimals (§9); `pnlPct` carries four, `weight`
  and `multiple` six; display rounds.

Totals: `invested`, `proceeds`, `fees`, `value` (only when every coin with `units > 0` has a price;
otherwise `null`, never a partial sum), `pnl = Σ (units − unrecordedUnits) × price + Σ costed proceeds −
invested` over every coin, `pnlPct`, `multiple = (Σ costed proceeds + Σ (units − unrecordedUnits) × price)
/ invested`.

Property tests: without an entry of unknown cost every field is the same for any context; a `held` entry
without a cost never changes invested; `unrecordedUnits` is never more than `units`; a `held` entry at cost
0 counts in invested and P/L like any purchase. On imported data (sales before every lot, more sold than bought), for
any context, the units of `held` entries with no cost equal `unrecordedUnits` plus the sales' `uncosted` after
`heldLots`, `now + Σ later` of `sellableNow` equals `units`, and P/L is the formula above over `heldLots`' sales. Under
per-venue scope, for any entries the save accepts, the total
P/L is the sum of the positions' P/L, the lots left are those `sellableNow` leaves, and where every sale is covered by
its own venue the figures are the lot matching's alone. With every entry at one venue the per-venue matching equals the
global one, and for any entries each sale's unmatched units and the remaining units in total equal the global result.

Fees are *not* subtracted from P/L (the prototype shows them separately); keep that and state it in the
UI ("fees shown separately").

### 3.7 Holding eligibility — `eligibleFrom`, `lots`, `eligibility`, `sellableNow`

`eligibleFrom(date, rule)`:

| rule | eligible from |
|---|---|
| `none` | `date` (everything is always "eligible"; UI hides the concept) |
| `days: n` | `addDays(date, n)` — eligible when `today >= eligibleFrom` |
| `years: n` | `addDays(addYearsClamped(date, n), 1)` — the day *after* the anniversary; `addYearsClamped` clamps 29 Feb to 28 Feb |

The UI label follows `effect`: `exempt` → "tax-free from <date>", `lower-rate` → "long-term rate
from <date>"; the core returns the date and the effect, never the words. Where the rule is `none`
nothing is labelled. `ruleFor(date, rule, overrides)` picks the latest `holdingRuleOverride` whose
`acquiredFrom <= date` (on equal dates, the later in the list), otherwise `rule`, the plan's own
holding rule; `lotEligibleFrom` and `holdingStatus` date a purchase with
`eligibleFrom(date, ruleFor(…))`. Overrides exist for enacted changes that depend on the acquisition
date (Germany's draft reform would be one). The early-window check (a sell window that opens before
the last buy passes the rule, §2.1) does not apply overrides; it is built when the first profile holds
`holdingRuleOverrides` (`docs/ROADMAP.md` M2, deferred, not cut), and every profile has none.
The profile's `holdingRuleConditions` are shown beside the first holding-status date on the surfaces
`docs/LEGAL.md` §4 names, as plain sentences the app cannot verify (Portugal's EU/EEA counterparty
rule), only while the plan keeps the profile's rule: the first in full, the rest behind one control
(`docs/CONTENT-STYLE.md` §3). The date line stands under them (`docs/LEGAL.md` §4).

One total order of a coin's entries, `compareEntries`: the date, then `createdAt` compared as moments, then the id, so
entries logged at one moment (the prototype import stamps one) still have one order and the result never depends on the
order the entries were stored in. `lots` lists its lots, and `matchLots` its sales, in that order.

Each kind has a role, `entryRole` (`packages/core/src/portfolio/effect.ts`): `dca`, `lump`, `extra` and `held` are
purchases, `move` is a move, `sell` is a sale; a kind without a role fails the build (`assertNever`). The role states what the entry does
to its coin's units and nothing else reads the kind for that: a purchase brings its `units` in (`unitsIn`) and takes
none out (`unitsOut` is 0), a sale takes its `units` out and brings none in, the units as stored, and a move brings
none in and takes out its fee in the coin, `units − received`. It also gives the entry's place among its coin's entries
of one date, `sameDayRank`: 0 for a purchase, 1 for a move, 2 for a sale, so purchases come first, then moves, then
sales, whenever they were typed. The matching order, `matchingOrder(a, b)`: the date, then the same-day rank, then `compareEntries`, so a purchase
and a sale on one date can match. `matchLots` and `runningHeld` read a coin's entries in it, and `saleWarning` takes the
entries before a draft sale in it.

`lots(entries, coin, scope, lotRule)`: the purchases of the coin in `compareEntries` order, each with `remainingUnits` after matching sells in the matching order: a sell consumes
only lots bought on or before its date (same-day buys first), the earliest first, or the latest first
where the lot rule is `lifo`; the other lot rules are matched FIFO here and named by the tax-year
export. Units a sell could not match (inconsistent data) are reported by `matchLots`, never dropped
silently. Each lot also keeps its open units by place, `places`: one `{ venue, since, units }` per place, none of them
empty, and the places sum to the lot's `remainingUnits`, never more and never fewer. A lot starts with one place, the
venue it was bought at (`null` when none was named) with `since` null, which means the units are still where they were
bought; a move adds a place at its `to` with `since` the move's date (below). A sale takes units place by place: each open lot's places are its pieces, and the sale's
group (below) is that of a piece's venue. `matchLots` also lists each sale, in `compareEntries` order, with its units, its `unmatched` units,
`uncosted`, the units it took from lots with no cost (a `held` entry without one), which leave out a matching share of its
proceeds in the Portfolio's P/L (§3.6), and `takes`, each lot it took units from as `{ lot, units, venue, since }` in
the order taken, `venue` and `since` the place the units were held at (Σ `takes.units` + `unmatched` = `units`). It
lists each move too, `moves`, as `{ id, units, fee, unmatched, atDestination, takes }` (Σ `takes.units` + `unmatched` =
`units`, the fee's takes first; `atDestination` the fee units taken at `to`, below), and `unmatchedUnits` counts the
sales' unmatched units and the part of each move's fee no piece of the coin covered, `to`'s included (`feeUnmatched`);
the Portfolio names them per coin on two lines, the sales' ("0.002 BTC sold without a purchase dated on or before the
sale. Check the dates and amounts in the Log.") and the fees' ("0.0005 BTC paid as a network fee that no purchase dated on
or before the move covers. Check the dates and amounts in the Log."), in the plan's locale; a fee taken at `to` shows on
neither, and units received that nothing outside `to` covers are never counted. Every write from this device keeps each sale covered by purchases dated
on or before it (#136): `runningHeld(entries, coin)` lists the coin's live entries in the order of one global
queue (the matching order, `matchingOrder`) with the units held after each, those before it plus its `unitsIn` less
its `unitsOut`, never below 0; `heldOn(entries, coin, date)` is
what a sale dated `date` can take, the fewest held from the end of that day on, so a sale never leaves a later one
short; `uncoveredSale(entries, written)` refuses a write (`sell-exceeds-held`, a sale with the units held before it, its units, its date and `written`, true when the write itself stores that sale (the sale saved or edited, or one restored), so the sale is named by its own date, never as a later one;
`fee-exceeds-held`, a move whose fee no piece of the coin covers, with the units held before it, its fee, its date and `written`, true when the write itself stores that move (the move saved or edited, or one restored), so its own fee is never worded as another move's,
ADR-0055: a move's units received are a venue matter and never refuse), an edit, a delete or an undo as well as a new entry, that leaves more units of a coin sold than bought, or more of them unmatched in one global queue, than before it. The refusal names the step the write left worse covered (`firstMadeWorse` in `packages/core/src/portfolio/shortfalls.ts`): the first whose units beyond those held before it grew, a step absent before counting from 0; when none grew, the first whose units beyond what all the coin's purchases leave it grew, with the fewer of the units held before it and that remainder. A sale or a move imported short and left as short is never named, so the sentence is true of the entry the write would leave short. A sale is also bounded by the units held in all (`heldUnits`, purchases less sales whatever their dates), so no write makes the units of a coin sold exceed those bought, or exceed them by more than imported data already did. The checks are
"no worse than before", so data imported short stays as written and unrelated writes still save; it uses the global
queue, because held units are defined by date alone (a per-venue mismatch is not a dating error). With `scope === 'per-venue'` a sale takes
its own `venue`'s lots first (entries without a venue form one group), then other venues' (below); with `'global'` all
entries of the coin form one queue. Countries whose computation model is `portfolio-wide` (France) or
`wealth-snapshot` (Netherlands) do not use lots for eligibility at all; their exports are described
in §3.13. This is the prototype's implicit rule
(it subtracted sold units from the eligible pool first) made explicit; FIFO is also the lot rule in
Portugal and Germany (confirm per country in `docs/JURISDICTIONS.md`; the lot rule becomes a field of
the country profile and a parameter here, default FIFO).

`eligibility(plan, entries, prices?, today)`:

- per coin with `units > 0`: `eligibleUnits = Σ remainingUnits` of lots with `eligibleFrom <= today`;
  `fraction = eligibleUnits / units`;
- `share`: value-weighted mean of `fraction` over the coins that have a price, else invested-weighted
  (exactly as the prototype, so golden tests compare like with like); `eligibleUnits` is capped at
  `units` when a sell exceeded what it could match;
- `allEligibleBy`: the max `eligibleFrom` over all lots with remaining units (the date the last
  purchase passes the rule);
- for `rule.kind === 'none'`: `share = 1`, `allEligibleBy = null`.
- units held with no recorded cost (a `held` entry without one, §2.2) count like any lot in `eligibleUnits`, `share`
  and `sellableNow`; in the invested-weighted fallback a coin held only at no cost weighs 0, since nothing is invested
  in it.
- The country's matching comes in as a `HoldingContext { overrides, lotScope, lotRule }` built by
  `holdingContext(plan, countryRules)`: acquisition-date overrides apply only while the plan uses the
  country's own rule (compared field by field), because a custom rule from Settings applies to every purchase.

Matching per venue (`matchLots`): the coin's events are matched in one global order, `runningHeld`'s (the matching
order, `matchingOrder`), so a sale reaches only lots bought on or before its date. A sale first takes its
own group's open lots by the lot rule. The units its group cannot cover (the save checks coverage in one global queue, so
it accepts such a sale) come from the other groups' lots still open at that moment, earliest first, or latest first under
`lifo`. A move is matched per venue whatever the scope (units sit at a venue even where the law pools them): it takes
its units sent from the pieces at its source by the lot rule, then from the pieces held anywhere but its `to` in the
same order: at the other venues, with no venue named, and those an earlier move delivered. The first units it takes are its fee, which leave their lot (`remainingUnits` drops); the rest stay in
their lot at a place at `to` dated the move, so a lot moved in part keeps its date and its cost and splits by place.
The part of the fee those pieces cannot pay comes from `to`'s own pieces by the lot rule and leaves the coin, never
added to `to` (`atDestination`, ADR-0055); units received never come from `to`. Units no piece outside `to` covers, less
the fee taken there, stay the move's `unmatched`. With 0.5 BTC at Ledger and nothing at Kraken, a move Kraken→Ledger of
0.05 sent and 0.04 received takes 0.01 from the Ledger lot: `atDestination` 0.01, `unmatched` 0.04, `unmatchedUnits` 0,
and 0.49 BTC held at Ledger. Deleting a move gives back exactly its fee. Units taken from a lot with no cost join `uncosted`;
only units no lot of the coin covers at that moment stay `unmatched`. So per-venue `unmatchedUnits`, each sale's
`unmatched` and the total remaining units equal the global result for any entries, and the Log's holding dates
(`eligibleUnits` per group) and the sale warning see a lot that another venue's sale took as gone. Per venue, FIFO, 1 BTC
`held` with no cost at Ledger on 2025-01-01, a sale of 1 BTC for €30,000 at Bitvavo on 2025-06-01, an extra buy of 1 BTC
for €100 at Ledger on 2025-08-01 and a sale of 1 BTC for €300 at Ledger on 2025-09-01: the June sale takes the January
lot (uncosted 1) and the September sale the August one, so at €60,000 the P/L is +€200 and the multiple 3, as under
global scope.

A move that sends more than the Log holds outside its destination is named, never refused (research Q10):
`moveShortfalls(entries, coin, context)` gives, for each live move of the coin in `compareEntries` order, a
`MoveShortfall` with its units sent; `outside`, the units the Log holds outside `to` at the move's place in the matching
order, per venue: the sum, over the venues other than `to`, of what `venueUnitsAtMove` gives (each venue counted from
0, never below), the figures the move form's source cards show; `short`, `sent − outside` when that is above 0, else
0; and from the country's `matchLots` `feeAtDestination` (`atDestination`) and `feeUncovered` (`feeUnmatched`). The
scope rule decides which moves it lists: per-venue lots list a move while `short` is above 0; global lots while `short`
and `feeAtDestination + feeUncovered` are both above 0. Under global lots the matching's pieces sit where global sales
left them, not where the Log shows the units, so a figure read from its takes would contradict the source cards: with
1 BTC bought at Kraken on 2026-01-10 and 1 BTC at Ledger on 2026-02-10, a sale of 1 BTC at Ledger on 2026-03-10 (global
FIFO sells the Kraken lot) and a move Kraken→Ledger of 0.5 sent, 0.4999 received on 2026-04-01, the move takes its fee
from Ledger's lot, but the Log holds 1 BTC at Kraken: no figure is wrong and no line shows. With the fixture's 0.02215
BTC with no venue, 0.08 BTC at Kraken, a move of 0.08 BTC Kraken→Ledger on 2026-09-01 and one of 0.05 sent, 0.0498
received on 2026-10-14, per venue the October move finds 0.02215 outside Ledger and is 0.02785 short; under global
lots its fee is covered outside Ledger and it is not listed. A listed move's source holds fewer units than it sends
(`sourceShort` is set), so the move form shows its short-source line. `moveShortfallOf(entries, move, context)` reads one
move as the save would store it; `movesLeftShort(entries, written, context)` names the stored moves a write leaves
listed that were not listed before, or whose measure (`shortfallMeasure`: `short` per venue, `feeAtDestination +
feeUncovered` under global lots) it made larger, the written entries left out (§6, "Save an entry" and "Record a move").

`heldLots(match)`: the lots as the units held count them (`bought − sold`, whatever the dates). A sale that no lot held at
its date covers (imported data; the save refuses it) leaves the lots more units than are held, so each sale's unmatched
units, in sale order, come off the oldest lots left, whatever the scope and rule, and so does the part of a move's fee
no piece of the coin covered, its destination's included (a fee only `to` covers leaves in matching). Units this takes from a lot with no
cost join that sale's `uncosted`, as when matching takes a no-cost lot: a no-cost unit is held (unrecorded) or sold
uncosted, never costed. The units it takes off a lot come off that lot's places too, from the first place on, and a
place left empty goes, so the places still sum to `remainingUnits`. The sale's `unmatched` and `takes` keep the match at its date, so the Portfolio's line about units
sold without a purchase dated on or before the sale still names them. FIFO, 1 BTC sold for €30,000 on 2025-01-01, 1 BTC
`held` with no cost on 2025-02-01 and an extra buy of 1 BTC for €100 on 2025-03-01: the sale's unit comes off the
February lot, so it is uncosted and its €30,000 drop out; the €100 lot is held, and at €60,000 the P/L is +€59,900 under
either scope (+€29,900 without the `held` entry, where the unit comes off the €100 lot). `sellableNow` and `portfolio`
(§3.6) both read the lots and sales through it, so the units sellable and the units out of P/L describe the same
remaining lots.

The venue figures take no lot rule: `venueUnits` and `venueUnitsAtMove` match per venue and FIFO whatever the country's
scope and rule, and every tax figure keeps the country's rule through `matchLots`. They say where the Log shows the
units, and a lot rule changes them only when a sale or a move takes units its own venue lacks; FIFO then takes the oldest
lots, the likeliest to have no venue, since data logged before the move step often lacks one (ADR-0054, option 6). Italy,
the one LIFO profile, matches globally, so no per-venue LIFO figure exists to agree with. That is one convention, not one
figure: the move form's source cards read `venueUnitsAtMove`, without `heldLots`, and `venueUnits` reads through it. A
sale of 0.2 BTC at Kraken on 2025-12-01 that no lot covers (imported data) and 0.5 BTC bought at Kraken on 2026-01-01:
a move on 2026-02-01 finds 0.5 at Kraken, where `venueUnits` gives 0.3 at the end of the date.

`venueUnits(entries, coin, date)`: the units of the coin held at each venue at the end of `date`, as
`{ venue, units }`, `venue` null for the units bought with none named. It matches the live entries dated on or before
`date` per venue and FIFO whatever the country's scope (units sit at a venue even where the law pools them) and rule,
reads the lots through `heldLots` and adds up their places by venue, so the venues sum to the units held then:
the purchases less the sales dated on or before `date`, never below 0. A venue with no units left is left out; the
venues come in the order of the first lot that still holds units there (`compareEntries`). Per venue, FIFO, 1 BTC bought
at Kraken on 2025-01-01, 1 BTC bought at Ledger on 2025-02-01 and a sale of 0.4 BTC at Ledger on 2025-03-01: on
2025-03-01 Kraken holds 1 and Ledger 0.6; on 2025-01-31 only Kraken, 1.

`venueUnitsAtMove(entries, coin, date, stored)`: the units of the coin at each venue at a move's place
in the matching order on `date`, as `{ venue, units }`: after the date's purchases and the moves before it, before the
date's sales. A move being edited (`stored`) keeps its `createdAt` and id among the date's moves; a new move (null)
comes after all of them, as `saveMove` places it (stamped at its `now`). `entries` leave out the entries being edited.
It matches the live entries before that place per venue and FIFO whatever the scope and rule, and adds up their
places by venue without `heldLots`, so a venue holds exactly what `matchLots` finds there when it reaches the move
(a sale no lot covered is not taken off the lots bought after it). Venues with none are left out, in the order of
`venueUnits`. Per venue, 0.05 BTC bought at Kraken and 0.02 BTC at Bitvavo on 2026-01-15 and a sale of 0.03 BTC at
Kraken on 2026-02-01: a move on 2026-02-01 finds 0.05 at Kraken, where `venueUnits` gives 0.02 at the end of the date.

`sellableNow(plan, entries, coin, today)`: `{ now, later }`, the units past the rule today and the units
that pass it later, by date, over the lots `heldLots` leaves. Shown as one line per coin in the sell phase
("0.1234 BTC sellable now, 0.0100 from 12 Mar 2030"). `now + Σ later` equals the coin's units held
(`portfolio`). On imported data that `heldLots` trims, taking the excess off the oldest lots is conservative, fewer
units past the rule; `eligibility` caps its count at the units held instead, and the two differ only on such data.

`saleWarning(plan, entries, draft, date, context, replaced?)`: for each sale of the draft, if it sells more units than
its own group's lots give it past the rule on `date`, return the sale's id (`sale`) and the text data for "only X of the Y
sold are past the holding rule on this date; the rest may be taxed" (port of `dateHint()`). Each sale counts only its own group, `venueGroup(venue,
lotScope)`, the lots it takes first: with `'per-venue'` its venue's lots (a sale without a venue counts the
lots without one), with `'global'` every lot whatever the venue; `eligibleUnits` with a venue counts the places in that
venue's group of the lots past the rule, without one every place.
The matching may also give it another group's lots for the units its group cannot cover ("Matching per venue" above);
the warning leaves those out, so it warns more, never less.
The entry form reads each sale as the save stores it (a grouped row can hold two sales of a coin at two venues): its
id is the entry `rowEntries` gives its row (§6), the row's own entry when that has the row's coin, else a fresh one,
so the warning names the sale the save keeps; its `createdAt` is that entry's, and a sale with a fresh id takes the
next of the save's fresh ids and `createdAt` now, as the save stamps it; its venue is that of the entry its row was
loaded from while the venue field is unchanged, else the field's. It reads all the draft's sales in one call, whatever
their venues, because the save matches them together and a sale its group cannot cover takes other groups' lots; each
warning's `sale` gives the form that sale's venue, which it names where a coin warns at two venues or more.
The warning matches the entries as the save leaves them: the stored entries less the draft's own and the `replaced`
ids (the entry form passes every entry being edited, because the save replaces or deletes each of them, a row whose
units were cleared included), plus the draft's sales on `date`. Each sale's units past the rule, for the warning, are
those of its own group's lots that the lot matching gives it, with the profile's lot rule and scope, in the matching
order (`matchingOrder`): the units past the rule of its group's lots, on `date`, after the purchases up to `date` and the sales
before it, less those after it is matched too; other groups' lots it takes are left out (above). So under `lifo` a sale that takes the latest lots can warn while a later one takes older lots past the
rule, and a stored sale dated after the draft takes nothing from it. The warnings are listed in draft order. Never
blocks the save.

`matchUnits(entries, coin, scope, lotRule)` (`packages/core/src/portfolio/matching.ts`) gives the same result as
`matchLots`. The figures of §3.17 use it. `matchLots` serves the planner's Portfolio and more than that: the tax-year
file (`packages/core/src/export/tax-year.ts`), the check when an entry is saved
(`packages/core/src/actions/entries.ts`), `packages/core/src/portfolio/eligibility.ts`,
`packages/core/src/portfolio/move-shortfalls.ts`, and `lots`, `venueUnits` and `venueUnitsAtMove` beside it in
`packages/core/src/portfolio/lots.ts`. So it does not leave with the planner (ADR-0071). It can go once those of them
that stay read `matchUnits`.

`matchLots` goes through every purchase for each sale and move, so its work grows with the square of the
entries. `matchUnits` keeps the pieces that still hold units sorted by venue (`OpenPieces`) and compares only the first
of each venue, or the last under `lifo`. `looks` counts the pieces it has looked at: a test holds it under 40 per entry
at 10,000 entries, a figure that is the same on every machine. Two things still cost more: a record with very many
venues, since each is asked, and a move that sends every purchase back and forth, since `takes` names each of them.

### 3.8 Sell tranches — `sellTranches(plan)`

Port of `sellTranches()`; only when `sellWindow` exists:

| Part | When | Text |
|---|---|---|
| 1 | first month of the window | sell a third, whatever the price |
| 2 | third month of the window (`addMonthsClamped(opens, 2)`) | sell a third |
| 3 | the month the window closes | sell the rest; nothing is held past `exitBy` |

Each part carries its `month`, its `portion` (`third` or `rest`) and `done` from `plan.sellChecks`; the
words are the UI's. If the window closes before its third calendar month, parts 2 and 3 collapse onto
the closing month (tested).

### 3.9 Transactions (the Log) — `transactions(plan, entries)`

Port of `transactions()`:

- group non-deleted entries by `kind | date | (kind === 'dca' ? slot : '')`, except a move, which is a row of its
  own, `move | date | id` (`transactionKey`), so two moves of one day are two rows; a move's row has no holding date
  and stays out of the month's bought and sold totals; its Amount cell shows its units sent, and it opens to its
  units sent and route (the source with no venue named as the Log names it) and, when above 0, its network fee in the
  coin (`unitsOut`), and, when the scope rule lists the move (§3.7), its `outside` (a `MoveShortfall`, null for every
  other row) with the units the Log holds outside its destination, with Edit, which opens the move form on it, and Delete;
- per group: `total = Σ amount` of the items with a recorded cost, `null` when none has one (a `held`
  group with no cost), `fees = Σ fee`, items sorted by `amount` descending, the items with no cost last,
  `eligibleFrom` of the group's first item for buys (`null` for sells);
- sorted by `date` descending, then group key descending;
- `Skip`s are merged in as rows of kind `skip` dated on the slot's due date, so a skipped month is
  visible where the buy would have been;
- month headers: for each `YYYY-MM` of `date`, the bought and sold totals of that month; `bought`
  leaves `held` out, since coins received or held before the plan were not bought then (§3.10);
- the result is `{ rows, months }`; a transaction row carries the holding status of its first item
  (§3.7: a date and an effect, or nothing where no rule applies).

The UI shows the last 12 transactions, then "Show all N entries" (N the transactions; the Log calls each one an entry).
The tap sets the device preference `logShowAll` (§2.3), so the Log opens with all of them from then on. Up to
`LOG_WINDOW` (100) transactions, all of them show. Past it the button reads "Show all N entries, 100 at a time", and
the Log shows a window of 100 transactions with the skipped months among them (a skip goes with the next older one),
under the line "Entries 1 to 100 of N" ("Entry N of N" for a window of one), with "Show newer entries", "Show older
entries" and "Go to year" (each year with a transaction, newest first; a year opens the window on its newest
transaction) below it. The window is not stored: the Log opens on the first one. A delete that empties the window's end shows the last full window.

### 3.10 Plan totals and progress — `planTotals`, `strip`

Port of `planTotals()` plus skips and pauses, and of the invested figure of the prototype's
`stripLine()` without the extra buys dated before `firstBuy` (§12):

- `slotCount = slots.length`, `activeSlots = slots not skipped/paused`;
- `plannedDca = activeSlots × monthlyAmount`;
- `plannedStarting = max(startingAmount, Σ lump amounts)`;
- `plannedTotal = plannedStarting + plannedDca`;
- `investedSoFar = Σ amount` of the live monthly buys and starting amounts, whatever their date,
  and of the live extra buys dated on or after `firstBuy`; sales and `held` entries never count, and
  `plannedStarting` reads `lump` entries only. A monthly buy dated before `firstBuy` counts: an exchange
  import makes a purchase within the first month's reach before `firstBuy` that month's monthly buy
  (§3.13 step 6), since as an extra buy it would leave the first month late and a tap on Today would
  count it twice. Coins held before the plan or received are `held`
  (§2.2), whatever their date: the Portfolio counts their units (§3.6), the plan's totals do not, so an
  old holding does not show a new plan as fully invested. An extra buy dated before `firstBuy` is
  history in the same way: the Portfolio and Today's figure count it, the plan's totals do not (§12).
  Moving `firstBuy` or an extra buy's date moves that buy across the line; monthly buys and starting
  amounts count whatever their date. The Plan names what Portfolio's Invested counts and its figure
  leaves out, in one line under it while there is one, in every phase: the extra buys dated before
  `firstBuy`, and the `held` entries with a recorded cost (at 0 too), whatever their date. A `held`
  entry with no cost is in neither figure, so the line leaves it out;
- `percentIn = min(100, investedSoFar / plannedTotal × 100)` at one decimal, half-even, or `null`
  when nothing is planned (every slot skipped and no starting amount);
- `buysLeft = count of slots with status late/due/upcoming`;
- the strip (Buy / Hold / Sell / exit segments with a today marker): segment boundaries are
  `firstBuy`, `lastBuy`, `sellWindow.opens`, `sellWindow.closes`, `sellWindow.exitBy`; positions are
  `daysBetween(firstBuy, d) / daysBetween(firstBuy, exitBy)`; without a sell window the strip is
  Buy then an open-ended Hold, drawn as long as the buy phase and stretched to `today` once today is
  later, so the today marker always sits on the strip while the plan runs.

Property tests: a `held` entry, whatever its date and cost, and an extra buy dated before `firstBuy`
change no field of `planTotals`; an extra buy dated on
or after it adds its amount to `investedSoFar`, changes no other field but `percentIn`, and leaves
`percentIn` at most 100 and never below its value without it.

### 3.11 Prices, series and the Red day

`PriceSnapshot`: `{ at: Instant, prices: Record<CoinId, Record<CurrencyCode, Decimal>>, change24h?: Record<CoinId, Decimal>, geckoIds?: Record<CoinId, GeckoId> }`.
`change24h` is in percent, in the pay currency. `geckoIds` names the CoinGecko id of each price; the server answers it
only to `/api/prices?v=2`, which the app asks.
`PriceHistory`: per coin, `Array<[CalendarDate, Decimal]>` of daily closes, strictly ascending by date.
`PriceHistories`: `{ currency, coins: Record<CoinId, PriceHistory> }`, every coin in that one currency.

A plan coin finds its closes by its ticker only while its stored `geckoId` is the catalogue's for that ticker
(`listedForPlan` in `packages/app/src/lib/services/catalogue.ts`; ADR-0052's Reading of 2026-11-30).
Otherwise the value chart, the January value and the Red day read it as a coin outside the catalogue; nothing
stored changes. Example: LIT becomes Lighter. A ticker reads as the plan's coin under it and, out of the plan, as
the coin list's coin under it, so a coin whose ticker the coin list holds under another CoinGecko id, or does not
hold, stays in the plan while it has live entries: Add missing joins such a coin of the file to the plan at 0 %, and
Coins & split does not remove it. The live prices make the same check without the catalogue, which Today's chunks do not
carry (`docs/ENGINEERING.md` §4): `priceOf` in `packages/core/src/portfolio/portfolio.ts` gives a plan coin the
snapshot's price only while `geckoIds` names the coin's stored `geckoId`. A plan coin stored with another id has no
live price on Today, the Log and Portfolio, and the one-tap asks for its units. A snapshot without `geckoIds` (a
stored copy or a server from before `v=2`) is read by ticker, as is a coin out of the plan.

- `fxRatio(snapshot, from, to, coins)`: units of `to` per unit of `from`, implied by the first of
  `coins` (the plan's, in order) priced in both currencies (port of `fx()`; 12 decimals; `1` when
  `from === to`; null when no coin is priced in both); used only for the display-currency toggle, never
  to convert stored amounts.
- Converted closes, `convertCloses(history, rates)` and `rateOn(rates, date)` in
  `packages/core/src/market/convert.ts`: the reference closes in EUR read in another currency through the
  ECB's euro reference rates, `FxRates` (`Array<{ date, rate }>`, units of the currency per euro, rates
  above zero, strictly ascending by date). The ECB publishes a rate on each TARGET working day and none on
  weekends and TARGET closing days; its longest gap since 2013 is 5 days (Easter 2014, 17 to 22 April),
  so a rate is carried at most `RATE_CARRY_DAYS` (4) days: `rateOn` is the latest rate dated on the
  day or up to 4 days before it, else null. Each close becomes `close × rate`, exact and unrounded, in
  plain decimal notation (ADR-0017). A close with no rate in reach (before the first rate, or 5 days
  or more after the latest) is dropped and leaves a gap, never an invented price. One pass over both lists.
  A euro close is itself converted where the dataset marks its day `from: "USD"` (packages/data/README.md): Kraken lists the coin in US dollars only, so the writer converts its close at the ECB's
  USD rate of that day, a weekend or holiday at the last rate before it; such a day is Kraken's alone (`only: "kraken"`),
  and the readers name it (`usdCoinsOf`, `usdCoinsOn`, `DayClose.fromUsd`): the credit's FX part in every plan
  currency and the line `closes.usdLine`, which names the coins.
- `valueSeries(plan, entries, histories, range)`: port of `valueSeries()`: on the grid of the longest
  history (on a tie, the first coin's) among the coins with entries that have at least two closes, the
  value at each date is `Σ unitsHeldOn(date) × close(date)`; units held on a date count the non-deleted
  entries with `entry.date <= date` (sales subtract; a negative holding counts as none); `close(date)` is
  the close on that date, else the next one, else the last (the prototype's `at()`). The range counts
  back from the last close (`7d`, `30d`, `90d` and `1y` = 365 days, both ends included); `all` starts at
  the first entry. Null when the histories are not in the pay currency, no coin has two closes, or no
  point has a positive value. Amounts are exact; the chart rounds.
- `valueRange(plan, entries, histories, range)`: the dates `valueSeries` covers, `{ start, end }`: `end`
  is the last close of that grid, `start` counts back from it as above, and `all` starts at the first
  entry or, when every entry is later, at `end`. Null for another currency or no coin with two closes;
  the chart names these dates when its first point is later or it has nothing to draw.
- `todayChange(portfolio, snapshot)`: port of `todayChange()`: each held coin's value 24 hours ago is
  `value × 100 / (100 + change24h)` (10 decimals); `{ amount, percent }` compares their sum with today's
  value (percent at 4 decimals). Null unless every held coin has a price and a change (never a partial
  figure), when a change is −100 % or lower, and when nothing is held.
- `heldValueSeries(holdings, histories)`: the portfolio with *constant current units*, so the figures
  reflect the market, not the user's deposits: `Σ currentUnits × close(date)` on every date of the
  longest history of the held coins. The shell passes all the history it has: the 90-day figures need
  the last 90 days, the all-time figure the whole series.
- `drawdowns(series)`, `drawdownNow(series)`: per date, `{ date, sevenDay, fromHigh90, fromAllTimeHigh }`
  in percent, as the research calibrated them (close today against the close 7 days ago; the
  trailing 90-day high of closes): `sevenDay` against the latest value at least 7 days earlier (null
  in the first week or from a zero); `fromHigh90` below the highest value of the 90 days ending on the
  date (that date and the 89 before it); `fromAllTimeHigh` below the highest value of the series so far.
  Percentages are truncated toward zero at four decimals, so a threshold is crossed only when the exact
  figure crosses it. One pass over the series. `drawdownNow` is the last date's, with that date, which
  the page shows ("(6 Feb 2026)").
- `redDay(drawdown, thresholds = RED_DAY)`: `true` when `sevenDay <= −10` or `fromHigh90 <= −30`.
  `RED_DAY` is a named constant with those defaults, with tests at the boundaries. Calibration
  (`docs/EDUCATION.md` §9 q): on Bitstamp BTC/USD daily closes from 16 Oct 2021 to 16 Oct 2026, a
  7-day fall of 10 % or more held on 5.7 % of days, about 6 episodes a year; a close 30 % or
  more below the 90-day high on 11.8 %; either condition on 15.1 %. The module "When the market drops"
  states this frequency with that series and window, the fall page none (`docs/EDUCATION.md` §6,
  `docs/CONTENT-STYLE.md` §3).
- `redDays(series)`: each date flagged on its own drawdown. `redDayEpisode(days, today)`: the episode
  under way on `today` as `{ start, last }`, or null. An episode starts on a Red day; a later Red day
  belongs to it while at most 6 clear days lie between them; it ends once the condition has been clear
  for `RED_DAY.episodeClearDays` (7) consecutive days, missing days counting as clear. Flags dated after
  `today` are not read, so `start <= last <= today`. The banner shows on one visit per episode
  (`bannerFor` below); the page stays reachable from Learn. The banner keeps no minimum gap beyond `RED_DAY.coverDays`: measured
  on the reference closes to 30 Nov 2026, a person who opens Today every day would have met 5.6 to 6.0
  episodes a year on each template (BTC alone 5.7, ETH alone 6.1), starting at least 8 and a median of
  41 to 53.5 days apart, and a 30-day gap would have hidden 28 to 30 % of those banners, each a new fall
  after at least 7 clear days (`docs/research/red-day-frequency.md`).
- The complete-closes rule, which the Red day figures follow: the history route dates its last point,
  the live price at the fetch, with the UTC day of the fetch, so a copy's closes count only before the
  UTC day of its `fetchedAt` and never after the user's `today`. The red-day port (`redDay` on the
  Services, `packages/app/src/lib/services/red-day.ts`) drops the rest from each held coin's copy, then
  runs `heldValueSeries` at today's units and reads the episode from the recent drawdowns
  (`recentEpisode` in `packages/app/src/lib/services/red-day-model.ts`): `drawdowns` and `redDay` on
  the last 14 days first, read with the 90 days before them and one older point so each figure is
  exact, then on earlier 90-day blocks only while the episode could have started before what it read,
  with a pause between blocks. The episode and the flags it finds are those of `drawdowns`, `redDay` and
  `redDayEpisode` over the whole series (`packages/app/src/lib/services/red-day-model.property.test.ts`);
  why it reads less: Today's load, `docs/ENGINEERING.md` §4. A held
  coin outside the catalogue is named as missing without a read, and so is one with fewer than two
  complete closes; one failed read fails the figure as a whole (`failed`, which a retry can mend), and
  with no read failed and no held coin left with two complete closes the state is `no-history`. The
  maths and the past falls load on the port's first question, so Today's entry carries only its stub.
- `bannerFor({ today, redDay, ruleChange, annualReview, backupNeeded, dismissed })`: returns at most one of
  `red-day`, `rule-change`, `annual-review`, `backup-needed`, in that priority, or `null` (never stacked), with
  its key (ADR-0013 Readings). The shell adds the key to `dismissedBanners` when the user dismisses the banner:
  `red-day:<episode start>`, `annual-review:<today>` (`Later`) and `backup-needed:<today>`. The red-day key is recorded when the banner
  first shows, not on Dismiss, so it shows on one visit per episode, per device (the prefs never sync):
  `red-day:<d>` covers an episode starting on `s` when `s − RED_DAY.coverDays ≤ d ≤ today`, so a flag
  that clears and returns within a week does not show the banner twice, and the record
  (`withBannerKey(dismissed, key, today)`) keeps one copy of a key and drops `red-day:` keys older than
  `RED_DAY.keptDays`. `annualReview` is `reviewAsked` (§3.12); the review is a candidate while no
  `annual-review:<d>` key is fewer than `REVIEW_SNOOZE_DAYS` (30) days old, with `d` on or before today: a key
  dated after today (a clock set back wrote it) or one that is not a date snoozes nothing. `withBannerKey` keeps
  one `annual-review:` key at most: adding one drops the others, and adding another kind keeps only the latest
  dated on or before today, the one that can snooze. `Later` never counts as a review: only `Prefs.reviewedAt`
  does. On Today, when the visit starts with units held, the shell asks `bannerFor` twice: the red-day foot with
  the episode and no other kind, then, once that has settled on none or been dismissed, the next box with
  `redDay: null` and every other kind, which it renders each by its kind and passes the episode only to
  `reviewAsked`; with no units held it asks once, the next box's way, with no episode. The `rule-change` banner has no stored
  dismissal key: `plan.countryRuleVersion` records it, per plan, so other devices stop showing it and
  a change of country resets it (§3.12, `docs/JURISDICTIONS.md` §6). A dismissed banner
  is passed over and the next one may show; a dismissed backup banner stays away for
  `BACKUP_SNOOZE_DAYS` (90 days, ADR-0004).
- `backupNeeded(entries, prefs, account)`: live entries exist (`liveEntries`; deleted ones do not
  count), no account keeps a copy, and nothing was
  exported after the last change (`changedAt` later than `lastBackupAt`, compared as moments) or ever.
  An export that left out live rows from a newer version does not count (§3.13).

Past-cycle drawdowns shown on the Red day page are content (`packages/content`), not computed.

The record page's long view (`packages/app/src/features/record/site/long-view.ts`, drawn by
`apps/web/src/site/islands/record-chart.ts`) reads the purchases typed on the page and the reference closes
in EUR (`packages/data/prices`), each coin's file fetched under `/data/p/`, the path the measurement record
counts and `apps/web/vercel.json` rewrites to the file under `/data/prices/` (the rates and the index stay
there, as do every fetch of the app; `pageClosesPath` in `packages/app/src/lib/closes/reference-closes.ts`,
ADR-0063), stores nothing, and keeps every amount an exact decimal; the chart's pixels
come from the §3.14 helpers.

- `putInSteps(purchases)`: one step per purchase day, oldest first, holding the running total of what was
  paid. Every purchase counts, with units or without.
- `worthSeries(purchases, histories, through)`: from the first purchase to `through`, the units held that
  day times that coin's close dated that day, never core `closeOn`, which fills a missing day from a
  neighbour's close (`packages/data/DATA-LICENSE.md`). A day a held coin has no close for is left out, so
  the series ends at the last day every held coin has a close. Null when a purchase has no units, a bought
  coin's file is not loaded, or no day is left.
- `gap(putIn, worth)`: the series' last point against the money put in by that day (`putInOn(steps, date)`,
  the last step on or before it). Both are taken to the cent, half to even, as the money formatter writes
  them (`packages/app/src/lib/format/index.ts`); the kind is `above`, `below` or `even` by those two
  amounts and the amount is their difference, so the sentence's three amounts always agree and a gap it
  would write as €0.00 is `even`. Example: €0.01 put in and a worth of €0.0059 is even, "the same as the
  €0.01 put in", never "€0.00 below".
- `noWorthReason(purchases, histories)`, why the series is null, in this order: `noUnits` (a purchase
  has no units), `notLoaded` (a bought coin's file is not loaded; no sentence shows, and the next Write
  down asks for it again), `noClosesNone` (a bought coin's file holds no day) and `noCloses` (no day is
  left after the closes end). `closesEnd(purchases, histories)`, the earliest of the loaded files' last close
  days, null when a file is not loaded or holds no day, tells the last two apart. The chart's own end is
  `firstEnding(coins, lastOf)` in `packages/app/src/features/record/site/coins.ts`: the earliest last close
  the dataset's index lists for the record's listed coins, where the worth line stops, and the listed coins
  whose closes end on it, once each. The credit line's date is `publishedEnd(coins, lastOf)` beside it: the
  last close every coin of the record shares, null for no coin, an unlisted coin or last closes that differ
  (a line of the longer file could show an estimate from after the earliest end, `docs/LEGAL.md` §6).
  `creditSentence(named, end)` picks the credit line: with a date, the credit words and "The reference closes
  end on …"; without, the credit words and their own full stop. While every coin of the record is listed and
  ends on one day, the no-closes line is `noCloses` with that day; otherwise it is `noClosesOf`, which names
  the coins that end first in a list ("the reference closes for Ethereum end on …") and their day.
  `gapYields(sentence, end)`: the `noCloses` sentence yields only while the credit line names exactly the
  chart's end, so the end is said once and never left unsaid.
- `chartCredit(purchases, datasets, series)` in `packages/app/src/features/record/site/closes.ts`: the
  data line's credit, chosen by the days the chart draws, each coin's from its own first purchase within
  the series' first to last day (`packages/data/DATA-LICENSE.md`, Credit); `fx` when one of those days is
  converted from US dollars, and `usd` the coins that have one. Null when no worth line is drawn.
- `tickDecimals(yTicks)`: the decimals every money tick is written with, counted from the ticks' exact
  strings: none while every tick is a whole euro, else the finest tick's fraction digits and at least two.

The record page's record (`readRecord` and `writeRecord` in `packages/app/src/features/record/site/record.ts`): the
tab's copy in sessionStorage, rewritten whole on each change. Its read keeps every key it does not know, on the record
and on each purchase, so a key a later build wrote survives a rollback's read and every rewrite. It reads the envelope
(`v`, `country`, `purchases` as a list) and then each purchase on its own: a purchase the schema refuses is dropped
alone, and the others and the country stay; a value whose envelope it refuses is removed and the record starts empty.
Builds before 2026-12-09's fix refuse a whole record when a purchase carries a key they do not know (`from`, `fee`),
so a rollback to one of them empties the tab's record.

The record's kept stamp (decided 2026-12-09; `packages/app/src/features/record/site/kept.ts`): `{ v: 1, at, digest }`
under its own sessionStorage key `poc.page-kept` (`KEPT_KEY`), beside the record, written by the keep page's island
once its record file is handed to the browser and only when that file holds every purchase of the record (`writeKept`
takes the file's `leftOut` and writes nothing above 0; it never writes the record back), and read by the record
page's Keep bar (`readKept`, then `keepState(record, stamp)`). `at` is the instant it was handed; `digest` is
`recordDigest`, FNV-1a 32-bit as 8 hex digits over the canonical JSON of `[country, purchases]`, each purchase as
`[id, coin, paid, fee or null, date, units, estimated, from or null]` in that order, so key order never matters: a
change check, never a secret. Its schema is strict. The bar is hidden with no purchase; it says never kept when no
stamp is stored or its schema refuses the one stored (its read removes nothing and never touches the record); kept at
`at` while the stamp's digest is the record's; changed when the purchases or the country changed since. A file that leaves a purchase
out (one without units, §3.13's page backup) writes no stamp and leaves an earlier one as it was, since that purchase
is in no file and closing the tab loses it: the bar says never kept with no earlier stamp, and changed when the
earlier stamp's digest is no longer the record's. The stamp is never a key of the record: every build before b2b568532 (the record page's first builds, 2026-12-08 and 09) reads the
record with a strict envelope and removes the whole stored value when it holds a key they do not know, so a rollback to
one of them would lose every purchase; with the stamp apart, the record's stored shape is the one those builds read,
and a build that knows no stamp leaves its key alone.

The record page's file read (decided 2026-12-09; `readPageFile` in
`packages/app/src/features/record/site/file.ts`, the one module the page loads on "Read a file") turns an exchange's
export, read by §3.13's `readExchangeFile`, into purchases on the page, on the device; nothing of the file leaves it.

- A ZIP opens its one CSV file (`readFileText` in `packages/app/src/lib/adapters/zip.ts`, re-exported beside
  `readPageFile`), under the page's cap of 2,000,000 bytes (`PAGE_FILE_MAX_BYTES` in
  `packages/app/src/features/record/site/limits.ts`) on the CSV's text; a ZIP inside it is `zip-unsupported`.
  The core's refusals keep their codes, but `missing-columns` and `unknown-columns` are both `columns`, naming no
  column.
- Euro purchases only: a movement of role `purchase` in `EUR` with an amount, of a coin the page lists, dated within
  the page's date bounds, is a purchase. The page lists none of `NOT_LISTED`, the 8 coins whose closes are Kraken's
  US dollar closes converted (`pageCoins` in `packages/app/src/features/record/site/coins.ts`; ADR-0036, the Reading
  of 2026-12-10), so their buys are `notListed`; a purchase of one that a tab's record already holds keeps its line,
  named and its typed units cut to the coin's decimals from the page's list of the coins it no longer offers
  (`readCoinNames` there), and the keep page still writes it into the record file (`recordableCoins` there). A purchase's paid is the amount plus the fee (§2: a purchase paid out amount + fee),
  an exact decimal, which the long view reads; a fee above zero is also kept apart in `fee`, at most paid, as the
  app's exchange import keeps amount and fee apart, so the record file carries it (typing the units over keeps it).
  Its units are the file's, never estimated and never "typed by you", and `from` names the exchange (typing its
  units over drops `from`). Its date is the instant's date in the device's zone (`todayIn`).
- The id is the movement key's import id (§3.13, D11; `importId` in `packages/core/src/import/exchange/import-id.ts`),
  the id the app's exchange import stores the same buy under, so
  a restored record file and the app's later read of the same file recognise each other, and a file read twice on
  the page adds nothing: an id the record holds counts as `already`, never as a second line, whatever its coin, so a
  buy of a coin of `NOT_LISTED` that the record holds is `already` and never `notListed`. No build stored a file
  purchase under the earlier `f-` ids (the island that writes them had not merged), so none is read forward.
- Every other row is left out in a group, listed in this order: `received` (role `receipt`, `reward`,
  `coin-deposit`), `sent` (`coin-withdrawal`), `sales` (role `sale`), `cash` (`cash`, `benefit`), `within`,
  `conversion`, `cancelled`, `unmatched` (`unpaired`, `unpaired-sale`), `unreadable` (also a date outside the
  bounds, or a purchase the schema refuses; a buy whose amount, paid less the fee, is not above 0, which
  `EntrySchema` refuses, the readers already leave out as unreadable, as they cut units to 10 decimals), `other`,
  `currency` (another currency or no amount) and `notListed`.
  Each group's lines are ascending and distinct; `leftOutRows` counts the distinct lines of all groups.
  `otherBuys` is §3.13's count of Trade Republic's buys of other assets, 0 for Kraken.
- The record holds at most 2,000 purchases (`PAGE_MAX_PURCHASES`; both caps from the read's measurement at a 6×
  CPU throttle, `docs/ENGINEERING.md` §4): a file that would take it past them is refused whole as `too-many`, and the record is unchanged.

The keep page's record file (decided 2026-12-09; `keepFile` in `packages/app/src/features/record/site/keep-file.ts`,
called by the keep page's island on its download control) writes the tab's record as §3.13's record file, on the
device, under `proof-of-calm-backup-YYYY-MM-DD.json` dated the device's day. A country of `pt` writes under
Portugal's profile; `other` and none write under the generic profile `XX`, since the record page names no other
country; both profiles come with their rule versions from the prerendered page, read at the build's day. A file's
purchase keeps the venue the app's exchange import stores for that exchange (`Kraken`, `Trade Republic`), so the Log
shows the same place after a restore. Purchases the file cannot hold (an id or coin the app refuses) count in
§3.13's `leftOut`, and the page shows the count. A record with no purchase the file can hold, an empty one included,
writes no file, and the page says so.

### 3.12 Reminders, annual review, rule changes

- `nextBuyReminder(plan, entries, today)`: the next slot (not done/skipped/paused) with
  `due >= today`, as `{ key, due }`, or `null` when no slot ahead is open (buying is over, or every slot
  left is paused or skipped; a late slot is never the reminder); Settings tells a paused plan, an ended one and
  one with no buy day left apart (`reminderGap` in `packages/app/src/features/plan/lib/reminder.ts`), and an ended plan gets no calendar file (`reminderFile`), also on the day of the end, whose buy day stays open in the app (§6); the shell schedules it at 09:00 local on `due` (the server stores `buyDay`,
  timezone and email as plaintext metadata so this works even when the plan payload is encrypted later).
- `reviewDue({ createdOn, reviewedOn }, today)`: `true` 12 months (`REVIEW_INTERVAL_MONTHS`) after the
  plan was created and every 12 months after the last review. The shell names the calendar days of
  `plan.createdAt` and `Prefs.reviewedAt` in the user's timezone (the core never derives a date from an
  instant, §1); the later of the two counts, so a review recorded before the plan existed is ignored,
  and the day is clamped (created 29 Feb 2028, due 28 Feb 2029). `nextReviewOn` gives the date.
  The two days come only from `useReviewDates` in `packages/app/src/lib/services`, so every screen names
  the same ones. Only `Mark as reviewed` on `/plan/review` writes `Prefs.reviewedAt`: the clock's now, on
  the prefs as stored, in a prefs-only write that stamps no `changedAt`, so no backup prompt follows;
  opening the page writes nothing. `Mark as reviewed` records the review only for the plan the page showed;
  when another tab has replaced or wiped the plan meanwhile, it records nothing. Its third part lists, for each coin held at the end of today, the units at each
  venue from `venueUnits` (§3.7) and the count of one-tap estimates among the coin's live entries dated on or before
  today (`reviewVenues` in `packages/app/src/features/plan/lib/venues.ts`), and writes nothing either. A JSON import that stores a plan whose id differs from the stored
  plan's, or with no plan stored, sets `reviewedAt` to null in the same write, since a review of the
  replaced plan would postpone this one's and be named as its; an import into the stored plan keeps it.
  A prototype import stamps `createdAt` at the import, so its review counts from that day.
- `reviewAsked(dates, today, { phase, held, redDay })`: what Today's foot passes as `annualReview` (§3.11):
  `reviewDue(dates, today)`, but `false` while a red-day episode is under way (`redDay`, the episode the foot
  read on this visit, whether its banner shows now or showed on an earlier visit: a review in a fall is the
  question ADR-0013 keeps away), and `false` in phase `done` once no units are held. A paused plan, an ended
  one and a plan past its exit date with coins held are asked. The banner names the later of the creation day
  and the last review's (`reviewSince`) and asks; no wording says a year has passed. `Review the plan` opens
  `/plan/review` and writes nothing; `Later` records `annual-review:<today>` (§3.11).
- `ruleChangeNotice(plan, countryRules)`: the profile carries `status.version`, `changedOn` and
  `changeNotice`; while `status.version > plan.countryRuleVersion` it returns
  `{ country, version, changedOn, changeNotice }` ("Portugal updated its rule for 2027. Review your
  plan."; a `null` sentence gets the generic one), else `null`; its `version` is what the plan
  records when the notice is seen (§3.11). The profile of another country is a programmer error, so the shell
  asks only when the rules it holds are the plan's country's: the generic profile of a country with no
  profile of its own carries another code and brings no notice. A plan on `XX` in a country that
  gains its own profile keeps `XX` and gets no notice. The notice reads the plan's own country's
  `status`. The change of country in Settings is the move, and its rows show the new country's rule.
  There are no launched plans to move, so nothing migrates them.
- `acknowledgeRuleChange(plan, version, now)`: the plan with `version` as its `countryRuleVersion`, never
  lowering it, and an `updatedAt` from `stampAfter`, as the risk acknowledgement's `acknowledge` has. Both
  `Dismiss` and `Review` on the banner record the notice: one write in the store's turn, on the plan as
  stored, holds the acknowledged plan; it writes nothing once the plan has seen the version, or when
  the plan stands in another country than the notice's (another tab moved it since the notice showed:
  that country's version is not to be overwritten). The write stamps
  `prefs.changedAt`, so the backup banner can follow the notice. The notice reads `status`, never
  `pendingChanges`. A write that fails keeps the notice on Today and says so in a toast.
- `underReview(status, today)`: `true` once `today` is later than `nextReviewDue` plus 12 months
  (`UNDER_REVIEW_MONTHS`), the day clamped (due 29 Feb 2028: not on 28 Feb 2029, yes on 1 Mar 2029); what
  the card then shows is `docs/JURISDICTIONS.md` §1, and the generic profile is never under review. Nothing
  is stored: the shell asks with `today` on each render.

### 3.13 Export and import

- JSON export (`proof-of-calm-backup-YYYY-MM-DD.json`; `exportFileName(slug, kind, today)` with the
  product's slug from the shell) = `exportBackup(plan, entries, exportedAt)` =
  `{ format: 'proof-of-calm', schemaVersion: 6, exportedAt, plan, entries }`; exports exclude deleted
  entries. It is also the sync payload shape and the backup format. The file is written through
  `writtenBackup`, at the lowest version that holds its plan and entries (§2.1, §2.2): version 6 with the
  v4 plan when the plan is acknowledged in a language other than English; else, with the v3 plan,
  version 5 when any entry is a move, else version 4 when any entry is `held`, else version 3 once an
  acknowledgement is recorded; else version 2 with the v2 plan. So the previous build imports every
  file it can hold and answers `newer-version` for one with a v4 plan.
  The `format` marker stays `proof-of-calm` whatever the product is called, so that old backups keep importing.
- Import of a Proof of Calm file: `readBackup(json)` validates with the zod schema and answers
  `not-recognised` (no format marker), `newer-version` (a schema version above 6) or `invalid-backup`
  (each issue as `path: code`; a file that holds one entry id twice, which no export writes, is
  `entries: duplicate-id`); files at versions 2 to 6 import, the plan of a version 2 to 5 file read through `upgradePlan` (§2.1):
  a version 2 file's with no acknowledgement, a version 3 to 5 file's v3 plan in `en` when one is recorded; `applyImport(current, file, mode, now, list?)` then does "Replace everything"
  or "Add missing entries only" (by `id`; the file's skips and pauses are not merged), as the prototype.
  Either mode is also the way back for an entry row this device set aside as unreadable (ADR-0019
  Readings 2026-11-26): the file's entry under the same id is stored again, and the lines Today and the Log
  show for it end; the set-aside copy stays in `meta.corrupt` until Delete everything.
  Imported rows are stamped `updatedAt = now` (ADR-0019), or one millisecond after the row stored here
  (its `updatedAt`, and its `deletedAt` for a tombstone) when `now` is not later, so that a clock behind
  another tab's never moves a row's stamp back and the write is strictly later, so it wins in sync
  (`stampAfter`; ADR-0021: a later write wins, an equal stamp goes to the higher device id); a replace keeps what it removes as tombstones (`deletedAt = now` for a row
  live here), so that sync deletes those rows rather than bringing them back, and stamps the tombstones it
  keeps as well (their `deletedAt` stays), so that an undo of their delete refuses (§6 "Delete entry");
  with no plan yet, both modes take the file's plan. With no plan but live entries stored (the plan row set aside
  by the quarantine, ADR-0019), a replace, which the import with no plan runs for a backup and a DCA plan page file
  alike, takes the file's plan and adds the missing entries as "Add missing entries only" does (decided 2026-11-26),
  so it tombstones none of them, which no later add could bring back; the file's plan keeps none of its skips for a
  month an entry kept here records, since that skip dates from the file's export and the entry recorded here wins.
  The kept entries read in the file's plan's currency (ADR-0053, Reading of 2026-11-26). The result counts `added`,
  `skipped` (live here already), `deleted` and `taken`: in "Add missing entries only" a deletion on
  this device wins, because a restored row would carry `updatedAt = now` and beat the tombstone in
  sync, so the file never brings back an entry deleted here and counts it as `deleted`. After the id
  check, a `dca` entry of the file is not added for a month that this plan skips or that one of this device's own
  monthly buys (one the file does not hold live) records; it counts as `taken`. So no month is recorded twice,
  and no month is both recorded and skipped; the file's coins of a month open here are all added. An entry both
  sides hold takes no month, at whichever month or kind either side has it. No stored row says which side moved it,
  and Add missing never rewrites one. So it stays as it is here, and the file's monthly buys of its coin for that
  month come in beside it ("Replace everything" takes the file's version). A starting amount belongs to its own
  plan: "Add missing entries only" over a plan adds each `lump` of a file whose plan has another `id` as an `extra`,
  so this plan's own starting amount stays due and its totals do not count the other plan's (decided 2026-12-09);
  with no plan here, or from a backup of this same plan, the lumps come in as they are. A device that imports a
  shorter export
  first, then the whole file, holds what one import of the whole file holds, with four exceptions. It holds more
  for a monthly buy the shorter export brought at another month than the whole file has it. One import counts that
  buy as `taken` when one of this device's own monthly buys records the whole file's month, or this plan skips it;
  Add missing never deletes what the shorter export brought. A device that starts with no plan holds less when the
  shorter export brought a skip for a month the whole file records with a monthly buy. It takes the shorter export's
  plan with that skip, which the whole file lacks. The skip is then this device's own by id, and Add missing never
  changes the plan's skips, so the buy counts as `taken`. It also differs when the shorter export holds an entry the whole
  file lacks, or when the joins pass 20 coins (decided 2026-12-01). The rule holds for a month an exchange
  import filled with several monthly buys of a coin (§3.13 step 5): a monthly buy another device imported
  comes in by importing the exchange file here, under the same id, and sync, if it comes, replaces two-device
  merges. It adds and never deletes, so a
  deleted entry in the file is ignored (`added + skipped + deleted + taken`, plus the counts in `other` below, is the
  count of the file's live entries, the count Settings' file line names; a replace counts each of the file's entries as `added` and the other three as 0,
  except the import with no plan over live entries stored, which counts as "Add missing entries only" does, and
  Settings' line after "Plan imported." names its `deleted` and `taken` entries, each when above 0, as that mode's
  line does). An add that adds nothing
  writes nothing, so it does not count as a change for the backup banner (§3.11). Both modes keep the file's
  entries as written, a sale dated before the purchases that cover it included: §3.7's write check applies to
  writes from this device, and the Portfolio names the units such a sale leaves unmatched.
  "Add missing entries only" over a plan adds nothing from a file whose plan currency (a backup's
  `plan.payCurrency`, a DCA plan page file's `settings.base`, §7) differs from this plan's `payCurrency`
  (decided 2026-10-27): every logged amount is in the pay currency and never converted (§2.1), so adding the
  file's amounts as written would store them in the wrong currency. `applyImport` then returns this device's
  plan and entries unchanged, every count 0, and `refused: { code: 'currency-mismatch', file, plan }` (null
  otherwise); nothing is written, and Settings' import alert names both currencies (`docs/CONTENT-STYLE.md`
  §3). "Replace everything" and the import with no plan take the file's plan with its currency.
  "Add missing entries only" over a plan reads each coin of the file's live entries by its identity (decided
  2026-12-01, ADR-0052's Reading of that day; §3.11). The file's identity for a ticker is the file plan's coin under
  it, else the coin list's (`list`: each catalogue coin's `id` and `geckoId`, which Settings passes), else none; this
  device's is this plan's coin, else the list's. A coin this plan lacks, which the file's plan holds under an id the
  list does not hold for its ticker (Litentry where the list's LIT is Lighter, or a coin off the list), joins this
  plan when every live entry this device holds under that ticker is one of the file's live entries (an entry of this
  device's own reads as the list's coin, so this device then knows the ticker by the list's id, or by no id when the
list does not hold its ticker; the file's entries of that ticker are then added as before): appended with the file's name, id, decimals and colour at a 0 % share, the plan's `updatedAt` stamped after
  the plan as stored (`stampAfter`), and named in `joined`. It joins also when its entries are all here already, so importing the same file
  again repairs an earlier import (each entry found by its id: a backup's, or the `p…` id a DCA plan page purchase
  keeps, §7; a purchase whose id the reader regenerated is, once stored, an entry of this device's own, so a later
  import adds that purchase again under a new id, the duplicate the reader's ids-regenerated note warns of, while the
  file's purchases that kept their ids are found by them; unless this plan lacks the coin and the list holds that
  ticker under another id, which leaves the file's entries under it out as `other`). A coin known on both sides under different ids is left out: the file's live
  entries for it are not added, whether or not they are here, and count in `other: { coin, count }[]`, and the rest
  of the file imports. Any other coin imports as before, a coin the file reads by no id included. With no `list`, no
  coin joins. A join past 20 coins (the most `PlanSchema` holds) applies nothing in the same way and returns
  `refused: { code: 'too-many-coins', coins, max }` (the plan's coins after the join, 20). Settings writes the plan
  with the entries when a coin joins, from a backup and a DCA plan page file alike. "Replace everything" and the
  import with no plan take the file's plan as before and return `joined` and `other` empty.
  An import in either mode, with or without a plan, that would leave more than `MAX_ENTRIES` live entries
  (§9; the backup schema's cap) applies nothing in the same way and returns `refused: { code: 'too-many-entries',
  entries, file, max }` (the live entries after it, the file's live entries, the cap); with no plan the result
  carries the file's plan, and nothing is written either way, so that the next export of
  whatever an import leaves reads back. A backup holds at most the cap, so only "Add missing entries only" over a
  plan, or a DCA plan page file (§7, whose import goes through `applyImport`), can reach it.
  Settings reads no file over `IMPORT_MAX_BYTES` (§9): it checks the size before reading the text and names the refusal in the same alert.
  Last, `applyImport` reads every entry it would return with `EntrySchema` (decided 2026-11-09, so that no
  entry reaches a row that its own build, or the one before it, cannot read): one that fails applies nothing in
  the same way and returns `refused: { code: 'invalid-entries', ids }` (the failing entries' ids), and the
  import alert counts them. A DCA plan page file is read the same way in `importPrototype` (§7), whose
  `invalid-entries` error stores nothing and shows the prototype file's alert.
- The record page's record file (decided 2026-12-09; `pageBackup({ purchases, country, coins, now })` in
  `packages/core/src/export/page-file.ts`): the purchases of the page's record (§3.11) as a backup, written through
  `exportBackup` and `writtenBackup`, so the app restores them with either import mode and a build before this one
  imports it (no move, no `held` entry and no acknowledgement: version 2). It keeps the backup's file name,
  `proof-of-calm-backup-YYYY-MM-DD.json`. Each purchase with units is one entry: its amount is `paid` less the fee,
  the fee kept apart, the units as stored; `one-tap` when estimated (the Log marks it as an estimate), `import-csv`
  with the exchange as its venue when read from a file, `manual` otherwise; `note` empty, `createdAt` and `updatedAt`
  the file's `now`. A purchase without units (a day without a reference close) is left out and counted in `leftOut`,
  which the page shows, as is one no entry can hold (`EntrySchema` refuses it, as a fee equal to `paid` would) and a
  second purchase under an id the file holds. The plan is an ended EUR plan: `firstBuy` is the earliest held
  purchase's date and `buyDay` its day of the month (28 at most); `lastBuy` and `endedBuyingOn` are both the latest
  held purchase's date (a purchase left out does not count), so the Plan screen's "Buying ended on" date comes after
  every purchase the file holds, and `lastBuy` equals the end as End buying today sets it, so Today lists no month
  after it; `monthlyAmount` 0, so it has no monthly slot, nothing is due or missed between those dates or after them
  and Today asks for nothing; the first day's purchases are `lump` and `startingAmount` is their sum, rounded up to the
  cent so it is above 0; every later purchase is `extra`. Its coins are the first 20 bought, in date order (a plan holds at most 20, §2.1);
  the others live in entries only. The split is equal, by the largest-remainder split at four decimals (§3.4);
  `country` and `countryRuleVersion` are the page's country and the rules version it showed, with its holding rule;
  no acknowledgement, `why` empty, `templateId` null, no sell window. It refuses a record with no purchase it holds
  (`no-purchases`) or with a coin the given list lacks (`unknown-coin`). The plan's id is the import id (D11) of
  `poc-page-1|plan|<now>`. What today's app shows for a record restored from the file, a plan the person never set:
  the Log labels the first day's purchases "Starting amount" and the later ones "Extra buy"; the Plan screen says the
  plan buys until the latest purchase's date, then "{starting} to start, then {monthly} a month on day {buyDay}:
  {split}." with a monthly amount of 0 and the equal split the person never set, and "Buying ended on" that date;
  Settings' coins tab shows the split for editing. No screen compares holdings with the split: Today's "Planned split"
  chips show only beside a buy that `actionsNow` returns, which an ended plan has none of, and Portfolio's allocation
  is by value or by amount invested, never by the plan's split. The new app's record may have no plan: such a file opens
  as one without (ADR-0072 item 7; planned: M4).
- Import of an exchange's export (decided 2026-11-13, ADR-0056): `readExchangeFile(text)` recognises the
  file and reads it into `{ exchange, rows, first, last, movements, leftOut, cancelled }`, or refuses it with an
  `ExchangeFileError`. It reads Kraken's ledger and Trade Republic's transaction export (the next item names how
  it recognises the second). "Text starting with `PK\^C\^D` is `zip`; a
  header with ordertxid and pair is `kraken-trades`; a header whose names, a last empty one dropped, are all
  among the ledger's (txid, refid, time, type, subtype, aclass, subclass, asset, wallet, amount, fee, balance,
  amountusd) is a Kraken ledger, which is `missing-columns`, naming each, when it lacks txid, refid, time,
  type, asset, amount or fee; a ledger with no data row is `no-rows`; anything else is `not-recognised`." K8
  holds the headers that end in an empty name (a trailing comma) and that add amountusd. The text is split
  by `csvRows` as RFC 4180 reads it (LF, CRLF or CR line ends; a leading byte-order mark dropped). "A blank
  line (one empty cell, or every cell empty) is not a row: the reader skips it, it counts nowhere, and a
  ledger with only blank lines after its header is `no-rows`." A later row keeps its line in the file. "The
  reader reads txid, refid, time, type, subtype, asset, amount and fee by header name, in any order, and never
  reads aclass, subclass, wallet, balance or amountusd." "A time `YYYY-MM-DD HH:MM:SS(.f)` reads as that UTC instant with `Z`; a movement's `at` is its
  coin row's." "Numbers are normalised with `parseDecimal`; a negative zero reads as 0; a fee is its absolute
  value." "A row with an empty txid is a transaction Kraken did not complete (K8): it is dropped, counts in
  rows and in first and last like an identical repeat, and leaves the other rows of its refid as they are."
  Any other txid, and a refid or type, that is empty or outside printable ASCII is unreadable. "A row with an
  unreadable required cell leaves its refid's rows out whole, named by line and column." "A txid twice with
  the same cells keeps one; with different cells, both refids are left out." "Legacy codes normalise as K1,
  K6 or K8 list them (XXBT and XBT to BTC, XETH to ETH, XXDG and XDG to DOGE, ZEUR to EUR, …), each cited
  beside its line." "Fiat is every code K8 lists as fiat (EUR, USD, GBP, CHF, CAD, JPY and AUD among them),
  after normalisation." These are the plain codes of K8's Z-prefixed fiat codes and each government currency
  (ISO 4217) in K8's quote assets, AED first among them; the stablecoins there (USDT, USDC, DAI, PYUSD, …)
  stay coins. "A code ending in one of K8's staked suffixes loses the longest one it ends in,
  then any other dot suffix is cut at the dot, then the legacy map applies; every such code is a balance
  within Kraken, whose rewards are named under the coin before the suffix." K8's staked suffixes are .CORE,
  .HOLD, .INK, .M, .P, .S, 03.S, 04.S, 07.S, 14.S, 21.S and 28.S, so DOT28.S is DOT; .F (K6) and any other
  dot suffix are cut at the dot. ETH2.S is ETH2, as K8 reads it. After the legacy map, a Kraken code that
  names a catalogue coin under another ticker reads as that coin only where CoinGecko's `coin_id` for the
  Kraken market is the catalogue's coin (ADR-0052; its Kraken tickers of 2026-11-30): LIGHTER is LIT, LUNA
  is LUNC and APENFT is NFT. Kraken's own LIT is another coin, so it reads as `Kraken LIT`, never as the
  list's LIT; Trade Republic's symbols keep their codes. The map changes no stored id: a movement's key keeps
  Kraken's own code (`poc-csv-1|kraken|<refid>|LUNA|in`). A coin's identity is its CoinGecko id in the plan:
  a plan takes a movement under the list's ticker only when the coin list holds that ticker under the plan
  coin's id or does not hold it at all, else, for LIGHTER, LUNA and APENFT, under Kraken's own code when the
  plan holds that code (one the prototype import made from Kraken's ticker) as the coin the code names (the
  list's id, `terra-luna` for LUNA) or under the code in lower case (`luna`, the id the DCA plan page and its
  reader give a ticker named with none, §7), so such a plan keeps its earlier import and its later
  purchases; under any other id (CoinGecko's Terra, `terra-luna-2`) the code's rows are `not-in-plan`, and
  its withdrawals match no move and ask for none. An entry an earlier import stored under such a coin keeps
  it, counts as imported, and the Log deletes it. Any other movement is `not-in-plan`. So LIGHTER lands in a
  plan's LIT only when that LIT is the list's Lighter, and stays out of one whose LIT is Litentry, with any
  other exchange's LIT; Kraken's LIT never lands in a plan's LIT. A withdrawal matches a move by the same
  coin; one of a ticker, or Kraken's own code, that the plan holds as another coin matches none and asks for
  none: it is `not-in-plan`, counted with that ticker's other rows, since a move under the ticker would be
  the plan's coin. The shell passes the coin
  list (`ImportContext.list`, retired coins included); without it, the plan reads a ticker as its own coin
  under it.
  "The bonus rows K1 documents are receipts for a coin; staking, and earn with the reward subtype, are rewards; other earn subtypes, transfer, suffixed and KFEE rows are within Kraken; a deposit or withdrawal
  is cash for fiat and a coin deposit or withdrawal for a coin; every other type is other." A bonus in fiat
  is cash, since an entry's coin is never a currency. "Each type and
  subtype word comes from K1 or K6, cited beside it." (The K keys name the sources
  ADR-0056 cites: Kraken's help pages and API, and a third-party parser.) "Rows pair by refid. A trade, or a spend with a
  receive, of one fiat leg and one coin leg is a purchase when the coin leg is positive and a sale when it is
  negative; two coin legs are a conversion; two fiat legs are cash; any other number of legs is unpaired." A
  coin leg of 0 is unpaired. "A purchase's units are the coin amount less a fee in the coin, a sale's the
  coin amount plus it; units over 10 decimals are cut toward zero and flagged." A trade or folded receipt whose
  units are not above 0 after the cut is `unreadable`, column amount, since an entry of 0 units would make the
  write refuse the whole file. "A purchase's amount is the
  fiat amount less v, a sale's the fiat amount plus v, and the fee is the fiat fee plus v, where v is the coin
  fee × fiat amount ÷ coin amount, half-even at the currency's minor unit (`MINOR_UNITS`); a currency outside
  `MINOR_UNITS` keeps its raw figures, since the plan leaves it out." A trade whose amount so worked out is not
  above 0 (a fee-only buy, a fiat leg below the coin fee's share, a sale for nothing) is `unreadable`, column
  amount, for the same reason: `EntrySchema` refuses such an amount. So a movement's amount and fee follow
  §2.2's rule. A movement carries its key (`poc-csv-1|kraken|<refid>|<COIN>|<in|out>`, COIN the normalised
  code, so XXBT and BTC give one key), its lines (the header is line 1), `at`, its role (`purchase`, `sale`
  or `receipt`, the bonus's units at no cost), the coin, the units with `unitsCut`, the currency, amount and
  fee (null for a receipt) and `feeInCoin`. Decided 2026-11-13 (ADR-0056, Corrections): the receipts of one
  refid and coin fold into one movement, every line kept and sorted, `at` the earliest row's, its units the
  sum of |amount − fee|, cut and flagged after the sum; a receipt of the coin its refid's purchase bought is
  `unpaired`, named by its line, and the purchase keeps the key. A left-out row carries its reason (`reward`,
  `coin-deposit`, `coin-withdrawal`, `cash`, `benefit`, `within`, `conversion`, `cancelled` (Trade Republic's
  trade and its cancellation, one row with both lines), `unpaired`, `unpaired-sale` (Trade Republic's lone
  SELL_CANCELLED), `unreadable` or `other`),
  its lines, its time (the earliest of its rows'), and for a row left out for its type its coin and units
  (|amount − fee|), for an unreadable refid the column and no time. "No refusal, left-out row or thrown error holds a cell's text."
  No raw row, txid, refid or balance is stored. The import's preview shows in Settings (`docs/CONTENT-STYLE.md` §3
  row `Import an exchange's file`); the Log's review is planned (M2).
- Trade Republic's reader (decided 2026-11-13, ADR-0056, Corrections; the evidence in
  `docs/research/csv-import-exchanges.md` §5): `readTradeRepublic(header, data)` gives the same file as Kraken's,
  `exchange` `trade-republic`. It indexes only `TR_READ` (datetime, category, type, asset_class, symbol, shares,
  amount, fee, tax, currency, transaction_id), never a name, description, IBAN, counterparty, price or `date`.
  `datetime` is ISO UTC with `Z` and 0 to 6 fraction digits; numbers are an optional `-`, digits and an optional
  `.digits`, an empty fee or tax 0. A crypto TRADING BUY (shares above 0, amount below) is a purchase and a SELL
  (shares below 0, amount above) a sale: units |shares| cut to 10 decimals and flagged, amount |amount|, fee |fee|,
  the fee outside the amount; Saveback and round-up executions are such buys. A BUY_CANCELLED (SELL_CANCELLED)
  pairs one-to-one with the latest earlier unpaired BUY (SELL) of its coin with equal |shares| and |amount|, and
  both go out together as `cancelled`; with no such row the cancellation alone goes out `unpaired` (a
  BUY_CANCELLED) or `unpaired-sale` (a SELL_CANCELLED) (decided 2026-11-14, so the preview names each cause apart
  and the side it found no trade of). FREE_RECEIPT is a `coin-deposit` (staking
  and coins sent in alike), FREE_DELIVERY a `coin-withdrawal`; a trade, receipt or delivery whose shares cut to 0
  units is `unreadable` in shares. MIGRATION rows group by the instant `datetime` names (however many fraction
  digits) and by coin: each coin whose rows there sum to 0 is `within`; when exactly two coins are left at that
  instant, one summing below 0 and one above, their rows are one `conversion` (a token swap); any other MIGRATION
  row is `unreadable`, column type. CASH BENEFITS_SAVEBACK is `benefit`, any
  other CASH row `cash`, any other row `other`. The other buys (decided 2026-12-09, for the record page's file
  read below): `otherBuys` counts the rows rule 4 keeps (grouped by transaction_id, else by line; a row made
  `unreadable` is not counted) whose category is TRADING, type BUY and asset_class neither CRYPTO nor empty (a fund,
  a share); each stays `other`, and Kraken's reader leaves the count absent. A symbol is a ticker of 2 to 10 capital letters or digits (XBT is
  BTC). A repeated transaction_id keeps one row when its read cells match and leaves both `unreadable` when they
  differ; no rule reads row order. The key is `poc-csv-1|trade-republic|<transaction_id>|<COIN>|<in|out>`.
  The reader also returns each paired trade in `cancelled` under the key it would have had (a left-out row holds
  no key), so the plan can name one an earlier import stored (step 1 below); Kraken's reader returns none
  (decided 2026-11-14, ADR-0056, Corrections). Recognition (decided 2026-11-13): after
  the `zip` and `kraken-trades` checks, a header holding transaction_id, asset_class and category (a last empty
  name dropped) is Trade Republic's, before any Kraken test. A name outside `TR_COLUMNS` refuses it as
  `unknown-columns` with `exchange` `trade-republic`: the names matching `^[a-z_]{1,40}$` are listed, every other
  name only counted (`others`), so no free text in a header reaches the screen; else a missing `TR_READ` column
  is `missing-columns`, no data row `no-rows`, both with `exchange` `trade-republic` (Kraken's carry `kraken`).
  The screen names the file's exchange from `exchange`: the file line, the venue field's default (`Trade
  Republic`, or the latest entry's spelling of it), the left-out lines that name the exchange, and the refusals
  (`docs/CONTENT-STYLE.md` §3 row `Import an exchange's file`). `benefit` rows are listed as left out; the coins
  bought with a benefit are plain purchases.
- Meeting the Log (decided 2026-11-13, ADR-0056): `planExchangeImport(file, stored, choices, context)` turns
  the reader's movements into the entries an import would add and names everything it leaves out; it writes
  nothing. The shell passes `today`, `now`, `idOf` (the id of a key, below) and `dateOf`: "The shell dates
  each instant in the device's zone, `dateOf = (at) => todayIn(epochMs(at), clock.timeZone)`; the core never
  dates an instant." "A purchase or sale paid in another currency than the plan's is left out, counted per
  currency, and never converted (ADR-0053)." A receipt at 0 imports whatever the file's currency; when no
  purchase or sale is in the plan's currency, the plan names the file's currencies. "A coin outside the plan
  is left out and named with the fix", with its units; the preview gives the fix, adding the coin in Coins &
  split, only for a coin in the list (`OFFERED`, ADR-0052), and follows a coin outside it with the rule the
  list follows. A date group is all of a coin's purchases (or sales,
  or receipts) on one local date. "Each step works on the rows the earlier steps left":
  1. "An imported row's id is derived from its key (D11): a live id is `imported earlier` and a tombstoned
     one `deleted on this device`; neither is added." (D11 is ADR-0056's id rule: a hash of the movement's key, which the shell's `idOf` gives, so
     the same row has the same id on every device and in every later export.) The purchases of a plan coin
     left out here stay known to step 2, by local date, so a later import sums them as the first one did.
     Decided 2026-11-14 (ADR-0056, Corrections): "A trade a cancellation in the file pairs, whose id is a
     live entry, is named: delete it in the Log." "A receipt imported earlier whose live entry holds fewer
     units than the file now gives its key is named with both figures: change its units in the Log." Both
     units are compared rounded half-even at the places the preview shows (below), the places the Log's form
     takes, so typing the figure named ends the line. The line also names the date the file now gives the
     receipt when the entry holds another (an earlier export cut through its rows): change both. A receipt
     whose units in the Log equal the file's at the coin's shown places is not named, whatever date the file
     gives it, so one that grows only below those places is not named either (a Kraken bonus of
     0.0000000040 BTC on 1 Dec and 0.00005 BTC on 3 Dec, the 3 Dec row exported first): a line naming two
     equal figures would read as no change, so the Log keeps the earlier import's date and units for it. A
     named monthly buy carries its coin's one-tap estimates for its month that are tombstoned or that this
     import replaces when the Log once this import is applied (its entries added and the estimates it
     replaces tombstoned) and the named entries deleted leaves that month no monthly buy but imported ones
     that come to less than half the largest of those estimates, none at all included, and the line says
     deleting it leaves the month without its
     estimate, to record again if bought: the import never un-tombstones. The line is written for an earlier
     import's buy that replaced the month's estimate and that this file cancels: one import of the whole
     file keeps that estimate live (step 5's gate). A tombstone does not record who made it, so an estimate
     the person deleted or cleared by hand (the Log's delete or its row edit) counts too, among those named
     and in the largest; the line can then show where one import of the whole file keeps no estimate live,
     or where it keeps live one the person cleared. The line stays true in every such state, since deleting
     the named entry leaves the month without a live estimate this import cannot bring back, and it errs
     only toward showing. Once the person makes the named changes, the live Log equals one import's of the
     whole file, except that an estimate the line names can be tombstoned where one import keeps it live,
     and each receipt left unnamed that way keeps the earlier import's date and units. It differs too where
     an estimate an earlier import replaced stays tombstoned while, once the named changes are made, its
     month keeps a live estimate or a hand-recorded monthly buy of its coin: one import of the whole file
     can keep that estimate live there, beside a tap recorded between the imports (as a JSON import brings
     one), and no line names it, since the month is not left without a monthly buy. Step 1 only compares
     and names: it tombstones and changes nothing.
  2. "Hand-recorded entries (source `manual`, `import-prototype` or `import-json`; `held` entries and moves
     claim nothing) and a live one-tap `lump`, in `compareEntries` order, claim unclaimed dates", monthly
     buys first (decided
     2026-11-14, ADR-0056, Corrections): "A live hand monthly buy of C for S orders C's purchase dates whose
     month (step 6) is S by nearness to its own date when that date's month is S, else to S's due date, the
     earlier on a tie. It takes the nearest, then each next date while that brings the summed amount nearer
     its own amount. Dates of this file whose movements are stored already (live or tombstoned) take their
     place in that order and sum, but are never claimed. A monthly buy whose month has no purchase date of C
     in the file, stored or not, and every other hand purchase or sale, claims the nearest date of its role
     within 3 days of its own date", the earlier date on a tie; each date is claimed once. Rule G (decided
     2026-11-15, ADR-0056, Corrections): "A live `lump` of C, hand or one-tap, claims after the hand monthly
     buys: it orders C's purchase dates within 3 days of its own date whose amount a (all the file's
     purchases of C on it, stored ones included) is as near its amount A as C's monthly part p or nearer, as
     a ratio (a x a at least A x p when A is above p, at most when A is below p),
     by nearness to its date, the earlier on a tie, and takes the nearest, then each next while that brings
     the summed amount nearer A. Dates stored already take their place in that order and sum but are never
     claimed." A date another entry claimed before it is out of its walk. A `lump` whose amount equals p
     claims as rule R did: the nearest unclaimed purchase date of C within 3 days of its date, the earlier
     on a tie, one date (decided 2026-11-15, ADR-0056, Corrections, #227: a walk at p passes every date,
     so part of a file could stop it at a stored date and store a date the whole file's lump claims). The order (decided 2026-11-15):
     the monthly buys that walk their month go first; then the hand monthly buys whose month has no purchase
     date, in `compareEntries` order; then each `lump` and every other hand purchase or sale, in
     `compareEntries` order. So every hand monthly buy claims before any lump, and a lump keeps its place
     among extra buys and sales (an August buy of 400 typed 2 Sep with no August date claims 2 Sep before a
     lump of 1 Sep, which takes 4 Sep: 1,700 against 1,600). A starting amount tapped on a
     later buy day no longer takes that day's monthly buy, and one bought in pieces on days near it is
     recorded whole (W1: 500 on 3 Sep and 4 Sep, 1,400), except by a `lump` at its coin's monthly part, which
     claims one date: tapped within 3 days of a later buy date it takes that month's purchase (P6 with a
     starting amount of 100, its part, tapped 2 Sep or 5 Sep: 400 against 500), and
     its pieces on other days are imported beside it (35 on 3 Sep and 4 Sep beside a lump of
     70, BTC's part: 105 against 70). Four prices stand in one import: (a) a purchase of C
     of at least the square root of A x p and below (A + p) / 2 within 3 days of a live lump's date counts
     as starting money (P6 tapped 2 Sep beside a 400 EUR catch-up bought that day: 1,300 against 1,800;
     from (A + p) / 2 up a 600 EUR catch-up gives 1,300 against 2,000); (b) a starting amount below the
     monthly part bought on a buy day is imported with that day's buy (500 against 450); (c) a late
     starting purchase more than 3 days from the lump's date is imported beside it, with no line: dated more
     than 15 days after the first buy day, it is a monthly buy (file L: 2,400 on 128
     of the 135 tap days; one of W1's pieces with the lump on 31 Aug: 1,900; both against 1,400); (d) claims are per date: a starting purchase on a buy day's date takes that
     day's buy with it (1,300 against 1,400), as Kai's date requires. A one-tap `lump` that claims its
     own starting purchase keeps its estimated units, and no line asks for a change (rule R: 0.01219512 BTC
     against the file's 0.0125); a `lump` at its coin's monthly part that claims a monthly buy is asked to change
     only when the starting line has a "change" candidate (below, "Lines that ask for a change"), which names
     the date to change it to and the file's purchases on it (P6 at 100 with file M, 100 EUR of BTC on the 2nd
     of July to November, tapped 2 Sep or 5 Sep: change it to 2 Jul, one purchase of 100 EUR and 0.00125 BTC);
     when that rule finds no one date, no line asks for a change and the 400 stands (BTC and ETH at 50 EUR
     each bought on the 2nd and the 3rd; file M without July). `packages/core/src/import/exchange/plan-claims.test.ts`
     pins all three and that lump's 400 against 500. A monthly buy whose
     walk takes only stored dates claims nothing (decided 2026-11-14): part of a file can claim a date that
     the whole file walks past, so a fallback on claiming nothing stored in two imports a date that one import
     leaves out. A date's amount is all the file's purchases of C on it, fees
     excluded (§2.2). A claimed date is `looks recorded already`: left out and named with every date the
     entry claimed, both figures and the entry's venue. The amount is the entry's own, never the plan's.
     A claim costs the file its dates even under half of the entry: Hugo's 5.47 on 3 Apr against his hand
     monthly buy of 70 at Kraken stays out, and the item asks for no delete ("Lines that ask for a change").
     Amounts are positive and part of an export keeps the whole file's order, so an import of part of it
     stores no date that the whole file's import claims, but one exception: an export that cuts inside a
     purchase date of C within 3 days of a live `lump` of C whose amount is not C's monthly part, whichever
     side (it ends inside the date, begins inside it, or both), can change the Log (W2). The shorter
     export, then the whole file, leaves the Log one import leaves, plus the purchases the shorter export
     stored of the purchase dates hand entries, or live one-tap `lump`s, claim in one import (with the
     one-tap estimates whose months' imported buys then reach half; a hand sale claims sales only, never a date's purchases, #228),
     plus the sales one import leaves out that either import then stores because those purchases, dated
     on or before them, count in their cover (step 4: 0.007 BTC of 1 Apr 2026, stored, covers a sale of
     0.44328 on 11 Aug that one import leaves out at 0.43651, while a one-tap lump claims 1 Apr), less
     the purchases of the dates a hand entry, or a live one-tap `lump`, that falls back to its nearest
     date (an extra buy, a monthly buy whose month has no date, a `lump` at its coin's monthly part, hand
     or one-tap) claims in the second import instead
     (with those dates' estimates left live; a part of 500, a lump of 1,000 on 3 Sep and a lump of 500 on
     4 Sep: 3,100 against 3,500). Below the part each doubled date is a date the whole file's lump walks
     that the shorter export stored while its lump claimed the cut date's part or stopped its walk at
     that part, every date it claimed nearer its date than the cut date, or as near and earlier (2,550
     against 2,450; 91 against 87.50 when 1 Apr's 49 stops a lump of 35 at 2 Apr's 10.50 and 3 Apr's 3.50
     is stored; 2,450 either way when that date lies after the export's end). Above the part each doubled
     date is the cut date, its stored part under the square root of A x p (300 + 700 on 3 Sep: 1,700
     against 1,400), or such a date, as when the cut date's part fails the ratio of the first of two live
     lumps of the coin and the other meets it: with one-tap lumps of 173.50 and 90 EUR of ETH on 1 Oct
     2026, ETH's part 30, and 9 and 72 EUR bought on 1 Oct and 54 on 2 Oct, an export that begins at 1
     Oct's 72 leaves that part to the lump of 90 (72 x 72 is under 173.50 x 30), so 2 Oct's 54 is stored
     (317.50 against 263.50); with a hand lump of 1,000 and a one-tap lump of 280 of BTC on 2 Jun, BTC's
     part 70, and 28, 112 and 140 bought on 31 May, 314 on 1 Jun, 162.50 on 2 Jun and 175.50 on 4 Jun, an
     export that begins at 31 May's 112 stores 31 May's 252 (252 x 252 is under 1,000 x 70), which stops
     the lump of 280 before 4 Jun, so 4 Jun's 175.50 is stored too (1,707.50 against 1,280). The lump's
     own walk claims what it
     claims in one import. No cut at a date boundary changes anything. The property
     `packages/core/src/import/exchange/plan-lump-cut.property.test.ts` checks this condition on every
     such cut, and `plan-remedy-start.test.ts` pins each case. The 3
     days are `IMPORT_TYPED_DAYS` (§9). Decided 2026-11-13 (ADR-0056, Corrections): "Every step that leaves
     a purchase out runs before any step that stores one: no purchase a hand entry records is stored, and
     none dated on or before a `held` entry of its coin is stored without the person's answer, whether the
     file comes at once or a shorter export comes first." (D2 is the order of this list.)
  3. The starting amount (decided 2026-11-14, ADR-0056, Corrections): "In a plan with a starting amount
     above 0, or for a coin with a live `lump`, C's purchases dated on or before `firstBuy` + 15 days that
     step 2 left are left out and named, however long before `firstBuy` they are: the file cannot tell the
     starting amount from them." A `lump`, hand or one-tap, claims in step 2 within 3 days of its date by
     rule G's walk over the dates as near its amount as the coin's monthly part, as a ratio (at the part, the
     nearest date alone, step 2); a one-tap
     `lump` is never replaced (rule R, decided 2026-11-14, ADR-0056, Corrections). The line names the last date reached and that it is
     `IMPORT_MATCH_DAYS` (§9) days after the first buy day, each purchase left out with its units,
     amount and date in date order (the latest five past five, then how many came earlier), and what the Log
     holds per coin of those purchases: each live `lump` of those coins with its units, amount and date in
     `compareEntries` order, a one-tap one marked estimated, their date said once when they share it, then,
     in a second sentence, each of those coins with no live `lump` as holding no starting amount; while no
     `lump` of any coin is live, that the Log holds no starting amount. A coin's units share their places
     across the line, purchases and lumps together. A `lump` of another coin is not listed: it says nothing
     of the named coins' starting amount, so while one is live the sentence names the coins' part (or parts)
     of the starting amount the listed lumps hold. The line asks for one change only, the one
     `importRemedies` finds (below, "Lines that ask for a change"): "If you bought your whole starting amount
     on {date}, change its date, cost, and units in the Log to the file's", or "record it in the Log with
     the file's date, cost, and units" (the starting-amount sheet takes every coin's part in one save),
     then choose the file again; never to record a purchase as an extra buy, which would count it twice.
     When a coin of the change has two or more purchases on that date, the line ends with their totals,
     "The file's purchases on {date} add up to {totals}" (each coin of the change, units for cost), and the
     instruction reads "change it in the Log to that date and those totals" or "record it in the Log with
     that date and those totals": typing one purchase's figures left the others out (600 and 400 on
     10 Jun: 1,100 against 1,500). The
     purchases of that date always show: older than the latest five, they take the earliest ones' places
     and the list ends with how many more. Choosing per purchase waits for M4's rework, which decides
     whether it stays.
  4. The coins the person added (decided 2026-11-14, ADR-0056, Corrections): "Each live hand `held` entry of
     C guards C's purchase dates on or before its date that hold a purchase of at most its units, unless its
     cost is 0, and C's receipt dates on or before its date that hold a receipt of at most its units,
     whatever its cost. The dates any such entry guards are `may be the coins you added`, one answer for
     all. A `held` entry an exchange import added guards nothing." A cost of `'0'` is a stated "paid
     nothing", so no purchase is those coins; an unknown cost guards. The test is per movement: on a guarded
     date, a purchase of more units than every entry goes on to steps 5 and 6, as in a file without the
     other, so the answer never depends on the rows beside it. Left out unless the person ticks `Add these
     transactions too`; ticked, they go on to steps 5 and 6, so an estimate whose month has no other
     purchase stays an estimate until the person ticks. The line names the entry that guards one, or, when
     more than one does, every such entry in `compareEntries` order (units, date, venue), each transaction
     dated on or before one of them.
     This narrows step 2's holding to the purchases and receipts an entry guards.
     The sales either guard reaches (decided 2026-11-23, ADR-0056, Corrections; `saleGuard` in
     `packages/core/src/import/exchange/plan-guards.ts`): "A sale of C that step 2 left is left out and
     named when a guard reaches it and its cover is short. Step 3 reaches it when it is dated on or before
     `firstBuy` + `IMPORT_MATCH_DAYS`, in a plan with a starting amount above 0 or for a coin with a live
     `lump`; step 4 reaches it when a live hand `held` entry of C is dated on or after it. Its cover is the
     units of C dated on or before its date in live entries of kind `dca`, `extra`, `lump` or `held` whose
     source is not `import-csv` (one-tap monthly estimates aside); in live entries whose id is one of this
     file's; in this file's purchases and receipts that steps 2 to 4 left; and in live entries other imports
     stored, dated before F, C's earliest purchase or receipt that steps 3 and 4 leave out of this file
     (step 4's only unticked), or all of them when they leave out none. Sales never count." Each sale is
     decided alone, against its coin's cover up to its date, worked out once per coin; short is
     `compare(cover, units) < 0`, and the starting reach is named when both reach it; both reaches stay
     by date. The left-out item (`uncovered`, in date order) names the sale, its reach (the cut-off, or the earliest
     such `held` entry in `compareEntries` order) and that by the sale's date the purchases this file
     imports and the person's own entries, monthly estimates aside, hold less of C; that is true under any
     cover, since both are part of it. The held line counts the sales ticking the box adds back
     (`held.sales`). The reasons: the guards leave out purchases a sale may have sold, and the sale stored
     alone would leave the Log holding less of C than the person sold, or a balance below zero once the
     purchases are recorded. A sale takes the earliest units first (§3.7), so a sale whose left-out history
     comes first goes with it, and a gift that guards nothing no longer strands a sale another export
     covers. The whole Log as cover would store a sale silently when Trade Republic's buys, interleaved with
     the left-out history, come first (0.5 BTC shown where the person holds 1.1); and "nothing left out
     before the sale" would break yearly exports (0.35 against 0.23 BTC). The costs, stated: a guard that
     leaves out none of the purchases that covered the sale stores it, so a Coins added entry of 0.4 BTC on
     10 Nov 2026 over a file of 1 BTC bought on 1 Feb 2025 and 0.6 sold on 1 Sep 2025 shows 0.8 BTC where
     the person holds 0.4. Each sale is decided alone, not first in first out, since ticking the box would
     then take a sale away: unticked, 0.1 BTC with 0.3 unmatched; a hand sale between two files leaves
     −0.0049. Coins another import bought before the left-out history count: Trade Republic's 0.7 bought
     on 31 Jan 2025, imported first, covers the 0.6 sale, so the sale is stored and the Log shows 0.5 where
     the person holds 1.1; bought on 1 Feb or later, they do not count, the sale stays out and the Log
     shows 1.1. A shorter export of the file can store a sale one import of the whole file leaves out,
     before or after the whole file (step 5's one exception): a window holding only the sale, after the
     other file, gives 0.5; a window from 11 Dec 2025 holds the later of the file's two left-out ETH
     purchases, 13 Dec's, so it counts another import's Coins added entry of 0.50046 ETH on 11 Dec and
     stores a sale of 0.50046 on 6 Mar 2026 that the whole file, buying ETH on 10 Dec, leaves out (0 ETH
     against 0.50046); a prefix to 9 Mar 2026 whose hand extra buy of 10 Mar claims 8 Mar's purchase,
     which the whole file leaves out since the buy claims 11 Mar's there, counts Trade Republic's 0.01
     BTC of 8 Mar for a sale of 0.01 on 9 Mar (0.001 BTC against 0.011); and, unticked, Kraken's file
     from 1 Sep 2026, as a date range or a window, counts Trade Republic's 0.003 BTC of 5 Aug for a sale
     of 0.0124 on 10 Oct that the whole file leaves out, since a Coins added entry guards its buys from 2
     Aug (0.00604512 BTC against 0.01844512). Ticked, the purchases a Coins added entry guards set no F,
     so only step 3's left-out purchases can make the difference. It ends once the left-out purchases are
     in the Log: a hand lump of 1,823 EUR for 10 and 13 Dec's 0.55843 ETH leaves 0.55843 either way. A
     one-tap `lump` counts at its own units, whatever step 2 claims for it, so its part of the cover is
     the same in one import and in every part of a file: a sale of the file's units of a purchase the
     lump records stays out while the estimate is smaller (0.0125 BTC sold against 0.01219512 tapped at
     €82,000; changing the lump's units in the Log to the file's and choosing the file again imports it),
     and one up to an estimate above them is stored (0.0128 BTC against 0.01282051 tapped at €78,000).
     Counting what it claims would follow the claim, which part of a file moves: a prefix without 4 Dec
     2025's 0.16378 ETH makes a one-tap lump of 30 EUR, ETH's part, claim 5 Dec's 0.55623 instead, and
     two imports would store two sales (0.49880 and 0.41170 ETH) that one import leaves out; a date range
     that holds the sale but not the claimed purchase holds no claim, so two ranges would leave out a
     sale one import stores (0.01544512 BTC against 0.00304512); and a lump at its coin's part claims its
     nearest date whatever it holds (a €30 tap would count 2.60347 ETH). What stays out: a sale dated
     after the reach of purchases step 3 left out is stored as before
     (0 BTC in the Log where those purchases held more), and the starting line is its fix; a sale left out
     is in no tax-year file until it is imported; choosing per purchase waits for M4's rework.
  5. The monthly buys (decided 2026-11-14, ADR-0056, Corrections): "Every purchase date of C whose month
     is S, left by steps 2 to 4, is a monthly buy for S when C's share is above 0 and S is neither skipped
     nor paused, or when the Log holds a one-tap estimate of C for S, live or tombstoned. C's live estimates
     for S are tombstoned when this import adds a monthly buy of C for S and the imported buys of C for S
     reach half the largest of them (the half gate, decided 2026-11-23, ADR-0056, Corrections). Every entry
     added for C and S takes the note of C's first estimate for S, live or tombstoned, in `compareEntries`
     order, else none. Every other purchase is an extra buy." The imported buys are the sum of `amount`, fees
     excluded, over the live `import-csv` monthly buys of C for S from any file and this import's, but a live
     one this file names for deletion as cancelled (step 1), so an export in parts ends as the whole: `F + F >=
     largest` replaces, a tie included; under half, the estimates stay live beside the buys, which are still
     added as monthly buys, and the preview says "Keeps" (`kept`, one item per estimate with what the
     imported buys come to). No venue is read, so Bought as planned at 600 and Trade Republic's file of 2,
     1.37 in its month, keeps the estimate (604.11 in all), and a later Kraken file of 200 for that month
     replaces it (201.37). The estimates are tombstoned only when the file adds a monthly buy of C for S, so
     an extra buy of a coin at 0 % or of a skipped or paused month without an estimate replaces none. A
     per-month answer to an estimate kept (cut it to what was bought) waits for M4's rework. Each entry
     takes the import's venue, whatever venue the estimates carried. No stored entry other than an estimate
     decides a kind: a month done by another coin, another exchange or a hand entry turns no purchase into
     an extra buy, so the Log is the same whether an export comes whole or in parts, and whichever
     exchange's file comes first, except step 4's sales. One whose cover only the other file holds stays
     out until its file is chosen again after the other. A shorter export (a prefix of an export's rows,
     a window of them or one of its date ranges), imported before or after the whole file, differs from
     one import only where another import's entry of a coin falls on or after the whole file's F and on
     or before a sale the shorter export stores while the whole file leaves it out: the shorter export
     leaves out none of that coin's purchases or receipts dated on or before that entry, so it counts the
     entry in the sale's cover. It holds none of the whole file's left-out purchases so dated, or only
     ones step 2 claims there (step 4); a Coins added entry of 0.12409 BTC from another import on 30 Jan
     2026 covers a sale of 0.12409 in a prefix of 3 rows, where the whole file buys BTC on 27 Jan, which
     the starting amount leaves out. Two devices can tap one month, so a month's estimates of a coin go
     together. A month can hold several monthly buys of a coin (a savings plan that runs every two weeks);
     the month's status sums them and dates it by the earliest (§3.2).
  6. The months: "A purchase date's month is the plan's month with the anchor nearest it, the earlier month
     on a tie: a month's due date reaches 15 days either side (`IMPORT_MATCH_DAYS`), and each one-tap
     monthly estimate of the coin for that month, live or tombstoned, reaches from 3 days before its date
     (`IMPORT_TYPED_DAYS`) to the day after; a date no anchor reaches makes an extra buy." The months, their
     due dates and their skips and pauses are the plan's alone (`slotStatuses` over no entries); of the
     Log, only the one-tap estimates' dates move a date's month. The one tap is dated the tap day, so a late buy tapped
     within 3 days keeps its month. A tombstoned estimate keeps its date (`deleteEntries`), so a later
     import dates the same purchases alike until sync, if it comes, purges the tombstone. A purchase within the
     first month's reach before `firstBuy` is the first month's monthly buy, and Invested counts it
     (§3.10). A sale is a `sell` and a receipt `held` at amount `'0'` with no fee.

  "The import never changes or tombstones a hand-recorded entry, a `held` entry, a move, a skip, a pause, the
  plan, a tombstone, an entry imported earlier (edited or not) or another exchange's entry; only one-tap
  monthly estimates are tombstoned. A step reads an amount or units only where it says so (step 2's monthly
  and `lump` claims; step 4's units and cost of 0); no step reads a venue to decide." Every entry the plan adds
  has source `import-csv`, the venue the person chose (or none), `createdAt` the trade's instant and
  `updatedAt` now. The reader's left-out rows are named by reason with their lines, rewards with their units
  per coin; transfers within the exchange, cash and other kinds are only counted. A coin withdrawal is named
  as having a move or not: "A withdrawal has a move in the Log when a live move of its coin, sent from the
  import's venue, is dated within 1 day of it and sends its units (amount plus fee), both rounded half-even at
  the places the preview shows: the coin's decimals in the plan, 8 for a coin it does not list" (decided
  2026-11-14; `shownPlaces`, which the preview's figures use too), each move answering one withdrawal. The plan counts the entries it adds whose units were cut to 10 decimals and
  whose fee was in the coin, "valued at the trade's own price", for the preview.
- Lines that ask for a change (decided 2026-11-14): `importRemedies(file, stored, addHeld, context)`
  (`packages/core/src/import/exchange/plan-remedy.ts`) says which `looks recorded already` items end with
  "To import the file's transaction instead, delete that entry in the Log, then choose the file again."
  (`transactions` when the item names more than one transaction), which instruction, if any, the
  starting line ends with (step 3), and which rows of the estimate line end with their change (`estimates`,
  below). It plans the file with no venue (no step reads one), and checks each Log row (`transactionKey`: kind, date and slot, no coin) that an item names,
  in the section's order, in two orders: on the Log as shown, planned with the box for coins held unticked
  as the file chosen again opens (so ticking the box keeps the line), and on the Log after importing the
  shown plan, box as set, first (`applyExchangeImport`), where the row is taken again by its key, so an entry the import adds on
  the same kind, date and slot joins it. A row passes when, in both orders, it holds no `lump` (deleting a
  starting amount moves step 3 and Invested's base), holds only hand entries (step 2) that the plan names
  as recording dates, the Log's own delete of it is allowed (`deleteEntries`, and `uncoveredSale` finds no
  sale left uncovered, the file's own sales included once imported), and planning the file again on the
  Log after that delete (`changedLog`), with the box for coins held unticked as choosing the file again
  opens it, adds every date its items name, all the file's movements of that coin and role on each that
  the plan considers (none in another currency or of a coin the plan does not list); an item whose dates
  come to less than half of its entry's amount (`underHalf`, `plus(amount, amount) < entry`) asks for no
  change: its row is no candidate, and the item says the dates count as recorded and that they are less
  than half of its amount, with no "looks like" and no delete sentence (decided 2026-11-23), a
  monthly buy's as monthly buys for its month, while keeping every other entry the import adds (every field
  but `updatedAt`) and every estimate it replaces, except those of a month the delete frees, which step 5
  replaces (`keepsPromise`); a sale the shown plan leaves out uncovered (step 4's sales) that the change
  covers may be added, since the change covers it, never the reverse. The promise: a person who follows the line, before importing or after, gets
  the file's transactions for those dates, and every other entry the import adds and estimate it replaces
  stays as it was. The starting line's instruction (`startingRemedies`) is the first candidate that keeps
  the same promise in both orders, the Log changed by `changedLog` as the Log would save it. For a coin,
  d* is the date whose group, the file's purchases of that coin on that date that the plan considers
  (`leftOutBefore`), has the summed amount nearest the target (the coin's live
  `lump`'s amount, or its part of the starting amount when no `lump` is live), the earlier on a tie,
  among the dates the line names and those its `lump` records in step 2; it counts only when the line
  names it and its amount is at least as near the target as the coin's monthly part, by distance
  (`nearTarget`, d*'s own test; step 2's `lump` claim compares by ratio instead, so the two can differ:
  against a target of 100 and a part of 500, a date of 250 counts for d* and fails step 2's gate), and,
  when its group holds two or more purchases, leaving out any one of them takes the rest farther from the
  target: a date that also holds the month's buy (€500 and €70 against a €500 `lump`) asks for no
  change, since its totals would count that buy twice. While
  no `lump` is live,
  "record it" is the candidate when every coin with a starting part has d* on one date that no hand
  `held` entry guards (step 4 would leave it out once recorded): one `lump` per coin on that date with the
  file's cost and units, which the file planned again then records. Else each Log row of lumps
  (`transactionKey`), newest first, is a "change" candidate when every `lump` of it has d* on one date:
  the row edited to that date, each `lump` taking its coin's summed cost and units, its fee, venue and
  note kept (`keepSources`). Each row is checked
  alone, so two items can both end with the line while the Log refuses the second delete when both are
  made before the file is chosen again (a hand sale that needs one of the two rows); choosing the file
  again after the first delete, as the line says, shows the other its plain line. Each check is two more
  plans, so
  `planExchangeImport` works out each coin and date's month (step 6) once per plan, at most
  `IMPORT_RECORDED_CHECKS` rows (§9) are checked for each line, none in a file of more than
  `IMPORT_REMEDY_MAX_MOVEMENTS` movements (§9), and nothing is planned again when no row named passes the
  first test (no `lump`, only hand entries the plan names), the starting line has no candidate and the
  estimate line has no row; an item
  past them, after a starting amount or naming an imported entry keeps its plain line, and a starting line
  with no candidate that passes asks for no change (`docs/CONTENT-STYLE.md` §3 row `Import an exchange's file`).
  The estimate line (decided 2026-11-14, `estimateLines`): a Log row (`transactionKey`) of live one-tap
  monthly estimates for a month S of the plan, each estimate the file leaves (not replaced) its coin's only
  live estimate for S, when each such coin's earliest purchase this import adds after S's due date +
  `IMPORT_MATCH_DAYS` and before the next month's due date falls on one date D, and the coins' purchases on
  D are all monthly buys for one month or all extra buys. It shows only when its check passes: the row
  edited as the Log edits it (`changedLog`, kind `edit`) to D, each staying coin's cost and units set to
  its purchases on D, the row's other coins kept, and the file planned again records D by each estimate
  and keeps every other date group (`keepsPromise`), but for a sale the shown plan leaves out uncovered
  that the edit covers, which may be added as for the other lines: a Coins added entry of 0.0021 BTC on
  15 Oct guards March's purchase of 0.0021 on 17 Mar, so a sale of 0.00016 on 14 Sep stays out until
  the tap, edited to that purchase, covers it (`packages/core/src/import/exchange/plan-lines.test.ts`).
  It is checked on the Log as shown only, before the
  import, since the import stores the purchase and the line then no longer applies; an estimate whose
  units the edit leaves unchanged stays one-tap (`savedSource`), so its check fails and no line shows. At
  most `IMPORT_ESTIMATE_CHECKS` rows (§9), newest first, none past `IMPORT_REMEDY_MAX_MOVEMENTS`.
- The write (decided 2026-11-13, ADR-0056): `applyExchangeImport(stored, plan, now)` writes a plan in one
  write, all or nothing, and Settings' `exchangeImportActions` (`packages/app/src/features/settings/exchange-actions.ts`)
  runs it in the domain store's queue on the entries as stored. Rows from a newer version (below) refuse it
  (`newer-rows`), and so does no plan (`no-plan`). "The preview is computed again on the stored rows with
  the same choices. Any difference in ids, kinds, months or figures writes nothing and shows the new
  preview" (`changed`, with the new plan): `sameImport` compares every field but `updatedAt` of the
  entries added and of the estimates tombstoned (the set across all items), so another tab's one tap, its
  delete or edit of an estimate (amount, units, venue, date or note) or the same import refuses it. The
  preview Settings shows is pinned: it is computed from the plan, the Log and today's date when the file
  is read and when a choice (the venue, the held answer) changes, not when another tab writes or the day
  turns, and Import passes it as the shown plan, so the write refuses `changed` when the plan or the Log
  moved since in a way that changes what the file adds. A new day alone changes nothing the file adds:
  today reaches the plan only through the months' statuses, which it reads over no entries (step 6:
  `slotStatuses(plan, [], context.today)` in `planExchangeImport`), so no month is done, and a new day only
  moves months between late, due and upcoming, which the import treats alike. The refusal pins the new preview with the choices kept. Step 5 names the estimates the write
  tombstones and the note and venue each entry added takes. "A replaced estimate is tombstoned with `deletedAt` and `updatedAt`
  at `stampAfter(now, its updatedAt)`", and the tombstone keeps every other field of the estimate, so a
  later import dates purchases by its date and month (step 6). "`applyExchangeImport` refuses
  `too-many-entries` past `MAX_ENTRIES` live entries and `invalid-entries` for any entry `EntrySchema`
  refuses, and returns the stored entries unchanged." One write never stores two rows under one id: the store
  puts rows by id, so the second would replace the first while the count named both. A plan whose entries
  repeat an id is refused `invalid-entries` with the repeated ids, and the stored entries are returned
  unchanged, as the backup refuses a file with a repeated id (`duplicate-id`; decided 2026-11-13). "An import that adds nothing writes nothing";
  otherwise only the tombstones and the entries added are written. A replaced estimate takes the file's
  amount before the fee, so when the planned amount also paid the fee, Invested, the percent in and the
  average cost drop by it (accepted 2026-11-13).
- Rows from a newer version on this device (ADR-0019 Readings, "Row shape"; decided 2026-10-30): while any
  such row exists, a tombstone included (`newer.plans + newer.entries + newerTombstones > 0`), both imports,
  a backup in either mode and a DCA plan page file (§7), are refused, and Settings' action checks this
  inside the write, before `applyImport`, which sees only the rows this build reads. Nothing is written, and
  the import alert names the fix (`docs/CONTENT-STYLE.md` §3). The JSON and CSV exports still run with what
  this build reads. While a live one exists (`newer.plans + newer.entries > 0`) the JSON export leaves
  `lastBackupAt` as it was, since the file is no backup of those rows, and Settings' data section names the
  entries left out. A tombstone holds nothing a person would lose, so an export beside tombstones alone
  stamps `lastBackupAt` as usual and names nothing. Below the import, a write whose plan is held at a later
  version writes nothing at all (ADR-0019 Readings, "Row shape").
- What the screen showed (ADR-0053, Readings of 2026-11-26): both imports take `shown`, whether a plan was
  stored and the kept-currency question (§2, `keptCurrencyQuestion` with the file's pay currency, which
  `prototypePayCurrency` reads from a DCA plan page file as §7 does, `EUR` when unreadable), and check it in
  the same turn, after the newer rows: a plan stored since a screen that showed none, or a question other than
  the one shown, refuses `changed`, nothing is written, and the import alert asks for the file again
  (`docs/CONTENT-STYLE.md` §3). So an import with no plan never replaces a plan another tab stored.
  `packages/app/src/features/settings/import-guard.test.ts` pins it, with a forward read of an import in GBP
  through the row readers and a rollback read of every store left unchanged by a refusal.
- "Delete everything" (the stores cleared at once, with an Undo) is owned by ADR-0019 Readings.
- CSV export of the log (`proof-of-calm-log-YYYY-MM-DD.csv`), `logCsv(plan, entries, context)`: columns
  `date, coin, kind, slot, amount, currency, units, price, fee, holding_eligible_from, note, venue, to_venue, units_received`
  (`price = amount / units` as the entry form derives it, half-even at `PRICE_FIGURES` significant figures or at
  the currency's minor unit when that keeps more, `quotientSignificant` (§6), so it is never 0 for a coin under a
  cent: 10 for 813,008 PEPE exports 0.0000123; `kind` `lump` is exported as `initial` as in the
  prototype, `held` as `held` and a move as `move`; `amount` and `price` are empty for a `held` entry with no recorded
  cost and for a move, and `to_venue` and `units_received` are empty on every row but a move's); entries in date order, one day's in creation order; `holding_eligible_from` is empty for
  sales and moves and where no rule applies; the note, like every free-text cell (the venue in the tax-year export),
  and the coin, since a `CoinId` may start with `-` (`-A1` reads as the formula `=-A1`), go through
  `textCell(text)`, while the other cells cannot start with a trigger (dates, codes, and amounts, units and
  fees that an entry never holds negative): the text, and every piece of it after a `;` or a line break (CR or LF),
  that starts with `=`, `+`, `-`, `@`, a tab or a CR is prefixed with `'`, then the cell is quoted per
  RFC 4180, so that a spreadsheet never runs it as a formula, also one that splits a double-clicked file on
  `;` and so ends a record at a quoted line break (a de or pt locale, #207); the file stays comma-separated.
- Tax-year export (M2), aligned to the country's tax year and shaped by its computation model; data, not a computation of tax:
  - `per-lot`, `taxYearLots(plan, entries, rules, span, today)` and `taxYearLotsCsv(lots, header)`, for a country whose lot rule is `fifo`, `lifo` or `unspecified` (matched FIFO, as in §3.7); any other model or lot rule throws a `RangeError`. The span is `taxYearSpan(rules.taxYear, endingIn)`, named by the calendar year it ends in (`taxYearEndingIn`, `taxYears` newest first, `defaultTaxYear` the latest ended year, else the running one).
    - Rows are lot pieces from `matchLots` over the live entries dated on or before `span.to`, the matching the Log and Portfolio read: one piece per sale dated in the span that took from a lot, one for what the lot still holds at `span.to` (so a later sale never shrinks it), and one per sale in the span with units no lot covered, its acquisition cells empty, and one per move in the span with fee units no lot of the coin covered, its destination's included (`feeUnmatched`, §3.7), its acquisition cells empty and, as a fee piece, no sale venue or proceeds; both set `unmatched`. A fee a move took at its destination, since nothing outside it was left (ADR-0055), is a fee piece of the lot there, with its acquired date and cost share and `held_at` the destination. Such a piece counts in `feeAtDestination` only when `moveShortfalls` (§3.7, over the same entries, lot scope and lot rule) lists its move: under global lots the matching can take a fee at the destination while the Log holds enough outside it (the Kraken→Ledger example of §3.7), and that piece stays in the file uncounted, since the Log names nothing to check. So the last year end equals Portfolio's units whenever no row lacks an acquired date. On imported data that the save refuses, the file's held units then exceed Portfolio's by those unmatched units, which Portfolio takes off the oldest lots (`heldLots`, §3.7). The sale warning reads the same matching but counts only the lots of the sale's own venue group (§3.7), so a sale that takes another venue's lot can warn that none is past the rule where the file shows that lot past it: in Portugal (per venue, 365 days), an extra buy of 1 BTC for €20,000 at Ledger on 2024-01-01 and a sale of 1 BTC at Bitvavo on 2026-04-01 get the warning, and the 2026 file's row of the Ledger lot has `past_holding_rule` `yes`. The header's `crossVenue` count is where the file names those takes.
    - Columns: `kind, acquired, coin, venue, units, cost_basis, fee, eligible_from, past_holding_rule, disposed_on, sale_venue, proceeds, disposal_fee, units_estimated, held_at, moved_on`. `kind` uses the log's codes (`lump` is `initial`); `venue` stays the purchase venue and `held_at` is where the piece's units were when sold, paid as a network fee, or at the year end (empty for no venue and on a piece with no acquired date, whatever venue the sale named), `moved_on` the date of the move that put them there (empty while they are where they were bought); `sale_venue` is the sale's own venue, and the `crossVenue` count compares it with `held_at`; a fee piece, the units a move paid as its fee, is dated on the move in `disposed_on` with no sale venue, proceeds or `past_holding_rule`, and sets `moveFees`; `units_estimated` is `yes` for a one-tap lot. `coin`, `venue`, `sale_venue` and each header line go through `textCell`; amounts are padded to the currency's minor digits and keep a third decimal of their own.
    - Holding: `eligible_from` by the country's rule and its acquisition-date overrides, never the plan's own rule (the result's `planRuleDiffers` says when they differ, for the header). `past_holding_rule` is `yes` when `eligible_from` ≤ `disposed_on` on a disposal row, or ≤ min(`span.to`, today) on a year-end row; empty where the country has no rule.
    - Rounding: a lot's cost and fee are shared over its takes in matching order across every sale up to `span.to`, then its rest, and a sale's proceeds and fee over its takes, then its unmatched units: `cumulativeShares` (piece k = the half-even share of the units through k minus the share through k − 1, at the currency's minor digits or the figure's own), so a piece has the same figures in every year's file that shows it. A `held` lot with no recorded cost has empty `cost_basis` and `fee`, never 0 (`uncosted`); one at cost 0 shows 0.00.
    - Order: the plan's coins in its order, then any other coin of the log; per coin the lots in `compareEntries` order, each lot's disposal pieces before its year-end piece, then the coin's unmatched rows by sale or move. The file: the header lines the shell words (rule, span, `ongoing` while today ≤ `span.to`, and the flags `uncosted`, `estimated`, `unmatched`, `crossVenue`, `moveFees`, `feeAtDestination`, `planRuleDiffers`), one empty row, the columns, the rows.
    - File name, `taxYearFileName(slug, span, code, today)`: `proof-of-calm-tax-year-2026-PT-YYYY-MM-DD.csv`, a year across two calendar years `2026-27`; it ends with the export day, so the running year's partial file and a later corrected one differ.
  - `portfolio-wide` (France), `taxYearCessions(plan, entries, rules, span, histories, today)` and `taxYearCessionsCsv(file, header)` (decided 2026-11-08); any other model throws a `RangeError`. Per sale, what form 2086 asks that the log records (the date, line 211; the proceeds, 213; the sale fee, 214), the parts of line 212 and the gross sums toward line 220. Nothing from line 221 on: no fraction of capital, no net cost, no gain, no total for the year and no threshold test (`docs/JURISDICTIONS.md` §1).
    - Blocks: one per live `sell` entry dated in the span, and on or before today while the year runs (`ongoing`), in `compareEntries` order across every coin, numbered `cession` 1 to n. Each block is one `holding` row per coin with units above 0 just before the sale, in `coinsWithEntries` order, then the `sale` row. "Before the sale" is the live entries ordered before it by `compareEntries`, all coins and all years (a same-day entry created before the sale counts, one created after does not): purchases and `held` add, sales subtract, and a negative holding counts as none. No purchase rows and no rows for sales before the span: the log CSV lists every entry.
    - Columns `row, cession, date, coin, units, units_estimated, venue, sale_price, sale_fee, price, price_source, value, estimated_portfolio_value, purchase_costs_to_date, purchase_fees_to_date, held_without_cost_to_date`. `date` is the sale's on both kinds of row; `units` the units held just before the sale on a holding row, the units sold on the sale row; `units_estimated` is `yes` on a holding row when a one-tap entry counts in its units, on the sale row when the sale or any of its holding rows is. Sale rows only: `venue`; `sale_price` and `sale_fee` as logged (the fee empty when none was recorded, never 0, and never taken off the price); `estimated_portfolio_value`, the sum of the block's written `value` cells, empty when one of them is, and empty when the log holds fewer units of the coin sold just before the sale than the sale sells (`short`; the units summed across venues as the holding row counts them, which imported or incomplete data can leave; the holding rows stay, the coin sold's own row valued at the sale price), since the log cannot back an estimate of a holding it does not record; `purchase_costs_to_date`, the sum of the recorded amounts of every `dca`, `lump`, `extra` and costed `held` entry before the sale, never reduced by earlier sales; `purchase_fees_to_date`, the same entries' fees; `held_without_cost_to_date`, the count of `held` entries before the sale with no recorded cost (a recorded 0 is a cost).
    - Prices, holding rows only: the coin sold at the sale's own price (`price_source` `sale`; `price` = amount ÷ units as the log CSV writes it, `value` = amount × held ÷ sold, so a whole holding sold is worth exactly its sale price); the others at the close dated the sale day (`close`, ADR-0036: the price at 00:00 UTC on the next day; an exact-date lookup, never a neighbouring close), each `value` units × close; with no such close, or histories in another currency, `price`, `price_source` and `value` are empty and the coin is listed in `missing`. Values come from closes only when the shell gives them: the reference closes of `packages/data` while its `csv` switch is on, never CoinGecko's; with the switch off it gives none, and the estimate fills only when the coin sold is the only coin held (the shell's closes below). The result also carries `estimated`, `uncosted` (a `held` entry before a sale with no cost) and `unvalued` (the sales with no estimate: a holding with no value, or a `short` sale) for the header the shell words.
    - Rounding as the snapshot file: `value` and the estimate half-even at the currency's minor digits, the amounts as logged padded to them. `packages/core/test/tax-year/fr-2026.csv` is worked out by hand in `packages/core/test/tax-year/fr-fixture.ts`.
  - `wealth-snapshot` (Netherlands), `taxYearSnapshot(plan, entries, rules, span, histories, today)` (decided 2026-11-08); any other model throws a `RangeError`. The years offered and the default year are the per-lot file's (`taxYears`, `defaultTaxYear`).
    - Dates: `reference` is the model's date inside the span (`01-01`). The Dutch "1 January" value is the holdings at the start of that day, which is the end of the day before: `opening` is `snapshotValue` of 31 December of the year before, with the entries dated on it and the close dated on it. `closing` is `snapshotValue` of `span.to`, null while today ≤ `span.to` (`ongoing`), so the year-end cells stay empty while the year runs.
    - Rows: one per coin held on the eve of `reference` or with a live entry dated from `reference` to `span.to`, the plan's coins in order, then the others. Each holds the opening units and value, the year's purchases (`dca`, `lump` and `extra`: units, amount, fee), its `held` entries in their own columns, never as purchases (units and cost; the cost is null when any of them has no recorded cost, which sets `uncosted`), its sales (units, proceeds, fee), and the closing units and value. On a log with no short sale, closing units = opening + bought + held − sold − fee units, `fee_units` the units the year's moves paid as their fee.
    - Flags for the header the shell words: `ongoing`, `uncosted`, `estimated` (a one-tap entry dated on or before `span.to`) and `heldInYear` (a `held` entry dated in the year). The header names `held` entries dated in the year, since such coins may have been there on 1 January, which the roadmap's M2 "Decided against" accepts (§2.2).
    - Missing closes: a coin with no close dated on the eve or on `span.to`, and every held coin when the histories are not in the pay currency, has empty value cells and is listed in `opening.missing` or `closing.missing`; the file still saves. The shell passes the reference closes of `packages/data` while its `csv` switch is on, else none, since no downloaded file holds values derived from CoinGecko data (ADR-0036 Readings, 2026-11-08): with none, every held coin's value cells stay empty (a coin held at 0 units is worth 0.00) and the header says so rather than naming coins (the shell's closes below).
    - File, `taxYearSnapshotCsv(snapshot, header)`, laid out as the per-lot file: the header lines, one empty row, the columns `row, coin, units_on_<MM-DD>, value_on_<MM-DD>, bought_units, bought_amount, bought_fee, held_units, held_cost, sold_units, sold_proceeds, sold_fee, fee_units, units_on_<MM-DD>, value_on_<MM-DD>` (the reference date, then `span.to`), one `coin` row per coin, then one `total` row. `coin` and each header line go through `textCell`. Each amount cell is rounded half-even at the currency's minor digits and padded to them; units are written as stored. The `total` row's units cells are empty and each amount cell is the sum of the written cells above it, empty when one of them is, so the file adds up as a reader sums it (ADR-0017): in `packages/core/test/tax-year/nl-2026.csv` the 1 January total is 30679.01 + 7502.62 = 38181.63, where the exact 38181.63735 would round to 38181.64.
- Tax-year raw listing for the lot rules the app does not match (`pooled`, `specific`, `average`; decided
  2026-11-07), `taxYearPool(plan, entries, rules, span, today)` and `taxYearPoolCsv(pool, header)`: nothing is
  matched. A coin with a disposal dated in the span, a sale or a move whose fee in the coin is above 0, lists
  every live entry dated on or before `span.to`, whole, because a pool needs the earlier disposals (buy 1 at 100, sell 1, buy 1 at 200: the
  section 104 pool's cost is 200, not 150) and a coin fee, a disposal of the fee units in the US
  (`docs/JURISDICTIONS.md` §7.5), takes its basis and holding period from the earlier purchases. Every country
  of this listing widens on a move's fee, since the listing only lists the person's entries and treats none as
  taxed. Under `pooled` it also lists the purchases dated from `span.to` + 1
  to `span.to` + `POOLED_MATCH_DAYS` (§9) that the log holds on the export day, since the UK matches them to a
  disposal in the year (s. 106A: a buy on 6 April to a sale on 20 March). `windowOpen` is true while today ≤
  `span.to` + `POOLED_MATCH_DAYS` under `pooled` (false otherwise), `ongoing` while today ≤ `span.to`. A coin
  with no disposal in the span lists its entries dated in the span. Order: the plan's coins, then any other coin with
  entries, each coin's entries in `compareEntries` order (§3.7). Columns `kind, date, coin, venue, units,
  cost_basis, fee, eligible_from, proceeds, disposal_fee, units_estimated, to_venue, units_received`: `kind` in the Log CSV's codes; a
  purchase fills `cost_basis`, `fee` and `eligible_from`, from the country's holding rule with its overrides,
  not the plan's, and empty where the country has none; a sale fills `proceeds` and `disposal_fee`; amounts and
  units as stored; `units_estimated` is `yes` for a one-tap entry (`isEstimate`, §2.2), else `no`. A `held`
  entry with no recorded cost has an empty `cost_basis` and sets `uncosted` (a move never does); one-tap units set
  `estimated`; a move fills `venue`, `units` (sent), `to_venue` and `units_received` and sets `moves`. The
  file: each header line, passed in (the wording is the app's), on its own row as one `textCell`, an empty row,
  then the columns, `coin` and `venue` through `textCell`. No `tax_year` column: the rows are dated, and the
  header names the span and the window.
- The tax-year file of Settings → Currency & data → Your data (`packages/app/src/features/settings/tax-year.ts`;
  decided 2026-11-07): a select of `taxYears` with `defaultTaxYear` chosen, under the two export buttons and
  their export line (`docs/LEGAL.md` §4), offered under every computation model (a switch ending in
  `assertNever`), with entries, and while the rules and the profile of the plan's country are on the device:
  the year and the rules come only from them, never from the CSV log's fallback to no rules. Once a load has
  ended without them it says so; while either loads (the profile after boot, the rules after a change of
  country) it shows nothing. The download switches on the model first (decided 2026-11-08): `portfolio-wide`
  takes `taxYearCessions`, `wealth-snapshot` `taxYearSnapshot`, both with the shell's closes below, so France's `unspecified` lot rule never reaches the lot pieces; under `per-lot`,
  `fifo`, `lifo` and `unspecified` take `taxYearLots`, the other lot rules `taxYearPool`. The download counts
  nothing (ADR-0028). The shell's closes (decided 2026-12-02; the core is unchanged and fills its value cells from
  whatever histories it is given): while `PUBLISH.csv` of `packages/data` is on, the download of a
  `portfolio-wide` or `wealth-snapshot` file reads the reference closes of the log's coins (the coins of its live entries
  only, the plan's first in its coin order; `logCoins` in `packages/app/src/features/settings/tax-year.ts`) with `loadFileCloses` (`packages/app/src/lib/closes/file-closes.ts`), each coin's file once and, for a plan
  paid in USD, GBP or CHF, the ECB's rates file once, converting each close with the core's `convertCloses` as the
  simulator does (`docs/EDUCATION.md` §7). With the switch off, or under `per-lot`, it reads nothing and passes
  empty histories (ADR-0036 Readings, 2026-11-08), and the files and their header lines are those of before. A
  coin whose file is not published has no closes; a file that cannot be read now marks the closes unavailable, and
  rates that cannot be read give no closes at all; the file still saves. The French file values each other coin
  at the close dated the sale day, its `date` column, as at 00:00 UTC on the next day; the Dutch file
  values the opening units at the close dated 31 December of the year before, UTC, the start of 1 January, and
  the year-end units at the close dated `span.to`. The credit line follows the coin-days the file's values use
  (`creditOn`): the mean, Kraken's alone or both, in the three forms of `packages/data/DATA-LICENSE.md`, unlinked,
  and none when no value uses a close; converted values, or a value at a close marked `from: "USD"` (§3.11), add
  " · FX: ECB reference rates" to it; after it, when a value uses a close marked `from`, one line names those coins
  by ticker (`closes.usdLine`, each day's rate), and in a plan outside the euro a last line says that the closes and
  the values from them are in the pay currency, converted from euros at the ECB's rate of each close's date or the
  last rate before it. Under the export button (decided 2026-12-02), for a
  `portfolio-wide` or `wealth-snapshot` country while the switch is on, the screen reads the dataset's index once
  (`loadDatasetIndex`) and, once it has loaded, shows one line (`settings.data.taxYear.closes`): the file's values
  are estimates from reference closes, reference values, not prices traded at; the log's coins the index does not
  hold have empty value cells; and every coin in the log with a published series has reference closes to at least
  the date shown, the earliest last close among them (when no coin has a series, only the coins without one). A
  date a file needs after a coin's last close gives an empty cell, which the file's own per-coin line names. The
  log's coins come from its live entries only, as the files' do (a plan coin with none is neither named nor read);
  nothing shows while the index loads or after it
  fails, so the button never moves. The per-lot file's and the raw listing's header, its words in
  `docs/CONTENT-STYLE.md` §3, holds in order: the app, the country and the span; the sentence of
  `docs/JURISDICTIONS.md` §4, which names no currency; the currency line, which says the amounts from the log are as logged
  and not converted (in a valued French or Dutch file of a plan outside the euro, the values and prices from the
  closes are the converted figures, which the conversion line names) and names the pay currency, and the country's currency when it differs; no line says that
  every amount is in the pay currency, since after a change of country the amounts logged before it keep the old currency and nothing
  stored dates the change; the country's review line with the lot and holding rules' sources, or under review
  (`docs/JURISDICTIONS.md` §1) its under-review line and then no `lotRuleNote`, condition or source; the
  matching line (the lot rule, or that the raw listing matches nothing) and the `lotRuleNote`; where the country
  has a holding rule, what `eligible_from` and `past_holding_rule` mean, each `holdingRuleConditions` sentence,
  and a line when `planRuleDiffers`; per venue, the venue line and the `crossVenue` count; for the per-lot file, what `held_at` and `moved_on` hold and
  when each is empty (the line is on every such file), and when `moveFees`, what a fee piece is, that it leaves `past_holding_rule` empty and that the
  file does not say whether the country treats the fee as a disposal, then, when `feeAtDestination` is above 0, how
  many rows a move paid its fee from units already at its destination, since the Log shows too few units outside it on that
  day (ADR-0055); for the raw listing, when `moves`, which
  columns a move row fills and that `units` less `units_received` is the fee in the coin, then, when `moveFees`
  (for this file: a move dated in the tax year with `units` above `units_received`), that the file does not say
  whether the country treats that fee as a disposal; for the raw listing
  what it lists, under `pooled` with the 30-day window and, while `windowOpen`, the export day; the format line;
  then, when set, `uncosted` (a `held` row's empty `cost_basis` is no recorded cost, and the line names the other
  rows that leave it empty: the per-lot file's with no acquired date, the raw listing's sales), `estimated`,
  `unmatched` and `ongoing`. The cessions and snapshot headers open with the same four lines (title, export
  sentence, currency, review) and carry no matching, `lotRuleNote`, holding, venue or listing line. The
  cessions header then says what a block holds and that the file leaves the calculation to the person or
  their accountant; that only the coin sold has a price (its sale price), so the estimate
  fills only when it was the only coin held and the log holds the units sold, or with closes in its place how
  each holding is valued (the coin sold at its sale price, the others at the close dated the sale day, the
  `date` column, as at 00:00 UTC on the next day), that the values are estimates to be checked, cover
  only the coins in the log and are reference values, not prices traded at, and when the estimate is empty,
  then the credit and the conversion line; what the two running sums hold
  (the amounts of the purchases and the recorded costs of the `held` entries logged before the sale, and
  their fees); the format line; with closes, when not every close (in a plan outside the euro, every close or ECB
  rate) could be read, a line saying so and that the value cells needing one are empty, true whether one coin's file
  or the rates failed, then one line per coin with an empty value cell naming the coin and its dates and saying that
  no close of those dates was available when the file was saved (never published, not read, or with no rate within
  `RATE_CARRY_DAYS` to convert it), in the plan's coin order (a coin with no
  published closes is only named so); and, when set, `uncosted` (as `held_without_cost_to_date`), `estimatedBlock`
  (in place of `estimated`, since a sale row's `units_estimated` is its block's: yes when the sale or any
  holding row in it counts estimated units) and `ongoing`. The snapshot header then says which day each `units_on_` column is, the opening as the start of
  the reference date and the end of the day before, and while the year runs that the year-end column stays
  empty; that the value cells are empty (0.00 where none was held), or with closes in its place the close each
  value column uses (while the year runs, that the year-end value column and its total stay empty), that the values are estimates to be checked, cover only the coins in the log and are
  reference values, not prices traded at, then the credit and the conversion line; what `fee_units` holds; the
  format line; with closes, the same unavailable and per-coin lines as the cessions header; and, when set,
  `heldInYear` (the coins of such entries may have been there before the reference date), `uncosted` (an empty
  `held_cost` is no recorded cost), `estimated` (worded without a column, since the file has none) and
  `ongoing`. Neither names a form line number, a threshold, the Dutch box, a deemed return or a deadline. No
  line names a gain, a loss, tax due, a
  rate or an allowance, calls a row exempt, tax-free or taxable, or calls the file complete or ready to file.
  The header lines follow the UI language (D10, decided 2026-11-16): `useTaxYearWords` reads them from
  `settings.data.taxYear.file` of the language shown, pt-PT's own since 2026-11-16, German's own since
  2026-11-24, English for a language whose messages write no header (`HEADER_LANGUAGES` in
  `packages/app/src/features/settings/tax-year.ts`). The country forms come from the language of those words:
  a header in English words names the country in English's forms, never „für Deutschland“ in an English
  line. The column names stay the core's identifiers in every language, and the cells keep their formats
  (`YYYY-MM-DD`, a decimal point, `yes` and `no`), so a spreadsheet or an accountant reads one file shape. No
  header line holds a `;`, the list separator a comma-decimal spreadsheet splits a cell on: the app's own words
  hold none in any language (`packages/app/src/features/settings/tax-year.test.ts`), and `pnpm validate:content`
  refuses one in every profile text a header line copies, English or translated (`header-semicolon`,
  `packages/content/src/header-validate.ts`). The file is saved as UTF-8 with a byte order mark (decided
  2026-11-16), since Microsoft writes: "You can open a CSV file encoded with UTF-8 normally if it was saved with
  BOM" ([Opening CSV UTF-8 files correctly in Excel](https://support.microsoft.com/en-us/office/opening-csv-utf-8-files-correctly-in-excel-8a935af5-3416-4edd-ba7e-3dfd2bc4a032)).
  pt-PT needs UTF-8 for Portugal's `n.º` and the accents of its header lines. The mark sits before the first
  header line with the core's CSV unchanged after it, and the import's table parser
  (`packages/core/src/import/exchange/table.ts`) drops a leading one. Counsel reads every change to the pt-PT
  header lines, as to the English ones. The profile lines of a pt-PT file (the lot note and the holding
  conditions) come from the profile's pt-PT overlay where one exists (ADR-0057, since 2026-11-16; the translated profiles:
  `packages/content/i18n/pt-PT/README.md`). The pt-PT tax-year file's offline mix (English profile lines among Portuguese
  words when the profile chunk fails) is accepted while pt-PT is hidden, as hidden chunks are not precached.
  A German file's profile lines (`profile.lotRuleNote` and `profile.holdingRuleConditions`, through
  `loadProfile(code, 'de')`) come the same way from the profile's German overlay where one exists (since
  2026-11-25; the translated profiles: `packages/content/i18n/de/README.md`). The German file's offline mix
  (English profile lines among German words when the profile chunk fails) is accepted while German is hidden from
  production's language picker (`packages/app/src/lib/i18n/language.ts`). For Portugal, whose German file is deleted
  (ADR-0057, the entry of 2026-12-28), the mix holds online too.
- `snapshotValue(plan, entries, histories, date)`: the portfolio value at the end of a calendar date (decided
  2026-11-08): the units of the live entries dated on or before `date` (sales subtract; a negative holding counts
  as none, as in `valueSeries`, §3.11), each coin priced at the close dated exactly `date`, the price at 00:00 UTC
  on the day after (ADR-0036 Readings, 2026-10-20); no neighbouring close stands in. It returns `{ date,
  currency, coins, total, missing }`: `coins` are the coins with positive units, the plan's in its order, then
  the others, each `{ coin, units, value }`; a coin with no close dated `date`, and every held coin when the
  histories are not in the pay currency, has a null `value` and is listed in `missing`; `total` is the exact sum,
  null while `missing` is not empty. Amounts are exact; the file and the Portfolio line round.
  `holdingsValue(plan, units, histories, closeOn)` is its pricing half, for units counted elsewhere; the French
  cessions read the same exact-date close (`closeDated`) with its price, which their file writes. Used by the Dutch Portfolio line (`docs/JURISDICTIONS.md` §7.8) and the snapshot export.

### 3.14 Chart maths (ADR-0022)

The chart components in `packages/ui` take finished pixels and path strings; `packages/app` computes
them with these helpers. The arithmetic is exact on decimals and only the result becomes a number: a
pixel at one decimal place, the prototype's precision.

- `extent(values)`. `linearScale(domain, range)`: one half-even rounding of the offset, so both ends of
  the domain land exactly on the ends of the range and larger values never map to smaller offsets; a
  range may run backwards (a value axis from the bottom pixel up); a flat domain maps to the middle;
  values outside the domain extrapolate (the component clamps markers). `dateScale(domain, range)`
  places calendar dates by `daysBetween`. `paddedDomain(extent, padding = 0.08)` is the prototype's
  vertical domain: 8 % of the span on each side, a flat series first widened by 1 % of its value (by 1
  around zero).
- `ticks(low, high, count = 5)` and `tickStep`: steps of 1, 2 or 5 × 10^k chosen as d3-array chooses
  them (thresholds √50, √10 and √2, compared squared), the multiples within the domain, exact.
- `linePath(points)`, one command per point, and `areaPath(points, baseline)`; coordinates are written
  at one decimal without a trailing zero.
- `downsample(points, n)`: the prototype's, with positions ⌊i × length / n⌋ in integer arithmetic plus
  the last point; at most n + 1 points, the first and the last kept.
- `runningMax`, `underwaterSegments(values)` as `{ peak, trough, recovery }` positions (the last position
  at the high before the fall, the first lowest one, the first one back at or above the high or
  `null`), and `underwaterPath(points, values)`, the simulator's drawdown shading: per fall, along the
  high (level until the line climbs back through it), then back along the line.

### 3.15 Sync rows (ADR-0021)

- A synced row is `{ id, updatedAt, deviceId, deletedAt, payload }`; a soft delete is a write like any
  other and travels as a tombstone.
- `compareWrites(a, b)`: `updatedAt` compared as moments (`compareInstants`), then `deviceId` as
  lowercase UUID text, which is the database's order. `supersedes(incoming, stored)`: only a strictly
  later write replaces a row, for the push upsert and for a pull alike. After a push the device keeps
  the server's row, with the clamped `updatedAt`, so every replica compares the same stamps.
- A write over a stored row is stamped after it: `stampAfter(now, ...stamps)` gives `now`, or one
  millisecond after the latest of the row's `updatedAt` and `deletedAt` when `now` is not later. These
  writes stamp so, on the row as stored in the write's turn: the save of an entry, its removal from a
  monthly buy, a delete (`before.at`, over every entry it deletes), an undo, an import (§3.13), and
  every plan write (§6): a plan save, a skip and its undo, a pause, a resume, the end of buying, and a
  change of country or of pay currency. A device whose clock is behind still writes a strictly later row.
- `mergeRows(a, b)`: per id the later write, sorted by id. Two rows with identical stamps (one device
  writing twice in a millisecond) are ordered by their JSON text, so the merge is idempotent,
  commutative and associative; this is the only place a payload is read, and never on the server.
- `tombstoneExpired(deletedOn, today)` once `TOMBSTONE_TTL_DAYS` (90) have passed since the day of the
  deletion; `purgeTombstones(rows, today, dayOf)` takes the shell's function from an instant to its
  calendar day (the user's timezone, or UTC for the nightly job).
- Proven by a model-based property test: two or three devices with clocks skewed within the 5-minute
  clamp and different UTC offsets write, delete, restore, push and pull in a random order against a
  model of the server; after everyone pushes and then pulls, every device holds the server's rows,
  which are both the last-writer-wins fold of the writes received and, per row, the write with the
  latest moment by an independent oracle.

### 3.16 Ages and the strip — `purchaseStrip(purchases, today)`, `ageLine(purchases, today)` (ADR-0073)

`strip` (§3.10) is the planner's and shows a plan's phases. `purchaseStrip` turns the purchases still held
into stripes. How it looks: `docs/BRAND.md` §5. Ages are those of §8.

- The purchases come in any order and are sorted by `compareEntries`: date, `createdAt`, id. Both functions
  pass over those with nothing left (`heldUnits` 0), which `heldOfCoin` hands out too (§3.17).
- Every purchase still held gets a stripe with its cost, its calendar year and its full years. One with a
  cost of 0 or a cost nobody knows has `cost` 0 and `share` 0; only the second counts in `unknown`.
- A stripe has two amounts. `cost` is the `invested` of its purchases, what stands behind the units still held,
  and gives the width. `paid` is what was paid for them (§3.17), and it is the amount a stripe says. The two
  differ when units left with a sale, or when a cost was passed on: a purchase of €1,500, sold in part, can have a
  `cost` of €1,237.50. `paid` is `null` as soon as nobody knows it for one purchase of the stripe, and a purchase
  that cost 0 has `paid` 0.
- `share` is the stripe's cost over the sum of the costs, half-even at 12 places. When no cost is above 0,
  all shares are equal.
- Above `STRIPE_CROWD` purchases, those of one month with the same full years become one stripe
  (`monthly`). It has the id and the date of its first purchase, their `paid`, their known costs and their
  `unknown` added up, and no coin when they are of several.
- `withoutWidth` counts the purchases of the stripes with `share` 0, for the line under the strip. A
  purchase without a cost in a month's stripe that has a width is not counted, since that stripe can be seen.
  When no cost is above 0 every stripe has a width, and it is 0. A stripe too thin for a dot of the screen is
  not counted either, since only the picture knows the width (`isDrawn` in `packages/ui/src/lib/strip-layout.ts`).
- `ageLine` is what the line under the strip says. It counts every purchase held, with or without a cost:
  `none`; `today` when the oldest is from today; else `aged`, with the oldest one's age and `aYearOld`, how
  many have a full year, which is `null` unless they are more than one and not all.
- A purchase dated after today counts as from today.
- The line counts full years. A country's rule counts its own days (§3.7), so under a rule of 365 days the
  two can differ by a day (`leapYearBefore`, §8).

Property tests: the stripes hold each purchase still held exactly once; the known costs and the unknown ones
add up, for a whole record to its `invested` (§3.17); when every cost is known, the stripes' `paid` add up to
that of the purchases still held; the order of the purchases changes nothing.

### 3.17 What is still held, and what was paid for it — `heldOfCoin`, `heldRecord`, `heldOnDay` (ADR-0072)

The new screens read these figures. The planner's screens keep those of §3.6. ADR-0072 items 9 and 12 to 14
say why the rules are these.

- `paid` is a purchase's amount plus its fee, rounded to the currency's decimals, half to even. It is `null` when
  nobody knows the cost. A cost of 0 is known, and one of half a cent or less is 0.
- A sale's `received` is its amount less its fee, rounded in the same way.
- These two are rounded before anything is worked out from them, because an import, a form or a backup can store
  finer amounts and what is shown has to add up. What is stored stays as it is.
- `invested` is what stands behind the units still held: `paid`, less what left with sales, plus what other
  purchases passed on. It is 0 once no units are left and `null` when the cost is unknown.
- A purchase's `paid` and `invested` can differ once units left with a sale, or once a cost was passed on, from it
  or to it; in the last case `invested` can be the larger one. A screen that shows both, or a figure worked out from
  `invested` beside `paid`, says which of the two it is.
- `unknownUnits` are a coin's units held whose cost nobody knows. The coin's `invested` leaves them out, and the
  total on the screen says how many they are (ADR-0072 item 12).
- `heldRecord` gives every coin in the order of their first purchase, those without a purchase last, and adds up
  their `invested` and their `outside`.
- `heldOnDay` counts, for purchases from these figures, how many had been made by the end of a day (`bought`) and how
  many of them still held units then (`held`). Units no purchase covered are off from their purchase's own day.
- Units are matched as in §3.7 (`matchUnits`), and the entries are walked in the same order.
- **A sale** takes the part of the cost still in the purchase that its units are of the units still there.
  Units one sale takes from one purchase at several places are one part.
- **Rounding.** The exact total that has left is rounded, half to even, and a part is the new total less the
  old one. The last sale takes what is left. So the parts always add up to `paid`.
- **A transfer's fee** takes units and no cost. The first units a transfer takes are its fee.
- **A purchase that a fee leaves without units** passes on the cost still in it, after the whole transfer. It
  goes to the first purchase, in the order the transfer took them, of which units arrived and whose cost is
  known; else to the oldest one still held whose cost is known; else to `outside`, for good.
- **Units no purchase covered** come off the oldest purchases at the end, after every entry, as `heldLots`
  does it. They carry no cost, and a purchase they empty passes its cost on in the same way.
- A sale's `paid` adds up its parts of known cost. `uncosted` counts its units of unknown cost, and
  `uncovered` those no purchase held on its day covered. No later entry changes a sale's figures.

Examples, with K and W two places:

| Entries | Figures |
|---|---|
| €100 for 1 at K; sell 0.5; transfer 0.5 from K to W, 0.4 arrive; sell 0.4 at W | The sales had cost €50 and €50. Before the last one, 0.4 are held and Invested is €50. |
| €100 for 1; sell 2; later €600 for 3 | The sale had cost €100, with 1 unit not covered. 2 units are held and Invested is €600. |
| €30 for 0.1 at K; €100 for 1 at K; transfer 1.1 from K to W, 1 arrives | The fee empties the first purchase. The second holds 1 unit with €130. |
| €100 for 1 at W; €60 for 3 at K; sell 1 at K; transfer 1.5 from W to a third place, 0.5 arrive; sell 1 at K | The first sale had cost €20. The fee empties the first purchase, and its €100 joins the €40 left in the second. The second sale had cost €70, and Invested is €70. |

Property tests: the sales' `paid`, `invested` and `outside` add up to what was paid for the purchases of known
cost; nothing is below zero; units and places are those of `heldLots`; the order of storage changes nothing; a
sale's figures are the same when the record is cut after its day; without fees and uncovered units the parts are
those of `cumulativeShares`; on every day something happens and the day after it, `heldOnDay` counts as many
purchases bought as the record cut after that day holds, and as many still held wherever both take uncovered
units off the same purchases.

### 3.18 What it is worth — `recordWorth`, `purchaseWorth`, `purchaseYears` (ADR-0072)

The figures the new screens show beside those of §3.17: for the record and each coin, for a purchase, and for
each full year of a purchase. The planner's are in §3.6.

- **`value` counts every unit held, and `difference` and `percent` only those whose cost is known.** So `value`
  less `invested` is not the difference when `unknownUnits` is above 0.
- **`knownValue` and `unknownValue`** divide `value` into what the units of known cost are worth and the rest. The
  first is the rounded value that `difference` uses, and the second is never rounded by itself, so the two always add
  up to `value`. Both are `null` when `value` is.
- **Rounding.** A value is units times price, half to even at the currency's minor unit. `difference` is the
  rounded value of the units of known cost less `invested`. `percent` is `difference` in percent of what was paid,
  at four places, and `null` when nothing was paid.
- `average` is `invested` divided by the units of known cost, half to even at ten significant figures and never
  fewer than ten decimals. It is `null` when no such unit is held.
- Closes in another currency than the one asked for count as none.
- Without a price, `value`, `difference` and `percent` are `null`. A coin or a purchase with nothing left has the
  value 0 with or without one, and no `average`, `difference` or `percent`.
- **In all**, each of the coins' three values and their differences are added up, so the rows give the total to the
  cent. A coin held without a price is left out and stands in `missing`; one with nothing left never does.
  `against` is what was paid for the coins that count, and `percent` is of that.
- When something is held and none of it has a price, `value` and `difference` are `null` and `against` is 0,
  even beside a coin that is sold out. When nothing is held, `value` is 0.
- **`purchaseYears`** has a line for each full year up to today (`fullYears`, §8), with the units still held of
  the purchase at the end of that day. What left on the day itself is off, and units no purchase covered are off
  from the start (§3.17). The list ends when no units are left, so a purchase sold whole on the day a year is
  completed has no line for that year; its shade still counts it.
- A year's value takes the close of that day and no neighbour. Without one it is `null`, and `pending` says
  whether it may still come: the coin has closes, and the newest is older than the day.

Examples, with Bitcoin at €45,886.13:

| Entries | Figures |
|---|---|
| €1,500 for 0.03791560; €99.995 for 0.00123457; €50 and a fee of €0.25 for 0.00111111 | `paid` of the second is €100. Invested is €1,650.25 and the value €1,847.43. The difference is €197.18, 11.9485 %. |
| €49.9963 and a fee of €0.13 for each of 0.001, 0.02 ETH at €2,500.50 and 0.4 SOL at €120 | `invested` is €50.13 three times, €150.39 in all. The differences are −€4.24, −€0.12 and −€2.13, −€6.49 in all, and the value is €143.90. |
| €100 for 0.002; 0.001 at a cost nobody knows | The value is €137.66: €91.77 of known cost and €45.89 of unknown. The difference is −€8.23, from the €91.77. |
| €50 for 0.001; 0.001 at a cost nobody knows | The value is €91.77: €45.89 of known cost and €45.88 of unknown, which would be €45.89 if it were rounded by itself. |
| €100 for 0.002; €200 for 0.1 ETH without a price | The value in all is €91.77, `against` €100, and `missing` names ETH. |

Property tests: the coins' values and differences add up to those in all; `knownValue` and `unknownValue` add up to
`value` for each purchase, for each coin and in all, and neither is below zero; when every cost and every price is
known, the value less the difference is `invested`; no amount here or in §3.17 has more decimals than the
currency, whatever was stored; the order of storage changes nothing; a purchase's units never grow from one year to
the next; without uncovered units, no later entry changes a completed year.

### 3.19 Value and invested by day — `worthDays`, `since` (ADR-0072)

What the record was worth on each day from its first purchase to today, beside what had been paid for it.

- **Which days.** A day before today is a point when every coin held at its end has a close dated that day. No
  neighbour stands in: one close missing leaves the whole day out. When nothing is held, the value and `against`
  are 0 and the day is a point without a close.
- **The value** is each coin's units at the end of the day times its close, rounded as in §3.18, added up. What
  left on the day itself is off.
- **`against`** is, for each coin, what was paid for its purchases so far less the cost of its sales so far. It is 0
  when no unit of known cost is held. When a sale or a fee left none, what remained does not come back.
- Units no purchase covered (§3.17) are off from their purchase's own day. While only such units are missing, the
  cost shows 0 and waits, because it may still pass to a later purchase.
- `difference` is as in §3.18: of the units of known cost, and `null` when none are held.
- **Today's point is the headline**: `value`, `against` and `difference` are those of `recordWorth`, entries dated
  after today included. It is left out when `recordWorth` has no value.
- **A coin before its first close** is left out of all three figures, and all its units come in with that close. If
  it was held at the end of such a day, `later` names it with the day of that close, or with `null` when it has
  none. A day on which only such coins are held is no point. Today is not among these days: a coin without a price
  today stands in `missing` of `recordWorth` (§3.18).
- **`moved`** says that units of the coins that count came or went since the point before, also when a purchase and a
  sale cancel out.
- **`steps`** has the days on which `against` changes, from the first point on, each on its own day even when that
  day is no point.
- **`since`** goes back from the last point while the difference stays above, below or at 0, and gives the first day
  of that run, or `null` for the day when it reaches the first point. A day without a difference ends the run. The
  answer is `null` when the last point has none.

Examples, with one Bitcoin close a day from the first date on:

| Entries and closes | Points |
|---|---|
| €100 for 1 on 1 January and €30.01 for 0.3 on the 3rd; 0.65 sold on the 5th. Closes 100, 90.005, 101, none, 120, 80; today is the 7th, at 80 | The value is €100, €90, €131.30, €78, €52 and €52, against €100 twice, €130.01, and then €65.01. The 4th is no point. Less than paid since the 6th. |
| €100 for 1 on 1 January; sold on the 2nd; €60 for 0.5 on the 4th. Closes 100, 110, none, 120, 130; today is the 6th, at 130 | The value is €100, €0, €0, €60, €65 and €65. The 3rd is a point without a close. More than paid since the 5th. |
| €100 for 1 on 1 January; the 2nd's transfer of 1 arrives as 0; €60 for 0.5 on the 3rd | `against` is €100, €0 and €60. |
| 2 sold on 30 December that no purchase covered; €50 for 1 on 1 January; €100 for 3 on the 3rd | `against` is €0, €0 and €150. |
| €100 for 1 on 1 January and €45 for 0.5 on the 8th. Closes 100 and 90, then none; today is the 10th, at 90 | Points on the 1st, 2nd and 10th. The steps are €100 on the 1st and €145 on the 8th. |

Property tests: the last point is `recordWorth`; a day up to which no unit was left uncovered equals `recordWorth`
of the record cut after that day, at that day's closes; each day's `against` is that of the last step at or before
it; no point before today lies on a day without a close unless nothing was held; the order of storage changes
nothing, and no amount has more decimals than the currency.

### 3.20 What the chart draws — `rangesOf`, `worthView`, `ageBands`, `worthDrawing`, `worthByYear` (ADR-0072)

A range of the record's chart chooses days of §3.19 and changes none of their figures. What it looks like and why it
never touches the headline: `docs/UX.md` §7.

- **A range** begins its months or years before today, clamped (§8), and never before the first purchase. It is offered
  when that beginning lies after the first purchase; `all` always is. A first purchase dated after today counts as
  today's.
- **The pace** follows the days from the beginning to today (`WORTH_PACE`): every day, then a point a week, then one a
  month.
- **A week's point is its last day that has one**, Monday to Sunday, and a month's likewise. It keeps its own date and
  its own close.
- **Points at any pace**: the first and the last day of the range, the highest, and each day with a movement together
  with the point before it, when the range has at most `WORTH_MOVES` such days. Without that, €1,000 bought on one day
  would climb over a month in the picture.
- **`highest`** is the highest value of every day in the range, drawn or not, and the earliest of equal ones. It is no
  price: what was bought in between counts. It is `null` when nothing was worth anything.
- **`steps`** begins with what had been paid by the range's first day, dated on that day even when it has no close, or
  with the record's first point when that is later.
- **`ageBands`** divides each point's value by age. A purchase belongs to the band of its full years as of today (§8),
  on every day drawn, also when it was sold since. The oldest band comes first, and one without a value on any point is
  left out.
- **A band's cents.** For each coin, the units are added up from the oldest band on, and each running total is valued and
  rounded as in §3.18. A band gets its total less the one before. The last total is the coin's own value, so the bands
  add up to the point's `value` exactly and none is below zero.
- For today's point the bands take the last closes and the units held now, as the headline does (§3.19).
- **`worthByYear`**, the table beside the chart, has a row for each calendar year of purchase of which units of a coin
  with a price are held, a year without a cost too. The oldest year comes first, and `years` are the full years of its
  oldest purchase still held. `unknown` counts a row's purchases whose cost nobody knows, and `invested` leaves them
  out. When that is all of the row's `purchases`, `invested` is 0, and the screen says that it is not known and not €0,
  as it does in the foot when that is so of every row. A row with both kinds gives the cost that is known, and the
  screen says how many units have none (§3.17). A row's cents follow the bands' rule with years in place of bands, so
  the rows add up to the foot, which is `against` and `value` of `recordWorth` (§3.18). It is `null` when nothing held
  has a price.
- **The table opens** by itself when it has at least two rows and the value is over eight times what was invested.
  Exactly eight times stays closed. This value counts the units of unknown cost: the chart draws them too, and beside
  them the other years are as hard to read.
- **The lines in euros** stand at the multiples of one step, from the first to the one at or above the highest amount,
  so there is always at least one. The step is 1, 2, 2.5 or 5 times a power of ten and a whole amount: never under 1,
  and 2.5 only from 25 on. It is the smallest of which the most lines asked for reach the highest amount, which is the
  larger of `highest` and every `against` in `steps`. Whole and different amounts never give two lines one name.
- **The dates** follow the days from the range's beginning to today. Over 700 days they are each 1 January, one on the
  first day too; from 46 to 700, the first of each month after the first day; up to 45, every day.
- **A date's `place`** says which steps name it: a step of n takes the dates whose place n divides. A year and a day
  count back from the newest, which has 0 and is always named; their steps go from 1 to their number. A month's place is
  its number less 1 and its steps are 1, 2, 3, 4, 6 and 12, so a step of 3 names January, April, July and October. The
  picture takes the smallest step whose names fit.
- **`worthDrawing`** gives all of it as places. An amount becomes its part of the axis, from 0 to 1 at the highest
  line, half to even at six places, and a date its days since 1 January 1970. A part is a place on the picture and
  never a figure. The axis begins at least a day before today, so a record bought today stands at its right edge. The
  dates still begin with the range. It is `null` without a point.

Every day has a point up to 29 December 2026, all values are equal, and only the first day has a movement:

| Beginning | Days | Pace | Points |
|---|---|---|---|
| 24 November 2025 | 400 | day | 401 |
| 23 November 2025 | 401 | week | 59 |
| 28 June 2021 | 2,010 | week | 289 |
| 27 June 2021 | 2,011 | month | 68 |

From 1 October 2025 with no close on Sunday the 12th, the first points are 1, 5, **11** and 19 October.

0.001 BTC bought on 1 June of 2024, 2025 and 2026, at €45,886.13 on 29 December 2026: the running totals 45.88613,
91.77226 and 137.65839 give €45.89, €91.77 and €137.66. The bands of 2, 1 and 0 years have €45.89, €45.88 and €45.89.
Rounded one by one they would add up to €137.67.

| Highest amount | Lines at the most | Lines |
|---|---|---|
| €0 or €0.01 | 2 | 1 |
| €4.50 | 2 | 5 |
| €45 | 2 | 25 and 50 |
| €1,005 | 2 | 1,000 and 2,000 |
| €5,043.21 | 2 | 5,000 and 10,000 |
| €5,043.21 | 4 | 2,000, 4,000 and 6,000 |

| Beginning, with today 30 December 2026 | Days | Dates, with their places |
|---|---|---|
| 15 December 2022 | 1,476 | 2023 (3), 2024 (2), 2025 (1), 2026 (0) |
| 28 January 2025 | 701 | 2026 (0) |
| 29 January 2025 | 700 | the 23 months from February 2025 (1) to December 2026 (11) |
| 14 November 2026 | 46 | 1 December (11) |
| 15 November 2026 | 45 | 46 days, with places from 45 to 0 |

On 8 January 2026, with 2 lines at the most: €50 against €40 on the 1st, €80 against €40 on the 5th and €60 against €70
on the 8th. The lines are 50 and 100, at 0.5 and 1. The values stand at 0.5, 0.8 and 0.6, the steps at 0.4 and 0.7, and
the highest is the second point.

Property tests: the points are days of the record, ascending, each date once, with the first and the last of the range;
`highest` is one of them and at least every day in the range; each point's `against` is that of the last step at or
before it; the bands add up to each point's `value` to the cent and none is below zero; the rows of the table
add up to its foot; there are 1 line to the most asked for, each whole and each different, and only the last is at or
above the highest amount; every step names dates that are evenly spaced; each part times the highest line is its amount
to half a millionth of that line, and the parts of the bands add up to the point's within 0.00001; the order of storage
changes nothing.

---

## 4. Country profile (consumed by the core, authored in `packages/content`)

```ts
type CountryProfile = {
  code: CountryCode; name: string;
  currency: CurrencyCode; locales: string[]; numberFormatLocale: string; dateFormatLocale: string; timezones: string[]; englishConfidence?: 'medium' | 'low';
  taxYear: { start: 'MM-DD'; end: 'MM-DD' };        // e.g. 01-01 / 12-31; UK 04-06 / 04-05
  computationModel: { kind: 'per-lot' } | { kind: 'portfolio-wide' } | { kind: 'wealth-snapshot'; date: 'MM-DD' };
  holdingRule: HoldingRule;                          // the default for new plans in this country
  holdingRuleOverrides: Array<{ acquiredFrom: CalendarDate; rule: HoldingRule; note: string }>;   // enacted rules that depend on the acquisition date; empty until built (docs/JURISDICTIONS.md §2)
  holdingRuleConditions: string[];                   // sentences the app cannot verify; where they show: docs/JURISDICTIONS.md §2
  holdingRuleSentence?: string;                      // the rule in one sentence, the profile's holdingRuleWords.sentence; absent where it has none
  lotRule: 'fifo' | 'lifo' | 'average' | 'pooled' | 'specific' | 'unspecified';
  lotScope: 'global' | 'per-venue';
  card: JurisdictionCard;                            // short, sourced, dated (schema in docs/JURISDICTIONS.md)
  status: { version: number; changedOn: CalendarDate; changeNotice: string | null; lastReviewed: CalendarDate; nextReviewDue: CalendarDate };
};
```

The core never reads the content package directly; the shell passes it the core's `CountryRules`
(`packages/core/src/schema/country.ts`), which `countryRules(profile)` in `packages/content` maps from
the profile without parsing it on the device (the shell boots on that mapping's generated
`packages/content/rules/<code>.json`, ADR-0049): CI validates the files, and the package's tests parse
every mapped profile with `CountryRulesSchema` (ADR-0031). The authored type is `CountryProfile` in
`packages/content` (`docs/JURISDICTIONS.md` §2), whose `status` also holds `confidence` and
`reviewedBy`. Rule: the app never claims a benefit the country does not give. With
`holdingRule.kind === 'none'` the hold phase is still a hold, "tax-free from" disappears, the
sellable-now line disappears, and the card says every sale is a taxable event.

---

## 5. Templates (starting points)

Templates are content (`packages/content/templates`), validated by a schema, never personalised, never
called recommended. Each has `id`, `name`, `oneLine`, `riskLabel`, `explanation` (why someone would
pick it, what can go wrong; paragraphs separated by a blank line, at most five sentences each), `coins`, `split`, `sellWindow | null`, `references`,
`validUntil?`, `drawdowns`. A template holds no `expectations`, and the strict content schema refuses them: a multiple of the money put in is a projection (`docs/LEGAL.md` §3.6). `holdingRule` is always taken from the user's country at setup; `monthlyAmount`,
`firstBuy`, `startingAmount` are always the user's.

`drawdowns` holds one fall per coin, in the order of `coins` (`drawdown-coins`), each a coin's intraday high to its intraday low
(`coin`, `high`, `low`, `fall` in whole percent; `basis: 'close'` when the fall runs from its highest to its lowest
daily close instead, the schema shared with the cycles file) with its `source` on the facts allow-list (and a
`lowSource` when one request to that series cannot reach both ends, or to run to today for a coin
that has not regained its high), its `publisher` and its
`accessed` date, no later than `lastReviewed` once the owner signs the template off
(`accessed-after-review`, `packages/content/README.md`). The card composes its dated band from them
in the plan's formats, each coin's ticker before its signed fall and the window that holds every
fall, from the earliest high to the latest low, not each coin's own dates (in the UK's formats: "BTC
−78% and ETH −82%, each high to low between 10 Nov 2021 and 21 Nov 2022"). An explanation names no
fall without the day, month and year of its high and low. The core never reads `drawdowns`; the
validator checks its sources and dates.

The `oneLine` and the explanation write each date as `{date:<field>}`, a path to one of the template's date fields:
`lastBuy`, `validUntil`, `sellWindow.opens`, `sellWindow.closes`, `sellWindow.exitBy`, `references.<field>` and
`drawdowns.<COIN>.high` or `.low`, `<COIN>` a ticker of `drawdowns` (`templateDatePaths` in
`packages/content/src/template-dates.ts`; the onboarding fills them with `fillTemplateDates` and `format.date`, the
rule is `docs/CONTENT-STYLE.md` §4). A date only the text names is a text-only field of `references`: the Cycle plan's
`secondThird` 2029-08-01 and `lastThird` 2029-10-01, which the loader keeps out of the core's references, so a plan
never copies them (decided 2026-11-15).

| id | Name | Coins / split | Sell window | Risk label |
|---|---|---|---|---|
| `btc-only-hold` | Bitcoin only, no sell window | BTC 100 | none | High risk · single asset |
| `two-coins` | Two coins, no sell window | BTC 70 / ETH 30 | none by default; user may add one | High risk |
| `cycle-plan` | Cycle plan | BTC 40 / ETH 30 / SOL 15 / LINK 15 | opens 2029-06-01, closes 2029-10-31, exitBy 2029-12-31; lastBuy 2028-06-01; references peak 2029-09-01..2029-10-31, halving 2028-04-15; `validUntil` 2028-06-01 | Very high risk · time-bound bet on a cycle |
| `accumulate` | Three coins, no sell window | BTC 50 / ETH 30 / SOL 20 | none | Very high risk |

Names and explanations follow `docs/CONTENT-STYLE.md` §6 (named for the structure). When a template's
`validUntil` has passed, the app asks for dates instead of filling them (port of `recDatesOk`:
`templateDatesUsable(template, today)` is `today < validUntil`, so on `validUntil` itself the dates are
no longer filled). A plan edited away from a template keeps `templateId` for history but is labelled
"your own plan".

- `planFromTemplate(template, start)`: the coins, the split and the references come
  from the template, and a dated template's `lastBuy` and sell window while its dates are usable;
  otherwise the user's `lastBuy` (`dates-needed` without one) and window (or none). `expectations` is
  `{}` on every plan started from a template; numbers a prototype file brought stay the person's own
  (§7), and a stored plan keeps what it holds (ADR-0011). The holding rule,
  the amounts, the first buy, the buy day and the currencies are the user's; `acceptEarlyOpen` records
  that the user kept a window opening before the last purchase passes the rule. Any other invariant the
  choices break is `invalid-plan` with the plan's issue codes. The Cycle plan meets this in Germany: its
  window opens on 2029-06-01, one day before its last purchase (2028-06-01) passes the one-year rule, so
  the onboarding asks the German user to accept it; with Portugal's 365 days the two dates coincide.
- The buy day at setup is the first buy's day of the month, and 28 when the first buy falls on the
  29th to the 31st (`buyDayOf` in `packages/app/src/features/onboarding/model/setup.ts`): the first
  slot is the first buy itself, every later slot falls on the buy day (§3.1), so no month is skipped.
  The onboarding asks for the last buy only when the template's dates cannot be used: it gives none,
  its dates have passed, or the first buy the user typed is after its last buy; the plan then takes the
  user's last buy and no sell window (`needsLastBuy` in the same file).
- The custom path ("Your own coins", after the templates) starts from no template: the user picks the
  coins and the split on plan's coin editor, then the amounts and the dates on its amount-and-dates
  editor, and each step is read by the same `coinSplit` and `schedule` that Settings saves with, over a
  base plan of the chosen country (`basePlan` and `startCustomPlan` in the same file). The plan has no
  `templateId`, no references or expectations and no sell window (Settings adds one); its buy day
  follows the first buy as above until the user picks one in the select.
- The order of the onboarding steps: country, starting point, then the amounts and dates on the
  template path or the coins and then the amounts and dates on the custom path, then on both paths the
  sentence (`why`), the reminder and the summary, whose Start writes the plan. The plan's id is made
  once with the draft and is also the calendar file's UID. The amounts-and-dates step goes on only once
  the plan would start (`checkPlan` in the same file runs `startPlan` or `startCustomPlan` without
  writing), so every refusal, the early window's acceptance among them, comes before the sentence; Start
  runs it again with the time of the tap as `riskAcknowledgedAt`. A later step (the sentence, the
  reminder or the summary) whose plan can no longer be built, because the day moved on, goes back to
  the amounts-and-dates step and drops the reminder chosen for the old dates; its Continue asks the
  later steps again.
- `followsTemplate(plan, template)`: the same template id, the same coins in any order and the same
  split, and for a dated template the same `lastBuy` and window; a template without a window lets the
  user add one ("none by default; user may add one"). Otherwise the UI says "your own plan".

---

## 6. Validation of user actions

| Action | Rules (each a test) |
|---|---|
| Save an entry | `saveTransaction(draft, context)`, one row per coin as the Log form: a row with neither amount nor units is skipped, a row with only one is `amount-and-units` (as the prototype; its words: `docs/CONTENT-STYLE.md` §3, "Record on the Log"), no row left is `no-coins`; for `held` (§2.2) a row needs positive units and its amount may be empty (null) or 0 or more, an amount without units is still `amount-and-units`, and a fee is `fee-not-allowed`, so no fee is split for it, while every other kind still refuses units alone and an amount of 0; the coin is the plan's or already has entries (`unknown-coin`); units carry at most 10 decimals (`units-precision`); `dca` requires a `slot` the plan has, or the one the edited entry already carries (`slot-required`, `unknown-slot`), and a slot the edited entries do not carry must be open: not skipped (`slot-skipped`) and not recorded by another live `dca` entry (`slot-done`), so a month is never recorded twice or both recorded and skipped by hand (an exchange import may store several monthly buys of a coin for a month, §3.13 step 5: the form edits each of them in its month, and a new monthly buy for that month is `slot-done`); other kinds take none (`slot-not-allowed`); the fee is not negative (`fee-negative`); the note holds at most `ENTRY_NOTE_MAX_LENGTH` characters (`note-too-long`) and the venue at most `VENUE_MAX_LENGTH` (`venue-too-long`), each with `max`, so a longer one is named instead of reaching the store's schema (the form's fields hold no more); the fee is split by amount with the largest remainder at the currency's minor unit, or at the fee's own decimals when finer; for `sell`, when the save leaves more units of the coin sold than bought, or more of them unmatched, than before (§3.7): the units sold per coin `<= min(heldUnits(coin), heldOn(coin, the sale's date))`, the entries being edited left out (`sell-exceeds-held`, with both figures; the form names the sale's date), so a sale dated before its purchase is refused, while an edit of a sale imported short that leaves its units and date as they were (a note, a fee, a venue) saves; then any save that would leave a recorded sale uncovered is refused by `uncoveredSale` (§3.7; the form names that sale by its own date, whether it is dated before or after the entry saved, and a sale the save stores, `written`, as above), and one that would leave a recorded move's fee beyond the units held is refused as that move's (`fee-exceeds-held`, with `held`, `fee` and the move's date; the form names the move, never a sale), and any that would leave more than `MAX_ENTRIES` live entries, and more than before it, by `overCap` (`too-many-entries`, with `max`; §9), so the next export of the plan reads back; an edit that adds no live entry, a delete and a tombstone are never refused by it, even over the cap, and an edit that fills a new coin row counts that row (at the cap, filling the empty ETH row of a BTC-only extra buy is refused). A save is never refused for a venue: before `Save` the Log form names the earliest stored move the entries the save stores leave short outside its destination (`movesLeftShort`, §3.7, read on the entries `saveOn` stores), and saves. An edit keeps each row's own entry (id, `createdAt`, `source`, but a `one-tap` row whose units change in value saves as `manual`, §2.2) and soft-deletes the edited entries no row takes (`rowEntries`, under Edit a transaction); the result is the entries to store. With no plan stored (everything deleted in another tab) nothing is saved, so no entry is stored without its plan: a new entry says so by Save, an edit ends as one whose entry was deleted (`docs/CONTENT-STYLE.md` §3). Saving a month's new buy clears that month's session drafts, the undated one and the one dated its due day (ADR-0020). |
| Edit a transaction | The Log form opens a row (§3.9) with its first item's note, its fees summed, and its items' venue when they share one; items at different venues open the Venue field empty, under a line that names them (`editedVenues`; `docs/CONTENT-STYLE.md` §3, "Edit an entry"), so it never reads as if all were at the first one's; `keepUnchanged(saved, { current, draft, editing, changed: changedFields(initial, current) })` runs on what `saveTransaction` returns. Each form row carries the entry it was loaded from (its source); a field the person leaves unchanged takes the source's value, whatever id or coin the saved entry ends up with. The save gives each filled row its entry with `rowEntries(rows, editing)`: first, a row whose source has the row's coin keeps that entry (its id, `createdAt` and `source`); then a row without one (added in the edit, its coin changed, or a draft whose rows name no source) takes the first edited entry of its coin that no row took, in the edited entries' order, else a fresh id; the edited entries no row took are soft-deleted. So the row a person clears is the entry that goes, and a kept sale keeps the time it was logged, which orders same-day sales for the lots (§3.7). Per row, only a kept `one-tap` entry whose units the row changes in value turns `manual` (`savedSource`, §2.2): in a one-tap month of three coins with one row's units changed and one row cleared, the changed row's entry turns `manual`, the cleared row's is soft-deleted and the third keeps `one-tap`. The form opened on a `one-tap` row shows a line that names what the one tap filled and asks for the units from the exchange's confirmation (`docs/CONTENT-STYLE.md` §3, "Edit an entry"). Venue, note and fee stay per entry: a grouped edit sets them on every entry only when the person changes the field (the fee then split as above); a row the edit adds has no source and gets no fee while the fee is unchanged; an amount or units equal in value to the source's keep the text it stored (§2.2). An edit that changes nothing gives back the row's entries apart from `updatedAt`. With nothing being edited (a new transaction) `keepUnchanged` gives back what the save returned, its prefilled fee kept. The shell saves on the entries as stored when its write queue reaches the save (`saveOn`); an entry being edited that is no longer live there (another tab deleted it) saves nothing, so an edit never brings it back. An edit of a purchase (fewer units, a later date, another coin) that would leave a recorded sale uncovered is refused (`sell-exceeds-held`, §3.7), and the form names that sale by its coin and its own date, whether it is dated before or after the entry (as in Save an entry; its words: `docs/CONTENT-STYLE.md` §3, "Edit an entry"); one that would leave a later move's fee beyond the units held is refused as that move's (`fee-exceeds-held`, §3.7). An edit of a purchase's venue alone is never refused: one that leaves a stored move short outside its destination saves, and the move's fee then comes from the destination (§3.7, ADR-0055); the form names that move before `Save` (`movesLeftShort`, as in Save an entry), each row first on its own entry and its venue kept while the Venue field is unchanged. |
| Fill a form row | `fillRow(field, row, coinDecimals, currency)`, the three-way fill of ADR-0034 (port of the prototype's input handler): units edited, `price = amount / units`; price edited, `units = amount / price`; amount edited, the price from the units when they are given, else the units from the price; with all three typed, the field typed last stays and one other is recomputed (an amount or units edit derives the price, a price edit the units). A units or price edit beside no amount fills it, `amount = units × price` half-even at the currency's minor unit (0.002 at 60,000.12 fills 120.00); an amount that rounds to 0 is not filled (1 × 0.005 fills nothing, 1 × 0.006 fills 0.01), and an amount edit or a zero amount is never filled. Units round toward zero at the coin's decimals (at most 10), the price half-even at `PRICE_FIGURES` significant figures, or at the currency's minor unit when that keeps more, as one division (`quotientSignificant`), so a coin under a cent never derives a price of 0 (10 for 813,008 PEPE is 0.0000123); an edit's implied price is the same division of the stored amount and units; a zero amount, or an empty or zero field the rule divides or multiplies by, leaves the row as it was (the prototype wrote 0 units for a zero amount). In the entry form a derived field is never read as a source: an edit whose own text is empty, zero or unreadable leaves the derived text as it is (a pause), an edit that reads while the derived field's other source does not blanks that text and keeps it derived until the source reads again, and so does a units or price edit whose filled amount would round to 0. A derived amount shows 2 decimals, and an amount the person typed, even zero or unreadable, is never filled over. The live price fills the price field half-even at `PRICE_FIGURES` significant figures, or at the currency's minor unit when that keeps more (73,732.759 fills 73,732.76, 0.2734 stays 0.2734, a coin at 0.0000123 never fills as 0), and units the form fills from it come from that rounded price and are derived too, so a new amount recomputes them and never the price; typing into the units ends the derivation. Derived units reach the draft with their amount only when the amount and the price both read as positive; a row that shows derived units without that backing passes them with no amount when they read as positive, and otherwise passes its amount beside them (units that round to 0 read as none), so the save refuses it (`amount-and-units`) as it refuses one field alone, and no row whose amount or units read as positive is skipped. A derived amount reaches the draft only when the units and the price both read as positive; otherwise the row passes the amount alone when it reads as positive, else the units alone, so the save refuses it (`amount-and-units`), or skips it when nothing shows. The price the form fills on a new purchase (`dca`, `lump` or `extra`; never a sale, an edit, coins added or a move) is the price read as it opened on the opening day (today, also when Today's `Bought on <buy day>` opens the form dated the buy day) or later, and on an earlier full date the coin's reference close dated exactly that day (the exact-date lookup of §3.13), never a neighbouring day's, rounded as the live price is; in a USD, GBP or CHF plan, the euro close times the ECB's rate of that day, a weekend or holiday taking the last rate before it, at most 4 days (`rateOn`, §3.11), so a close with no rate in reach fills nothing (`packages/app/src/features/log/lib/dated.ts`). A close whose day the dataset marks `from: "USD"` (§3.11) adds the FX part to the credit in any plan currency and, under the close line, one line naming those coins by ticker at that day's rate (`closes.usdLine`). The closes come from `packages/data` alone (`packages/app/src/lib/closes/file-closes.ts`), the rates beside them, while `PUBLISH.display` and `PUBLISH.csv` are on and for a coin `listedForPlan`, read once per open form at its first earlier date and kept for that form; a failed read is asked again at the next date change. A close fills the price and the units derived from the row's amount, never the amount: units typed beside a close leave it empty. The close line names units as the close's only for rows whose units are derived from the close and backed by an amount that reads as positive; typed units, none, and derived units blanked or paused are the person's. A row whose price is still the fill (not derived, and the opened text, the close filled, or empty) follows every full date change; with no close that day, or none read, its price and the field derived from it are emptied directly, the marker kept, since an edit to empty pauses; back on the opening day or later the opened price returns and the fill runs from it, unless that would change a field the person typed. A typed or derived price, a sale and an edit are never touched; a cleared or partly typed date changes no price; the session draft holds no price the form filled (a close, or the live price the opening day brought back; ADR-0020), and a restored draft follows the same rule. |
| One-tap | at least one coin priced; otherwise fall back to the form with amounts prefilled. The tap records what the screen showed or nothing: in the write's turn the shell re-derives the open action from `actionsNow` on the plan as stored, and when its planned amount differs (`compare`), its parts differ from the parts shown (`sameParts`: the same coins in the same order, amounts equal by `compare`) or the plan pays in another currency than the one shown, it writes nothing and refuses with `plan-changed` (another tab changed the amount, the split or the currency, a replace included); otherwise it records the re-derived action. A tap whose rows would take the plan past `MAX_ENTRIES` live entries refuses with `too-many-entries` (`overCap`, as the Log's save), counted before the prices, so a coin without a price does not open the form first; nothing is written, Today says so in a toast and opens no form, since the tap would take the plan past the cap (a smaller buy can still be saved on the Log). |
| Skip a month | slot exists and is not `done` and not skipped already (`unknown-slot`, `slot-done`, `slot-skipped`); note optional, at most `NOTE_MAX_LENGTH` characters (`note-too-long`, with `max`; the field holds no more); skipping a `late` slot clears its lateness. `unskipMonth(plan, skipId, now)` is the undo, offered by the toast for 8 s (`UNDO_WINDOW_MS`): it removes that skip, so the month is open again; an id the plan does not have leaves the plan unchanged. |
| Pause | `from <= until` or open-ended (`pause-order`); no overlap with another pause, end days included (`pauses-overlap`); note optional, at most `NOTE_MAX_LENGTH` characters (`note-too-long`, with `max`); once buying ended, `buying-over`, as for Resume (no screen would show the pause and nothing could end it); pausing does not touch existing entries; a slot that is `done` inside a pause stays `done`. The shell's "Pause from today" (`packages/app/src/features/plan/actions.ts`) runs on the plan as stored in the write queue's turn; when a pause there already covers today (another tab paused first) or buying there has ended (another tab ended buying) it writes nothing, reloads the plan as stored and succeeds, where `pausePlan` would refuse it (`pauses-overlap`, `buying-over`). |
| Resume | sets `until = today − 1 day` on the pause in effect today, else on an open-ended pause still to come; a pause that covered no day before today is removed; with neither, `not-paused`; once buying ended, `buying-over`, also on the end day under the pause it ended in (the end wins over the pause, §3.5). The shell's "Resume" on the Plan screen (`packages/app/src/features/plan/actions.ts`) runs on the plan as stored in the write queue's turn; when nothing there is left to end (another tab resumed first, or ended buying) it writes nothing, reloads the plan as stored and succeeds, where `resumePlan` would refuse it (`not-paused`, `buying-over`). |
| End buying today | `lastBuy = today` (if a slot is due today and not done, it stays actionable), `endedBuyingOn = today`; the sell window is kept; refused before `firstBuy` (`before-first-buy`), after `lastBuy` or once ended (`buying-over`). The shell's "End buying today" on the Plan screen (`packages/app/src/features/plan/actions.ts`) runs on the plan as stored in the write queue's turn; when buying there has already ended (another tab ended first) it writes nothing, reloads the plan as stored and succeeds; a refusal writes nothing and reloads it too. Its toast offers the undo for 8 s (`UNDO_WINDOW_MS`): `undoEndBuying(plan, before, now)` puts `before.lastBuy` back and clears `endedBuyingOn`, with the stamp of §3.15, on the plan as stored; a plan whose `endedBuyingOn` or `lastBuy` is no longer `before.endedOn` (changed in another tab since), or that the restored last buy would leave with a `planIssues` issue, refuses (`plan-changed`), nothing is written and the toast says so. The shell restores only the latest end, on a plan only this tab has written since: the domain store keeps, beside each of its last 64 plan writes, the stamp it replaced, the plan's id, `lastBuy` and `endedBuyingOn` (`ownPlanWrites`, in memory, forgotten by Delete everything and its Undo); the undo refuses (`plan-changed`) when a plan write since the end came from another tab, changed `lastBuy` or `endedBuyingOn` (a Settings save of a later last buy, which clears the end, then a second end), or replaced the plan's id (an import that replaces the plan), and the toast says the earlier last buy was not put back. The end hands the toast its stamp (`endedAt`) and the plan's id, and the undo walks back from the stamp stored (`packages/app/src/lib/store/domain.ts`); this tab's own writes since that leave all three as the end wrote them (a skipped month) keep the undo, and a write that keeps the plan's stamp (an Add missing import that adds only entries) is not counted as a plan write. A known case: a backup of this same plan written after this same end, taken back in, leaves the Undo standing, because it is the same end. |
| Delete entry | `deleteEntries(entries, before.ids, before.at)` (soft delete) and `restoreEntries(plan, entries, ids, before, now)` (the undo); the shell takes `before = slotsAtDelete(plan, entries, ids, now)` in the same write as the delete, on the plan and entries as stored: `before.ids` are the entries among `ids` still live, the only ones the delete writes and the undo restores (one another tab deleted first stays its delete); `before.at` is the stamp the delete writes (§3.15); `before.slots` holds each deleted `dca` entry's slot, whether it was skipped, and the other live `dca` entries recording it; its toast offers the undo for 8 s (`UNDO_WINDOW_MS`) and runs it on the plan and entries as stored when its write queue reaches it; a deleted entry written again since the delete (its `updatedAt` or `deletedAt` not `before.at`, which in M1 only a replace does, §3.13, from any tab and whatever its clock, also on a snapshot that had not yet seen the delete) refuses the undo (`changed-since-delete`), nothing is restored and the toast says the data was replaced (known limitation in M1, #130: a replace in another tab in the same millisecond as the delete writes the same stamp, so the undo cannot tell it apart and restores; the per-row write identity of sync, an M5 candidate, closes it, `docs/ROADMAP.md` M5); a deleted `dca` entry whose slot was skipped (`slot-skipped`) or recorded by another live `dca` entry (`slot-done`) since the delete, which `before` did not hold, refuses the undo, nothing is restored and the toast says why; a slot that already held a skip or another entry at the delete (a prototype import can leave both) does not refuse it; a delete whose purchases or coins added (`held`) cover a recorded sale is refused (`sell-exceeds-held`), nothing is written (the shell runs `uncoveredSale` on what `deleteEntries` returns, in the same write) and the toast says deleting the row's entries would leave that sale, named by its date, without the units it sells, so they stay; a delete whose purchases or coins added (`held`) cover a move's network fee is refused the same way (`fee-exceeds-held`) and the toast says deleting the row's entries would leave that move, named by its date, without the units its fee takes, so they stay, its words by the row's kind (`deleteRefusalTitle` in `packages/app/src/features/log/lib/row-refusal.ts`): a purchase row names the purchase, a `held` row its Coins added entries, counted; an undo that would leave a sale without the units it sells refuses (`sell-exceeds-held`) and the toast says restoring would leave that sale, named by its date, without them, or, when the sale left short is the one restored (`written`), says so of that sale, and one that would leave a move's fee beyond the units held (`fee-exceeds-held`) says restoring would leave that move, named by its date, without the units its fee takes, or, when the move left short is the one restored (`written`), says so of that move with no date; the Undo toasts count the row's entries, all but the restored move's own, which is the whole row; a row whose restore leaves its own sale short is counted too, one entry worded as restoring that sale and several as the sale among them, whatever made it short, a change since the delete or a backup imported short (`undoRefusalTitle`; the words: `docs/CONTENT-STYLE.md` §3, "Delete an entry"); an undo that would leave more than `MAX_ENTRIES` live entries (entries added since the delete leave no room for the ones it restores) refuses (`too-many-entries`, `overCap`), nothing is restored and the toast says restoring would take the plan past the cap; `before.currency` is the plan's pay currency at the delete (null with no plan), held with the rest of `before` in the toast's memory and never stored, and an undo on a plan whose pay currency differs from it (a change of country or Currency & data's "Change to" since, ADR-0053) refuses when any entry it would restore holds an amount or a fee (`currency-changed`, `currencyMoved` in `packages/core/src/actions/undo.ts`), since an entry carries no currency and its amount would read as the new one: nothing is restored or converted, and the toast says the entries stay deleted, were recorded in the old currency and are logged again only if they were paid in the new one, while entries with neither (held coins without a cost) restore as before; after the window the tombstone remains for sync and is purged after 90 days. |
| Edit the plan | `savePlan(services, fields, opened)` (`packages/app/src/features/settings/actions.ts`): Settings' Plan tab sends the amounts and dates the person changed, Coins & split the coins and the split together once either changed, Hold & sell the holding rule (an own rule equal to the country's goes as the country's, so its acquisition-date overrides still apply, `docs/JURISDICTIONS.md` §5) and the sell window (none, or its three dates in order, `sell-window-order` under the later date), each with the plan as the tab opened it; the fields go onto the plan as stored in the write queue's turn, so another tab's change to the other fields is kept, and the save's stamp follows §3.15; a field it sends that another tab changed since the tab opened the plan refuses with `plan-changed` and the plan as stored, writes nothing, and the tab then shows that plan and says so; `planIssues` on the plan they make refuses with every issue and writes nothing; no changed field writes nothing; with no plan left (deleted in another tab) nothing is saved. On a plan whose buying was ended, a last buy day other than the one stored clears the end (`endedBuyingOn` becomes null, so `lastBuy` stays the end day while it is set, §2): buying runs to the new day, and the months between the end and the edit read as any months past an edited last buy day do; an edit that leaves the last buy day keeps the end. A refused `plan-too-long` names the half that refused it: more than `MAX_SLOTS` buys, or a last buy more than 20 years after the first (a plan with no monthly amount has no buys, so only the years refuse it). A window that opens before the last buy passes the holding rule (§2.1), whether a later last buy on the Plan tab or a rule or window on Hold & sell causes it, shows a notice with both dates and an acceptance; the tab sends the window with `acceptedEarlyOpen` once it is ticked, and a save without it is refused on the acceptance and writes nothing. The Plan tab sends the window only then, as the tab opened it, and never otherwise, so another tab's move of the window is kept. A stored acceptance holds for the last buy (Plan tab) or the rule and dates (Hold & sell) it was given for, which then ask nothing; changing any of them asks again, unticked. On Coins & split, a plan coin with live entries whose id the coin list does not hold for its ticker (another CoinGecko id, or no coin under that ticker) has no Remove, and a note under its share says why (§3.11); its share can be 0 %. |
| Change country | `changeCountry(plan, profile, now, currency)` re-derives the holding rule and the rule version (formats in the shell), and the pay and display currency as `currency` says (ADR-0053; §2.1 wins over this row): `'keep'` leaves both as they are, `'country'` sets both to the profile's; it never converts an amount. `currencyQuestion(plan, entries, profile)` says when the person is asked: the profile's currency is not the pay currency and a live entry holds an amount or a fee; it returns both currencies and the count and the first and last dates of those entries, else null. Logged amounts are relabelled only on the person's answer; with null no question is asked, the change runs with `'country'`, and the currencies follow the country, so the plan's own amounts (`monthlyAmount`, `startingAmount`) take the new currency as typed, which the confirmation's currency rows show before the person confirms, with a row for each of those amounts that is not zero ("€300 becomes £300. Check it in Plan."). When `currencyQuestion` is not null the confirmation asks it: "Keep EUR" or "Change to GBP", two cards with nothing chosen, under them the line that a plan holds one currency; confirming with no answer is refused next to the cards, as the rule tick is, and the summary relabels nothing until "Change to" is chosen. With any live entry, a block above the confirm button offers the current country's tax-year files (Your data's export, under its own export line) before the rules change. `changeCountry` returns what changed for the confirmation, the holding rule among it for explicit confirmation (rules compare field by field), and any invariant the new rule breaks, such as a sell window that now opens early; a new holding rule drops the window's `acceptedEarlyOpen`, given under the old rule, and the same rule keeps it. `changeCountryOf(services, rules, opened, acceptEarly, currency)` (`packages/app/src/features/settings/actions.ts`) runs it on the plan as stored in the write queue's turn, with the answer the screen gave, or null when it asked none: stored entries that now need a question the screen never showed (another tab logged an amount) refuse with `plan-changed`, and an answer the stored entries no longer need stands, since `'keep'` relabels nothing; a country, a currency, a holding rule, a sell window or a last buy (the window's early opening is measured from it) that another tab changed since Currency & data opened the plan refuses with `plan-changed` and the plan as stored, and writes nothing, and the section then shows the change on that plan with every tick and acceptance cleared, or, when that plan is already in the chosen country (whatever its holding rule), has nothing left to change and closes; a window the new rule opens early is stored with `acceptedEarlyOpen` only once the person ticks the notice's acceptance, otherwise the change is refused with its issues (the new currency's or rule's invariants, fixed in Plan or Hold & sell); nothing changed writes nothing. The confirmation lists each change, names the rule being replaced (the person's own or the old country's) and the new country's, waits for a tick before replacing it, and, when no question is asked and the plan has a live entry, says logged amounts stay as typed. Without the plan's country's rules on the device it cannot tell the person's own rule from that country's, so the section offers no change until they load, as Hold & sell disables that card. |
| Change pay currency | `changePayCurrency(plan, currency, now)` in the core. While the plan's pay currency differs from its country's, Currency & data shows a line saying so and a "Change to GBP" button (the country's currency), so a wrong "Keep" is fixed without changing country again; nothing is converted. `changePayCurrencyOf(services, opened, currency)` (`packages/app/src/features/settings/actions.ts`) runs it on the plan as stored, with the display currency following when it equalled the pay currency (§2.1); a country or a currency another tab changed since the section opened the plan refuses with `plan-changed` and writes nothing, and a plan already in that currency writes nothing. The change has no undo yet; one is decided (2026-11-10, #86) and is specified here before it is built. |
| Record a move | `saveMove(draft, context)` (`packages/core/src/actions/moves.ts`) writes one `move` entry (§2.2, ADR-0054) from a `MoveDraft`: coin, date, `from` (null: no venue named), `to`, `sent`, `received` and note; amount, fee and slot are null. Its checks, in order: units sent and received above 0 (`amount-and-units`, the safety check, since the form refuses 0 before saving); the coin is the plan's or already has entries (`unknown-coin`); both at most 10 decimals (`units-precision`); received at most sent (`received-exceeds-sent`); `to` other than `from` (`same-venue`); the note at most `ENTRY_NOTE_MAX_LENGTH` characters (`note-too-long`) and each venue at most `VENUE_MAX_LENGTH` (`venue-too-long`), each with `max`. Then the units sent are at most the units held just before it in the matching order (§3.7, `runningHeld`, the entries being edited left out; a new move comes after every stored move of its date), not `heldOn` (`move-exceeds-held`, with `held` and `sent`; the form names the move's date): a move takes out only its fee, so a later sale it leaves covered never refuses it (`docs/research/move-step-2026-11-09.md` §2, Q9). The check is no worse than before (§3.7): an edit that keeps the coin is refused only when the units it sends beyond those held just before it, at its new date, exceed what the stored move sent beyond the units held before it, over the same other entries, so an edit of a move that a sale dated before it left short saves while its units do not grow (a note, a venue, fewer units), and one that raises them is refused; the stored move's excess is the baseline only in its own coin, so an edit to another coin is judged as a new move of that coin (any units beyond those held refuse it). Then `uncoveredSale` refuses a fee that leaves a sale short (`sell-exceeds-held`; the form names that sale by its date) or a move's fee beyond the units held (`fee-exceeds-held`, with that move's date; the form names a later move's fee, or, when `written`, the fee of the move it saves, a new move or an edit whose fee no unit is left for by date or in total), and `overCap` a move past `MAX_ENTRIES` live entries (`too-many-entries`). An empty `to` throws a RangeError; the form never sends one. A source that holds fewer units than sent is not refused: `sourceShort(entries, draft, except)` gives the units it lacks at the move's place on its date (§3.7, `venueUnitsAtMove`: before the date's sales), null when it holds them, with the move being edited (`except`) left out so its own units count back at its source, and kept at its place among the date's moves; the move form's source cards and `Fill in all units` read the same figures. `matchLots` looks for the units `sourceShort` names in the units held anywhere but `to` (§3.7): it takes all of them when it finds them all there; when it finds some or none, it takes what it finds, the part of the fee it cannot find there comes from `to`'s own pieces and leaves the coin (ADR-0055), and the units received it cannot find stay the move's `unmatched`, never taken from `to` and never refused. `sameMove(entries, draft, except)` names a live move of the same coin, date, venues, units sent and units received, never a deleted one and never the move being edited, so the form can say so before a second is saved. An edit keeps the move's id, `createdAt` and `source`, stamps it after its stored stamp (§3.15) and soft-deletes the other edited entries. Before `Save` the form runs the save on the draft: when the scope rule lists the draft (`moveShortfallOf`, §3.7) it says how much the Log holds outside `to` on that day and how many fewer than sent, in place of the short-source line's second sentence, and under global lots the short-source line shows only then (a listed draft's source always holds fewer than it sends, so the line shows whenever the draft is listed); it also names the earliest stored move the draft leaves short (`movesLeftShort`). A refused draft names neither. |
| Edit or delete a move | the Log's row of a move offers Edit, which opens the move form on it and saves through `saveMove` (§3.9), and Delete with the 8-second undo, as Delete entry. A delete gives back the move's fee in the coin, so it never leaves a sale short; a move's undo is bounded by `uncoveredSale` like any entry, its fee counted as units out (`fee-exceeds-held` when no piece of the coin covers it). A move the scope rule lists says on its row how many units the Log shows outside its destination and how many fewer than it sends (§3.9), and its Edit shows the lines of Record a move. |
| Import prototype data | see §7. |

---

## 7. Migration from the prototype (`localStorage['dcaplan.v1']`)

The importer lives in `packages/core/src/import/prototype.ts`, is pure (takes the parsed JSON), and
doubles as the golden-test fixture source.

| Prototype (`version: 4`) | Proof of Calm |
|---|---|
| `settings.base` | `payCurrency` |
| `settings.quote` | `displayCurrency` |
| `settings.coins[] { id, name, gecko, dec, color }` | `coins[] { id, name, geckoId, decimals, color }` (the prototype's `normCoin()`: the four recommended coins, with the decimals of `docs/DESIGN.md` §5, when the file lists none; a coin with entries but missing from the list is added; a coin the file gives no usable `gecko` takes the page's own catalogue entry for its ticker, its name and decimals where the file gives none (the 22 other coins of the page's `CATALOG`, whose ids are the coin list's), else its ticker in lower case, as `normCoin()` did) |
| `settings.split` | `split` (values to `Decimal` at 4 dp; the sum is normalised to exactly 100 by adjusting the largest share, the first on a tie, by the rounding residue of at most 0.01, the prototype's own tolerance, and the import report says so if it did; a larger gap is the plan's `split-sum`) |
| `settings.monthly`, `settings.initial` | `monthlyAmount`, `startingAmount` (to 2 dp) |
| `settings.firstBuy`, `dcaDay`, `lastBuy` | `firstBuy`, `buyDay`, `lastBuy` |
| `settings.holdDays` | `holdingRule: { kind: 'days', days, effect: 'exempt' }` (rounded to whole days, at most 36,500; 365 when not positive; the import never guesses a country; the user confirms the country, below, and may switch the rule to the country's) |
| `settings.sellFrom`, `sellTo`, `exitBy` | `sellWindow` (null if any is empty; a window that opens before the last purchase passes the rule is kept with `acceptedEarlyOpen`, since the prototype allowed it) |
| `settings.peakFrom`, `peakTo`, `halving` | `references` |
| `settings.expect { bear, base, bull }` | `expectations` |
| `settings.taxNote` | dropped (free text; the import report mentions it) |
| `settings.strategy` | `templateId: 'cycle-plan'` when the prototype's `isRecommended` test holds, else `null` |
| `purchases[] { id, kind, date, coin, eur, units, fee, note, slot }` | `entries[]` with `amount = eur` (the prototype's field is named `eur` whatever the currency), money to 2 dp, units to 10 dp (half-even, from the number as written), `fee: null` when null/empty (or negative, or unreadable), `source: 'import-prototype'`; ids are kept when they match `^p[a-z0-9]+$` (the first of duplicates), otherwise taken from fresh ids the shell passes; an entry without a coin, a finite amount and units above zero after rounding, or a date is dropped; only the prototype's own kinds map (`dca`, `lump`, `extra`, `sell`): any other, `held` included, becomes `extra` with its fee, since coins added (`held`, §2.2) come only from this app's form, its backups and an exchange's import (§3.13); a `dca` entry without its month becomes `extra`; a note is cut at 500 characters |
| `checks { sell1, sell2, sell3 }` | `sellChecks { part1, part2, part3 }` |
| `meta.theme`, `meta.range`, `meta.lastBackupAt` | device preferences (`range` 7, 30, 90, 365 to `7d` … `1y`; `lastBackupAt` from milliseconds to a UTC instant) |
| older shapes handled by the prototype's `normalize()` (`lumpSteps`, `dcaSplit`, missing `firstBuy`) | port the same tolerance: `initial = Σ lumpSteps.eur`; `split = dcaSplit`; `firstBuy = earliest purchase date` |

`importPrototype(json, { planId, country, countryRuleVersion, ids, now, today })` returns
`{ plan, entries, prefs, report }`, or `not-prototype` (no `purchases` list) or `invalid-plan` (each
issue as `path: code`, such as `monthlyAmount: no-amount`) or `invalid-entries` (the ids of the entries it
built that `EntrySchema` does not read, §3.13). The report lists every adjustment as a
coded note (`ImportNote`, one per kind, with counts for entries), which the shell words; the defaults
the prototype itself merged under a file are applied silently, as it did. `recogniseImport(json)` tells
a Proof of Calm backup from a prototype export. Settings' import takes the file chosen or the text pasted into
its paste box (the DCA plan page's export copied whole), read by the same path; a pasted backup is read as a
backup. It (`docs/CONTENT-STYLE.md` §3) passes the plan's
country when a plan exists, otherwise the one the user chooses in onboarding's country step (`docs/JURISDICTIONS.md` §3),
and applies the result through `applyImport` in either mode, as a backup (§3.13); the device preferences
are written only when the file's plan is taken (no plan, or `Replace everything`), never by `Add missing
entries only`. That mode keeps this plan, so its report keeps only the notes with a count, those on the file's
purchases: the others describe a plan it does not take. It adds nothing, with an empty report, when the file's
`settings.base` differs from this plan's `payCurrency` (§3.13). A purchase it adds of a coin this plan does not list is
stored, as from a backup (§3.13 adds by id and month, whatever the coin; §3.6 shows that coin after the plan's
coins; §6 "Save an entry" edits it), and the report names each such coin with the purchases added, alphabetically;
the plan's coins stay as they are, except that a coin of the file's plan whose id the coin list does not hold for its
ticker joins this plan at 0 % (§3.13), and the report says so; entries of a ticker this plan holds as another coin are
not added, and the report counts them. A plan taken words the defaulted last buy and the clamped buy day with its own
`lastBuy` and `buyDay`.

Golden tests: `packages/core/test/golden/` holds four synthetic exports built by `tools/golden/states.ts`
(`two-coins`, `cycle-plan`, `sell-window`, and `late-in-sell`, a month left open in the sell window). The
owner's real export never enters git; pasted into Settings on the owner's own device, it is read as these
are. For each, expected outputs of `slots`, `slotStatuses`, `portfolio`, `eligibility`,
`transactions` and `planTotals` (and the actions, Today's lead, the phase and the sell tranches) are produced by running
the prototype's own functions in Node (jsdom, the clock fixed at noon UTC in a UTC process, the network
refused, the prices seeded into its cache), stored as JSON, and compared with the core at 2 dp for money,
8 dp for units, exactly for dates and statuses. The prototype keeps its code in one IIFE, so the harness
adds one line at its end, in memory, that hands the view functions out; the functions run unchanged. The
import of each synthetic state must need no adjustment. `apps/web/e2e/prototype-golden.spec.ts` pastes each
export at its `today` with its prices and checks Today's lead and Portfolio's invested amount and value
against the same files (the desktop project only; the paste flow runs on the whole matrix).

The country change has no prototype counterpart (the prototype has no country), so its fixture is derived by
hand and lives outside the generated ones: `packages/core/test/country-change/fixture.ts` holds 14 monthly
buys across 29 Feb 2024 with each buy's eligibility day under Portugal's and Germany's rules worked out by
hand, a sell window, and the three profiles as `countryRules` maps them (an app test holds them equal to the
content's profiles); `packages/core/test/country-change/country-change.test.ts` runs PT to DE, DE to PT, PT
to XX and XX to DE against it.

The tax-year export (§3.13) has none either, so its fixtures are derived by hand too, in
`packages/core/test/tax-year/`, each CSV worked out from its fixture's comments and recomputed by the review, never
written by running the code. `pt-fixture.ts` holds a BTC and ETH plan under Portugal's rules (FIFO per venue, 365
days) with a cross-venue sale, a sale before a lot passes the rule, a lot with no recorded cost, one at cost 0, an
unmatched imported sale and a one-tap purchase; `pt-2026.csv` and `pt-2027.csv` are its per-lot files, compared by
"the PT fixture gives the expected CSVs" in `packages/core/src/export/tax-year.test.ts`. `gb-fixture.ts` holds a
pooled plan with sales in 2025-26 and on 2027-03-20, a purchase on 2027-04-06 inside the 30-day window, a lot with no
recorded cost and a one-tap purchase; `gb-2026-27.csv` is its raw listing, compared by
`packages/core/test/tax-year/gb.test.ts`. France's cessions file (`fr-fixture.ts`, `fr-2026.csv`) and the Netherlands' snapshot file
(`nl-fixture.ts`, `nl-2026.csv`) are described with their functions in §3.13 and compared in
`packages/core/src/export/tax-year-cessions.test.ts` and `packages/core/src/export/tax-year-snapshot.test.ts`.

---

## 8. Date rules (summary; the policy is ADR-0018)

- `today` is a `CalendarDate` computed by the shell from the device clock and the user's timezone
  once per render; the core never calls `Date.now()`.
- Instants are ordered by the moment they name, whatever their offsets (`compareInstants`: 10:00+02:00 is
  before 09:00Z), never as strings.
- `addMonthsClamped(date, n, anchorDay?)` clamps the day (31 Jan + 1 month = 28/29 Feb) and keeps the
  anchor day, so 31 Jan → 28 Feb → 31 Mar; `addYearsClamped` clamps 29 Feb to 28 Feb; `addDays` is
  exact; `daysBetween(a, b)` is `b − a` in whole days on the proleptic Gregorian calendar (no DST
  effects, because calendar dates have no time).
- `ageOn(from, on)` is a purchase's age in whole years, months and days: the most whole months that
  `addMonthsClamped` fits, always from the day of purchase, then the days left over. Bought on 29 February
  2024, on 28 March 2025 it is 1 year and 28 days old, and on 29 March 1 year and 1 month. On the day of
  purchase and before it the age is zero.
- `fullYears(from, until)` dates each completed year with `addYearsClamped`, `until` included.
  `leapYearBefore(acquired, 365)` names the leap year whose 29 February makes a rule of 365 days end the
  day before a full year: 2024 for a purchase of 1 March 2023, whose 365th day is 29 February 2024 and
  which is a year old on 1 March. It is `null` when both fall on one day, and for a rule of any other length.
- `firstWeeks(first, today)` gives the weeks, Monday to Sunday, from the first purchase's to today's. They end on
  `addMonthsClamped(first, 1)`, when the chart begins: 28 February 2027 for a first purchase of 31 January. From that
  day on it gives `null`. A first purchase dated after today counts as today's. While the first purchase and today lie
  in one month, the days of another month are `null`.
- Holding periods in `days` are counted in calendar days from the purchase date; in `years`, eligibility
  starts the day after the anniversary.
- Tests cover: month ends, leap years (2028 is one; 2100 is not), `buyDay` 28 in February, DST
  transition days in Europe/Lisbon and Europe/Berlin (the shell's `todayIn(tz)` must not shift),
  UTC-offset boundaries around midnight, and the 29 Feb anniversary.

---

## 9. Constants (one module, all tested at their boundaries)

| Name | Value | Used by |
|---|---|---|
| `MAX_SLOTS` | 240 | plan invariant |
| `NOTE_MAX_LENGTH` | 200 characters | a skip's or a pause's note: the plan schema, `skipMonth`, `pausePlan` and the skip sheet's field |
| `ENTRY_NOTE_MAX_LENGTH` | 500 characters | an entry's note: the entry schema, `saveTransaction`, `saveMove` and the entry form's field |
| `VENUE_MAX_LENGTH` | 40 characters | an entry's venue and a move's `to`: the entry schema, `saveTransaction`, `saveMove` and the entry form's field |
| `MAX_ENTRIES` | 10,000 live entries | a plan's entries: the backup schema and `applyImport` (§3.13), `saveTransaction`, `saveMove`, `restoreEntries` and the one tap (§6) |
| `IMPORT_MAX_BYTES` | 50,000,000 bytes (50 MB) | the import file Settings reads, and the text of the CSV file inside a chosen ZIP (the ZIP reader, `docs/ARCHITECTURE.md`): above the 36.8 MB a full plan's backup weighs at the most (every note at 500 characters, each escaped to six bytes), about 4 MB without notes |
| `IMPORT_MATCH_DAYS` | 15 days | an exchange import's months: a due date's reach either side, which also bounds the dates a typed monthly buy claims by its amount (step 2 reads the months), and the starting amount's reach, up to `firstBuy` + 15 days, over its purchases and (2026-11-23) the sales it reaches, which the starting line and the uncovered sale's item name (§3.13, steps 3 and 4) |
| `IMPORT_TYPED_DAYS` | 3 days | an exchange import's typed and tapped dates: a hand-recorded entry's claim either side of its date (a monthly buy's only when its month has no purchase date of its coin in the file), a starting amount's claim (a live `lump`, hand or one-tap) either side of its date, walking the dates as near its amount as the coin's monthly part, as a ratio (rule G; a lump at the part takes its nearest date alone), and a one-tap estimate's reach before its date (§3.13) |
| `IMPORT_RECORDED_CHECKS` | 12 Log rows | an exchange import's preview, for each line that asks for a change: the rows of `looks recorded already` whose delete it plans again to say so, and the starting line's rows of lumps whose change it plans again (§3.13, "Lines that ask for a change"); each costs two plans, before and after importing first, so the cap went from 24 to 12 to keep the preview's work where it was: on a five-year weekly file of two coins, 520 purchases over 120 hand monthly buys, the checks took about 540 ms at 24 rows in one order, 990 ms at 24 in two and 520 ms at 12 in two (one plan about 19 ms, no coverage), and the test took at most 2.15 s across seeds 1 to 8 under the full suite with coverage (measured 2026-11-14) |
| `IMPORT_ESTIMATE_CHECKS` | 6 Log rows | an exchange import's preview, the estimate line's rows of one-tap estimates whose change it plans again, once each, before importing (§3.13, "Lines that ask for a change"); at 520 movements the worst state of the `IMPORT_REMEDY_MAX_MOVEMENTS` row, which describes it and owns its figures, took 939 to 942 ms with 12 estimate rows and 781 to 783 ms with 6, so the cap is 6 and that bound was lowered to 400 |
| `IMPORT_REMEDY_MAX_MOVEMENTS` | 400 movements | an exchange import's preview checks no line that asks for a change in a larger file, neither a row of `looks recorded already`, the starting line nor the estimate line (§3.13, "Lines that ask for a change"): past it no line asks for a change, the estimate line, which shows only when its check passes, goes too, and nothing says the checks were skipped, while the lines the plan gives alone still show at any size (`packages/core/src/import/exchange/plan-remedy-start.test.ts` pins the bound). The preview runs the checks once per pinned preview, memoised (`packages/app/src/features/settings/components/exchange-import.tsx`), never on every render: it pins the plan, the Log and today when the file is read, when a choice changes or when a refusal pins it again, so another tab's write, a plan change or a new day reach the snapshot, not the checks: about 27 plans at 12 rows and 6 more for the estimate rows. Every figure below was measured on a desktop only. Before the estimate line, on a desktop without coverage, two coins and a Log typed by hand every month, the checks took 505 to 557 ms at 520 movements (five years weekly, or 260 days daily; one plan 24 to 30 ms), 659 to 666 ms at 600, 976 to 981 ms at 730, 2,364 to 2,370 ms at 1,460 and 7 to 9 s at 3,652 (five years daily), and the starting line's check added about 35 ms. With the estimate line, on the same desktop without coverage, three runs of three calls (measured 2026-11-14), four states, each built at exactly the movement count named, two coins: (1) the hand-only Log: a weekly file from 1 Nov 2021 and a hand monthly buy of each coin on each month's first purchase date (92 entries at 400), `looks recorded already` at its cap of 12 rows in two orders, no estimate or starting check: 359 to 365 ms at 400 movements, 394 to 398 ms at 420, 423 to 424 ms at 440 and 515 to 518 ms at 520; (2) the lump state: (1) with a starting amount of 1,000 bought in the first week and a hand row of lumps dated 12 Nov 2021 in place of November's buys, 11 rows of `looks recorded already` and the starting line's one lump row in two orders: 359 to 365 ms at 400, 396 to 397 ms at 420, 423 to 424 ms at 440 and 509 to 513 ms at 520; (3) the late state: the plan's first months (40 at 400), five fills of each coin a month, every other month tapped and bought on its 19th, the months between typed by hand on their 1st, 12 rows of `looks recorded already` and the estimate rows at `IMPORT_ESTIMATE_CHECKS` (6): 169 to 170 ms at 400, 179 to 183 ms at 420, 189 to 190 ms at 440 and 227 to 232 ms at 520; (4) the worst state: a starting amount bought on 1 Nov 2021 and the plan's last 24 months with up to 11 dates each of both coins, taken date by date across the months up to the bound (8 or 9 dates a month at 400 and 420, 9 or 10 at 440, 10 or 11 at 520), every other month tapped on its 10th and bought from its 17th, the months between and every earlier month but the first typed by hand on their 1st, and a hand row of lumps (120 entries): `looks recorded already` at its cap of 12 rows in two orders, the estimate rows at their cap of 6 once, and the starting line's one lump row in two orders: 599 to 600 ms at 400, 632 to 633 ms at 420, 655 to 660 ms at 440, 781 to 783 ms at 520, and 939 to 942 ms at 520 with 12 estimate rows checked. So 400 is the largest round figure that keeps every measured state at about 600 ms or under on the desktop that measured it; a phone is several times slower, about 1.5 to 3 s by that factor. The starting line checks up to `IMPORT_RECORDED_CHECKS` rows of lumps, but every measured state holds one, so a Log of more lump rows that fail is not measured |
| `LOG_PAGE` | 12 | Log "show all" threshold |
| `LOG_WINDOW` | 100 | Log transactions shown at a time after "show all" |
| `STRIPE_CROWD` | 400 | purchases with a stripe of their own; above it a stripe is a month (§3.16) |
| `UNDO_WINDOW_MS` | 8000 | every toast but the update prompt, which has none: the Undos (a delete, a skip, End buying, Delete everything), the one tap's Edit, and the save and failure toasts |
| `TOMBSTONE_TTL_DAYS` | 90 | sync purge |
| `RED_DAY.sevenDay` | −10 % | §3.11 |
| `RED_DAY.fromHigh90` | −30 % | §3.11 |
| `RED_DAY.episodeClearDays` | 7 | §3.11 |
| `RED_DAY.coverDays` | 7 | §3.11 |
| `RED_DAY.keptDays` | 365 | §3.11 |
| `BACKUP_SNOOZE_DAYS` | 90 | §3.11 backup banner (ADR-0004) |
| `CHART_RANGES` | 7d, 30d, 90d, 1y, all | Portfolio |
| `WORTH_RANGES` | all, 5y, 3y, 1y, 6m, 1m | the record's chart (§3.20) |
| `WORTH_PACE` | 400 and 2,010 days | up to the first a point a day, up to the second one a week, beyond it one a month (§3.20) |
| `WORTH_MOVES` | 40 days with a movement | up to so many in a range, each is a point with the one before it (§3.20) |
| `PRICE_FIGURES` | 4 | §6 the entry form's price: the live price, the price `fillRow` derives and an edit's implied price; §3.13 the CSV's price |
| `QUOTE_FIGURES`, `QUOTE_DP` | 10, 10 | `apps/web/lib/prices/precision.ts`: `/api/prices` and `/api/history` write CoinGecko's floats half-even once at ten significant figures, never at fewer than ten decimals (`fromFloatSignificant`), so a price of 0.1 or more is written as at ten decimals and one under 0.1 keeps ten figures (3.123456789e-7 is 0.0000003123456789, 4.2e-11 is never 0); the coin chart marks a buy at the same rule (§3.14) |
| `PRICE_TTL` | live 60 s client / 600 s server (one upstream call per 10 minutes, ADR-0006 and ADR-0036); history daily | shell |
| `REVIEW_INTERVAL_MONTHS` | 12 | §3.12 |
| `REVIEW_SNOOZE_DAYS` | 30 | §3.11 the annual review's `Later` |
| `UNDER_REVIEW_MONTHS` | 12 | §3.12 |
| `POOLED_MATCH_DAYS` | 30 days | §3.13 the tax-year raw listing under the `pooled` lot rule: the purchases after the year's end that the UK matches to a disposal within it (TCGA 1992 s. 106A; `docs/JURISDICTIONS.md` §7.4) |

---

## 10. Errors as values

Core functions never throw for user-caused conditions. They return `Result<T, E>`
(`packages/core/src/result.ts`) with a closed union of error codes per family and the data the UI
needs to phrase the message: `ActionError` for the actions of §6 (`sell-exceeds-held` and `fee-exceeds-held`, each
with the date of the sale or move it names and `written`, §3.7,
`move-exceeds-held`, `unknown-coin`, `slot-done`, …), `TemplateError`, `BackupError`, `PrototypeImportError`, `ExchangeFileError` and `ExchangeImportRefusal` (`too-many-entries` with
`entries` and `max`, `invalid-entries` with `ids`, the entries the schema refuses and an id more than one
entry holds; §3.13) and the simulator's
`SimulationError` (`invalid-split`, …). The shell maps codes to localised copy. Programmer errors
(violated invariants) throw. The invariants of the stored entities are coded issues
(`PLAN_ISSUE_CODES`, `ENTRY_ISSUE_CODES`), such as `split-sum`, `sell-window-before-eligibility` and a move's
`received-exceeds-units` (§2.2).

---

## 11. What the core does not do

No formatting (the edge formats with `Intl` per the user's country), no fetching, no storage, no
randomness, no clock, no React, no i18n strings (it returns codes and data), no tax computation
(it returns dates and flags, never amounts of tax).

---

## 12. Differences from the prototype (deliberate)

| Prototype | Proof of Calm | Why |
|---|---|---|
| floats everywhere | exact decimals, strings in storage | correctness; ADR-0017 |
| no record of coins sent between venues; every unit stays at the purchase venue | the `move` entry: units sent, units received, the fee in the coin, the units' place by lot | per-venue matching (Portugal, Germany, the US) and the units a network fee takes; ADR-0054 |
| `Date` objects, local clock | `YYYY-MM-DD` strings, `today` passed in | determinism; ADR-0018 |
| `holdDays` number | `HoldingRule` union | Germany and the US count "more than one year", Portugal counts 365 days |
| `taxNote` free text | `country` + profile | the differentiator |
| no venue on entries | optional `venue` label | Portugal matches lots per platform, Germany and the US per wallet; a label is not an exchange checklist |
| `dateHint()` counted every lot of the coin against a sale | `saleWarning` counts the units the lot matching gives the sale, in its own venue group where the country matches per venue | old coins at one platform, or lots another sale takes, do not make a sale tax-free (§3.7) |
| "recommended strategy" | templates called starting points | ADR-0009; banned word |
| the recommended strategy filled `expect` with 0.7 / 2.3 / 3.5 and showed what the total could be worth | a template holds no expectations and a plan started from one writes `{}`; numbers from a prototype file stay the person's own, and no screen shows them | a multiple of the money put in is a projection (`docs/LEGAL.md` §3.6); the numbers are the user's own or none (ADR-0011) |
| missed month nags forever | skip with a note, pause, end buying | the rule in the brief |
| `stripLine()` counted every purchase, whatever its date, in the invested figure and its share of the plan's total | the Plan's totals count an extra buy only from `firstBuy` on; Portfolio and Today count every purchase (§3.10) | coins held before the plan, recorded as an extra buy dated before it, would count against the plan's total and could show a new plan as fully invested on its first day (decided 2026-11-05); since 2026-11-06 such coins are `held` (§2.2), which the totals leave out whatever its date |
| Invested counted every purchase ever made, sold ones too, without fees | on the new screens Invested is what was paid, fees included, for the units still held (§3.17); the planner keeps the prototype's figure (§3.6) | Invested stands beside the value of what is still held, and the average price is the price at which the two are equal; ADR-0067 item 7, ADR-0072 items 9, 13 and 15 |
| no total value while a coin held has no price | on the new screens the total counts the coins that have a price and names those it leaves out, and it is compared only with what was paid for the coins it counts (§3.18); the planner has none, as before (§3.6) | one coin without a price does not hide what the others are worth |
| confirm-to-delete | soft delete with undo | fewer taps, honest history |
| hard error when the window opens before eligibility | warning the user can accept | some countries have no rule; the user may know better |
| 72-slot silent cap | 240-slot validated cap | no silent truncation |
| LINK at 3 decimals in the catalogue | LINK at 4 decimals (`packages/content/coins.json`), so the one-tap fill rounds its units to 4 places | fixed decimals per asset, `docs/DESIGN.md` §5 rule 7; ADR-0036 |
| the merge adds a file's purchases whatever its `settings.base` | "Add missing entries only" adds nothing from a file in another pay currency, and says so (§3.13) | an amount is never converted (§2.1); added as written it would be stored in the wrong currency |
| per-coin `round2` of planned parts and fees | largest-remainder split | parts must sum to the whole |
| `fee` split `round2(fee × amount / total)` | largest remainder | same |
| an amount edit recomputed the units from the price, and units and a price never filled the amount | an amount edit keeps given units and derives the price; units and a price fill an empty amount, half-even at the minor unit and never as 0 (§6) | an entry stores the amount and the units (§2.2), so the price yields; "Type 2 of the 3" holds, and a 0.00 nobody typed is never saved as a cost |
| a zero amount with a price filled 0 units; float units at the coin's decimals | `fillRow` leaves the row as it was; units toward zero (§6) | clearing a field does not wipe what was typed; ADR-0017 |
| a derived or implied price, the live price fill and the CSV's price, at `round2` | half-even at `PRICE_FIGURES` significant figures, or at the currency's minor unit when that keeps more (`quotientSignificant`, `roundSignificant`; §6, §3.13) | a coin under a cent never derives a price of 0.00 (10 for 813,008 PEPE is 0.0000123) |
| the live price filled the entry form's price whatever the date | the filled price applies to the opening day or later; an earlier date takes that day's reference close where one is published, converted at the ECB's rate on a USD, GBP or CHF plan, else empties it and the field derived from it (§6) | the live price is not what an earlier purchase cost, so a filled one would derive units or an amount the exchange never gave |
| no drawdown logic | Red day thresholds and episodes | the "no noise" promise made tangible |
| localStorage | IndexedDB + optional account | durability; ADR-0004, ADR-0019 |
| entries in the order they were added | entries in id order, the order IndexedDB returns them in; items of equal amount in one Log row (a 50/50 split) follow their ids, not the plan's coin order | one order after a reload and in every tab (ADR-0019 readings); `transactions()` sorts by amount only |
