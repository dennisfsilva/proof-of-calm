# Proof of Calm design system

> 2026-12-27: the identity in this document is superseded (ADR-0066). The look is decided in
> `docs/BRAND.md` and shown in the approved reference, `docs/design-reference/README.md`. The wordmark
> of §1, §2, the colours of §3 and §4, the typefaces and sizes of §5, the corners, shadows and motion of
> §6 and the navigation of §7 describe the planner until it leaves. For new
> work, follow the mark of §1, the app icons of §9 and the parts named "The approved look" in §3, §5, §6
> and §8. What is no matter of look holds for new work too: how numbers are set (§5), focus and touch
> (§6), and what the checks prove (§10), but for the validator of the coin colours: colour says
> how long a purchase has been held, and no longer which coin it is (ADR-0066).

How the product looks and behaves visually. There are two looks (ADR-0071 item 3): the approved one,
the default, in `packages/ui/src/styles/tokens.css` with what both share, and the planner's, in
`packages/ui/src/styles/planner.css`, which leaves with the planner. A component that hardcodes a
colour, size or font is a bug. Research with sources:
`docs/research/brand-content-education.md` (typography measured on the font binaries; every colour
pair computed for WCAG 2.2 and APCA; coin colours run through the dataviz validator). Decisions:
ADR-0005 (toolkit), ADR-0022 (charts). Voice: `docs/BRAND.md`; the mechanics of copy:
`docs/CONTENT-STYLE.md`.

## 1. Name and mark

The name is Proof of Calm (ADR-0040); nothing below depends on the letters except the wordmark.
Wordmark: "proof of calm" on one line, lowercase, set in the text family at
weight 600, tracked −0.01 em, in `ink`. The mark is the approved one, four stripes in a rounded square
(`docs/BRAND.md` §4). Every icon file shows it, the planner's too, because the icons are single files
(ADR-0071). `tools/icons/mark.ts` holds the measures each file takes, and `tokens.css` the four colours,
`mark-1` to `mark-4`.

## 2. Principles

Of the app as built; for new work `docs/BRAND.md` decides (ADR-0066). Warm paper in light, matte
charcoal in dark. One accent for "now". Coin colours as the only other colour. Tabular numerals
wherever a number can change or align. No decoration, no gradients, no illustration, no shadows
except on overlays. Colour never carries meaning alone: a sign, a label or a shape always
accompanies it.

## 3. Colour tokens (OKLCH, hex fallback)

**The approved look.** `tokens.css` owns every value, in hex, by day and by night; the names say the use:
`background`, `surface` and `wash` are grounds; `ink`, `ink-2` and `ink-3` are text; `line` is a hairline and
`line-2` a line that must be seen; `on-ink` is read on a filled button and `press` is that button under the
finger. The one colour is an age: `age-0` to `age-11`, a shade deeper for every full year held, each with
`on-age-0` to `on-age-11`, the ink read on it, and `mark-1` to `mark-4` for the mark's stripes. `field` is a large field
in the youngest shade with words in `on-age-0`: pale by day, and by night the shade itself. A strip lies on
`background`, where every shade reaches 3:1; on `surface` or `wash` some do not, and
`packages/ui/test/approved-look.test.ts` lists them. Storybook shows the shades under Foundations/Shades.

The rest of this section is the planner's.

Hue 80 at very low chroma warms the paper without tinting the inks; the charcoal keeps the same hue.

### Light

| Token | OKLCH | Hex | Use |
|---|---|---|---|
| `background` | oklch(0.967 0.007 80) | #f7f4ef | page |
| `surface` | oklch(0.985 0.004 80) | #fbfaf7 | cards, sheets |
| `surface-2` | oklch(0.945 0.008 80) | #f0ece7 | insets, inputs, table stripes |
| `surface-3` | oklch(0.920 0.009 80) | #e8e4de | selected rows, code, pressed |
| `ink` | oklch(0.220 0.005 80) | #1c1a18 | text, icons, focus ring (15.7:1 on background) |
| `ink-2` | oklch(0.470 0.008 80) | #5d5a56 | secondary text (≥ 5.39:1 on every surface) |
| `ink-3` | oklch(0.600 0.008 80) | #83807b | placeholders, disabled (≥ 3.12:1) |
| `line` | oklch(0.880 0.008 80) | #dad7d2 | decorative hairlines |
| `line-2` | oklch(0.600 0.008 80) | #83807b | boundaries that must be perceivable (3:1) |
| `accent` | oklch(0.600 0.127 75) | #ac7300 | "now" marks, the primary action fill (3.18–3.86:1: marks and fills only, never text in light) |
| `on-accent` | oklch(0.170 0.005 80) | #110f0d | text on accent (4.74:1) |
| `positive` | oklch(0.450 0.130 145) | #146720 | gains, always with a + sign (≥ 5.55:1) |
| `negative` | oklch(0.520 0.170 22) | #b63039 | losses with a − sign; destructive actions (≥ 4.75:1) |
| `focus` | = `ink` | #1c1a18 | 2 px ring, 2 px offset |

### Dark

| Token | OKLCH | Hex | Use |
|---|---|---|---|
| `background` | oklch(0.190 0.004 80) | #151412 | page |
| `surface` | oklch(0.235 0.005 80) | #1f1e1b | cards, sheets |
| `surface-2` | oklch(0.270 0.006 80) | #282623 | insets, inputs |
| `surface-3` | oklch(0.310 0.006 80) | #32302d | selected, code, pressed |
| `ink` | oklch(0.955 0.005 90) | #f1f0ec | text, icons, focus (16.2:1) |
| `ink-2` | oklch(0.790 0.007 85) | #bcbab6 | secondary text (≥ 6.81:1) |
| `ink-3` | oklch(0.640 0.007 85) | #8e8c87 | placeholders, disabled (≥ 3.91:1) |
| `line` | oklch(0.300 0.006 80) | #2f2d2a | hairlines |
| `line-2` | oklch(0.640 0.007 85) | #8e8c87 | perceivable boundaries |
| `accent` | oklch(0.800 0.120 82) | #e4b65c | "now"; may be text in dark (7.0–9.8:1) |
| `on-accent` | = `background` | #151412 | text on accent (9.8:1) |
| `positive` | oklch(0.760 0.140 145) | #74c878 | gains (≥ 6.45:1) |
| `negative` | oklch(0.700 0.160 18) | #f16f78 | losses (≥ 4.58:1) |
| `focus` | = `ink` | #f1f0ec | ring |

Rules:

- The accent is a position mark (today on the strip, the dot on the loop) or the primary action fill.
  There is no amber "late" state: a late month keeps the accent marker and says how late in words.
  There is no warning hue in the system.
- Positive and negative differ in lightness as well as hue; every signed value carries its sign
  (U+002B, U+2212) and P/L columns carry a header, so colour is never the only cue. Status colours
  are never used for chart series.
- Links are `ink` with an underline; nothing chromatic sits on `surface-3` except `ink` text.
- Implementation: `planner.css` declares each token in hex first and as `oklch()` second, the OKLCH
  values inside `@supports (color: oklch(0 0 0))`: a custom property repeated in the next declaration
  is no fallback (the last declaration wins whatever the browser can render), so the support check is
  what makes the hex values serve browsers without `oklch()`. In both looks dark tokens are declared twice, under
  `@media (prefers-color-scheme: dark)` guarded
  by `:root:not([data-theme="light"])` and under `:root[data-theme="dark"]`, so the in-app toggle
  wins both ways. In the approved look both ask for a screen, so on paper it always has its light tokens, dark on
  white, whatever the screen wears, and the page for the United Kingdom does the same; the planner prints as it always
  did (`packages/ui/test/approved-look.test.ts` and `packages/ui/test/planner-look.test.ts` hold both).
  `theme.css` maps the tokens inside `@theme inline` to Tailwind colours under shadcn's names
  (`--color-background` and `--color-foreground`; `--color-card`, `--color-popover`,
  `--color-primary`, `--color-secondary`, `--color-muted` and `--color-accent`, each with its
  `-foreground`; `--color-destructive`, `--color-border`, `--color-input`, `--color-ring`), and shadcn's `--radius`
  stands in `planner.css`; the dark variant is
  `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *))`; an inline script in
  `<head>` sets `data-theme` before paint from the stored preference, falling back to the system. The
  offline page, which the worker serves in place of the app, carries the same script; the other site
  pages carry none and follow the system theme (ADR-0045 §3 and its deviation of 2026-10-19).
- The planner's look stands in a block of its own, `packages/ui/src/styles/planner.css`, which the planner's document
  and each of the site's old pages ask for with `data-look="planner"` on `<html>` (ADR-0071 item 3). A new page of the
  site asks for nothing, loads the new app's stylesheet and has the approved look; the page for a wrong address is the
  first. Each page names its look where it is rendered (`apps/web/src/site/document.tsx`), the planner's by default. The
  page for the United Kingdom loads no stylesheet. Each selector in that block is one attribute heavier than its twin in
  `tokens.css`, so the block wins by day, by night and by choice, and
  `packages/ui/test/planner-look.test.ts` holds every value to what it was on 29 December 2026. The base layer in
  `globals.css` reads only names that both looks declare (`--type-body` and `--type-fine` with their leading,
  `--heading-face`, `--heading-weight`, `--heading-tracking`, `--selection`).
- What the two stylesheets read for their classes. `apps/web/src/app.css`, which the old pages of the site load as
  well, reads the product's components, the parts of `packages/ui` that the planner draws with
  (`packages/ui/src/styles/planner-sources.css`) and, of the web host, the planner's document and entry and the files
  that the old pages are made of. A new page adds nothing to it. A page that moves to the approved look takes its files
  off that list in the same pull request; `apps/web/src/stylesheets.test.ts` fails until it does.
  The approved look's, `apps/web/src/next.css`, goes the other way round: it reads both folders, new files included, and
  leaves out the tests, the stories and the parts that the planner alone draws with
  (`packages/ui/src/styles/approved-sources.css`). A part that the approved look takes over comes off that list, and a
  folder of `packages/app` that the new app draws with gets an `@source` in `next.css`; `apps/web/src/stylesheets.test.ts`
  fails while a file with classes that `apps/web/src/next.ts` loads, a lazy screen's too, is not read.

## 4. Coin colours and the chart palette

Validated on 2026-10-16 with the dataviz validator in all-pairs mode (any two lines may touch):

| Coin | Light OKLCH / hex | 3:1 on background / surface / surface-2 / surface-3 | Dark OKLCH / hex | same, dark |
|---|---|---|---|---|
| BTC | oklch(0.60 0.164 48) #cb5a00 | 3.82 / 4.03 / 3.58 / 3.32 | oklch(0.73 0.16 52) #f4873a | 7.35 / 6.63 / 6.00 / 5.24 |
| ETH | oklch(0.45 0.19 288) #5635b6 | 7.38 / 7.78 / 6.91 / 6.41 | oklch(0.60 0.15 295) #886acf | 4.42 / 3.99 / 3.61 / 3.15 |
| SOL | oklch(0.52 0.103 170) #007c60 | 4.74 / 4.99 / 4.44 / 4.11 | oklch(0.78 0.12 176) #50d0b4 | 9.72 / 8.78 / 7.93 / 6.93 |
| LINK | oklch(0.58 0.15 252) #287ccf | 3.90 / 4.11 / 3.65 / 3.39 | oklch(0.73 0.13 245) #59aff4 | 7.81 / 7.05 / 6.37 / 5.56 |

Validator results: light passes every check (worst colour-vision pair ΔE 8.3, BTC–SOL under
protanopia; worst normal-vision pair 17.1; all ≥ 3:1). Dark passes colour-vision separation (worst
13.0), the normal-vision floor (15.1) and contrast; it exceeds the validator's dark lightness band
(0.48–0.67) on purpose, because the lines must reach 3:1 on `surface-3` (L 0.31) and four coins need
lightness spacing to survive deuteranopia; in-band alternatives tested on the same day failed the
colour-vision checks (blue against purple ΔE 3.3–6.8), so the deviation is recorded here as a
deliberate exception. Under tritanopia SOL–LINK is weak (7.5 light, 5.5 dark); the mitigation is
structural: direct labels at line ends, a legend, 2 px lines with distinct end markers, and a table
view for every chart. The lightness order BTC > LINK > SOL > ETH in light must not change when
retuning.

Extended palette (identity dots, pills and single-series charts only; charts cap at four series and
fold the rest into the neutral "Other"): 5 magenta #a8347f / #e57bba; 6 purple #7b3b9d / #b57dd6;
7 olive #748322 / #b7c86b; 8 rose #b03557 / #f17993; 9 brown #855732 / #c4926c; 10 steel #3e799a /
#78b3d6; neutral #808080 / #a4a4a4 (light / dark). They reach 3:1 on their backgrounds but are not
pairwise colour-vision-safe, which is why four series is the cap, not a defect to retune.

The planner's chart rules (ADR-0022; the pictures of the approved look follow §8 and the corrections of that ADR):
colour follows the entity, assigned from the plan's coin order, never
cycled; one axis per chart; 2 px lines, markers ≥ 8 px, 2 px surface gaps between fills; text in
text tokens, never the series colour; a legend whenever there are two or more series; selective
direct labels; `role="img"`, an `aria-label` with the series and, on a time chart, the range, its
dates and the first and last values, with no change figure, because money bought inside the range
would read as a rise (`docs/CONTENT-STYLE.md` §3, the "Portfolio value chart" row), and a table view;
dark mode uses the dark steps above, not an inversion; the validator runs whenever the palette changes.

## 5. Typography

**The approved look.** Besley (`font-serif`) for headlines, for a single figure and for the sentence that says where
one stands; Calm Text, which is Source Sans 3 (`font-sans`), for the rest. Both are declared in
`packages/ui/src/styles/faces.css` in weights 400 to 650, which the new app's document and Storybook import. Headings
are Besley at 650 (`font-strong`). The fourteen steps, each with its line height and tracking in `tokens.css`, are
`text-fine` (13 px, the smallest), `text-small`, `text-body` (16.5 px), `text-lead`, `text-title`, `text-head`,
`text-display`, `text-hero`, `text-figure` (the figure that leads a page), `text-age` (the age that leads a purchase's
page), `text-page` (the title of a page of the public site: 40 px, then 60 px; under 400 px a tenth of the window, and with larger text
at most 12 % of it, which `PageMain` in `apps/web/src/site/page.tsx` sets), `text-intro` (the sentence under it:
20 px, then 25 px, and never larger than the title), `text-long` (a long text there: 17.5 px, then 18 px) and `text-chapter` (the heading of a
section in it: 26 px, then 32 px, and at most a tenth of the window, so with larger text it stays under the title); the last six grow from 900 px.
A heading of the second level in a long text has no step of its own: 19 px, then 21 px (`Subheading` in
`apps/web/src/site/long-text.tsx`). The landing page takes none of these for its headings. Its headline follows the
window on a phone (11 %, and 13.2 % in Portuguese, whose words are shorter) up to 50 px and 60 px; beside the second column it
follows what the column leaves of the page, up to 84 px and 96 px, so its longest line is never cut
(`apps/web/src/site/landing/first.tsx`). Where it takes three lines, its last words stand together on the third. In
English the p of one line then stands over the b of the next, so the line height is 1.16 there. On two lines it stays
1.04 or 1. On a phone the headline's margin gives the extra room back, so the headline takes nothing from the strip. The
headings of its parts are 34 px, then 46 px, and at most a tenth of the window,
or what their longest word leaves them in the left column (`part.tsx` beside it).
From 900 px a heading on the site's other pages is no larger than its column holds its longest word at, either, in the left column
(`AIR` and `HEADING` in `page.tsx`) and in a long text, so larger text cuts no heading there, and the contents list of a long page has
the same air at its right. Parts of a page stand side by side
only from 900 px, the two columns of `PageMain` at any size of text. Pricing's parts, its two offers among them, and
the exchanges and the print button of What to keep also ask for a page 42rem wide in its own text size; larger text puts them one under the other, as on a phone. At the end of the landing page the two
sentences shrink with the page, and never under the size of the running text. A word
of a section's heading or of a fold's question that is still wider than its line at 320 px with text at 200 % (such as «Responsabilidade»)
carries a soft hyphen at a syllable, written as an escape in the message, and no other word does. Such a word is a box of its own
(`unbroken`, in the same file): at every width of the page it goes to the next line whole, and breaks at its soft hyphen only where it is
wider than that line. In paragraphs and lists of
the public site the browser sets the hyphens itself, in words of ten letters and more, and only while the page is narrower than 15em, which a
phone reaches with larger text; headings, questions, tables, lists of facts and addresses are left out, wherever they stand (`PageMain`). **No column of figures is set in Besley**, whose tabular
figures line up only at weight 400: money in a column is Calm Text, tabular by default, and the class-conflict check reports `font-serif` beside
`nums`. Storybook shows the steps under Foundations/Type.

The number typography below holds for both looks; the rest of this section is the planner's.

- **Text family: IBM Plex Sans**, self-hosted from IBM's build, weights 400, 500 and 600, no italics
  (emphasis is weight), subset to Latin with `pyftsubset --layout-features+=tnum,zero,ss03,ss04,case,lnum`;
  the width axis pinned at 100 in one variable upright file. Chosen because its digits and
  operators are tabular by default, its capital I has serifs and its l a tail (so `Il1` never
  collapses in a table or an identifier), it carries U+202F for French grouping, and it reads as a
  technical document rather than a dashboard. Declared in `packages/ui/src/styles/fonts.css` (`font-weight: 400 600`,
  `font-display: swap`; `theme.css` maps it to `--font-sans`) and preloaded by the hosts' build
  (`packages/config/vite/font-preload-plugin.ts`, ADR-0045 §7). The upright subset
  weighs 34,712 bytes and the Mono 14,396 (`packages/ui/src/fonts/README.md` has the commands). Inside
  the files the families are named Calm Sans and Calm Mono: "Plex" is a Reserved Font Name, and a
  subset is a Modified Version that may not carry it (OFL FAQ 2.6 and 5.8). The typeface is unchanged.
- **Monospace: IBM Plex Mono 400** for addresses, hashes, CSV previews and code; dotted zero by
  default. Not preloaded (the hosts' font preload plugin adds only the text family's file): it never sets a first screen, and a preload on every page
  competes with the text family that the largest contentful paint waits for.
- The UK page has the approved look, drawn in `docs/design-reference/`, and loads no stylesheet and no font file.
  Its one inline style (`apps/web/lib/geo/rules.ts`) names the system part of `--typeface-serif` and
  `--typeface-text` in `packages/ui/src/styles/tokens.css`, the families after the web fonts' own. Its colours are
  the approved tokens, copied in `apps/web/lib/site/colours.json`; a test holds each equal to its token.
- No display family. Headings are the text family at 600.
- Scale (px / line height): 12 / 1.4 axis ticks only; 13 / 1.45 captions, meta and a form's refusal
  line (minimum colour `ink-2`, the refusal line in `negative`); 14 / 1.45 dense tables, a
  control's label and the description under a title (a card's, a banner's, a toast's, a choice
  card's line), and every line that carries the CoinGecko credit (ADR-0050) and the label of the
  figure that line prices; 16 / 1.5 body; 18 / 1.4; 20 / 1.35; 24 / 1.3; 28 /
  1.25; 32 / 1.2; 40 / 1.1 the portfolio number. Headings 600, letter-spacing −0.01 em. Reading measure 640 px,
  table measure 960 px. Text must survive the WCAG 1.4.12 spacing overrides without clipping, so no
  fixed-height table cells.
- `font-variant-numeric: tabular-nums lining-nums` on every number that can change, every numeric
  column and every total (a no-op for Plex, there for fallbacks); body prose keeps proportional
  figures. Stylistic sets, if used, go in one combined `font-feature-settings` list on that element.

### Number typography

1. Never hand-build a number: `Intl.NumberFormat` with the country's formatting locale and the plan
   currency; `formatToParts`, with the `minusSign` part replaced by U+2212 (ICU emits a hyphen-minus
   in en, de, pt, fr, it and nl). Digits are always Western (`numberingSystem: 'latn'`, one option in
   `packages/app/src/lib/format/digits.ts` that every formatter and the number field share): the
   generic profile formats in `und`, which resolves to the device's locale, and an ar-EG device would
   otherwise show `١٬٢٣٤٫٥` beside a field that reads only `1,234.5`.
2. Signed values always carry their sign (`signDisplay: 'exceptZero'`): `+1 234,56 €`, `−12,3 %`.
   No accounting parentheses.
3. Multiples use U+00D7 with no space: `1.89×`, `4,04×`.
4. Ranges: en dash without spaces in tables (`3–6 months`, `2013–2026`); the word "to" in prose and
   whenever an end carries a sign; localised ranges through `formatRange` (its pt-PT pattern is a
   spaced hyphen; do not "correct" CLDR).
5. Number and unit are joined by a no-break space where the locale uses one; group separators are
   whatever CLDR gives (pt-PT groups only from five digits: `1234,56 €`, `12 345,67 €`).
6. Currency symbol placement follows the locale (`12 345,67 €` pt-PT, `12.345,67 €` de-DE,
   `€12,345.67` en-IE, `€ 12.345,67` nl-BE); crypto codes after the number with a no-break space, and
   with a plain one in a Row (§8): `0.01234567 BTC`; fiat codes only when several currencies appear.
7. Fixed decimals per asset in tables (BTC 8, ETH 6, SOL and LINK 4), trimmed in prose. A coin
   entering the catalogue takes the fewest decimals, 0 to 8, at which one unit of the last digit is
   worth at most 0.01 of the quote at the review's price (ADR-0052, S5); a listed coin keeps its own.
8. Slashed or dotted zero only in monospace contexts, never in money tables.
9. Right-align numeric columns and their headers; dates in records show the year. A file for a program
   uses ISO 8601; a document for a person writes the day as people do (`docs/CONTENT-STYLE.md` §4).
   Times show the zone when they matter (`prices from 14:05 WEST`): a time is shown in the
   device's zone, and its zone's name, in the UI language, joins it when the zone's offset at that
   moment differs from its offset now, because the clocks changed in between (`lib/format` `time`).
10. Percentages: one decimal for changes, none for shares over 10 %; differences between percentages
    are "percentage points". One exception (2026-11-09): a cycle's fall read from
    `packages/content/cycles/drawdowns.json` shows as a whole percent, the data's precision, on the fall
    page's earlier falls and in the drawdowns-bar chart (#62), and a module's text quotes such a fall at
    the same precision.
11. A coin's price shows `PRICE_FIGURES` (4) significant figures, rounded half-even, and never fewer
    decimals than the currency's minor unit; trailing zeros stay, so a column reads at one precision:
    `80 123,46 €`, `1,200 €` beside `1,234 €`, `0,0000003200 €` (`packages/app/src/lib/format/price.ts`).
    Money stays at the minor unit.

## 6. Spacing, radius, motion, elevation, focus, touch

**The approved look** shares the 4 px base, the stacks, the durations, the targets and the measures below, and has
values of its own in `tokens.css`: the page's side `px-pad` (20 px, 36 px from 900 px; on the public site 56 px,
which its frame sets), one corner `rounded-control` (7 px), a main button's height `min-h-action` (52 px), a tab bar of 61 px (`--tab-bar-height`), a strip
106 px high, 124 px from 900 px (`--strip-height`), with a gap before a new year (`--strip-gap`: 3.5 px, then 5 px),
its years' names (`--strip-year`: 21 px, then 23 px) and the room of a raised stripe (`--strip-rise`: 14 px), a focus ring
2.5 px wide, with corners of 3 px on an element that has none of its own (`--focus-corner`), and one easing in and
out, `cubic-bezier(0.25, 0.8, 0.3, 1)`. The insets, the gutter, the radii, the easings, the elevation and the ring's
2 px below are the planner's, whose ring adds no corners. Storybook shows the steps under Foundations/Spacing.

- **Spacing** (4 px base): 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Aliases: `inset-sm` 12,
  `inset` 16, `inset-lg` 24 (card padding); `stack-xs` 4 to `stack-xl` 40 (vertical rhythm);
  gutter 16 on phones, 24 from 600 px. 2 px only for gaps between adjacent fills and hairline offsets.
- **Radius**: `lg` 14 (cards, sheets, dialogs), `md` 8 (buttons, inputs, menus, text chips), `sm` 4
  (tags, tooltips, cell highlights), `full` (the now dot, pills). Inner radius = outer − padding,
  floored at 4. No 2 px radii, no asymmetric corners.
- **Motion**: `fast` 120 ms (hover, toggle), `base` 180 ms (fade, expand, tooltip), `slow` 240 ms
  (sheet, dialog, page); 320 ms ceiling except a one-time chart draw-in (≤ 400 ms, once per page
  view, never on data refresh). Enter `cubic-bezier(0.2, 0, 0, 1)`, exit `cubic-bezier(0.3, 0, 1, 1)`,
  linear for opacity ≤ 120 ms. No springs, bounces, parallax, loops; nothing animates because a price
  moved; numbers do not count up. `prefers-reduced-motion: reduce` sets every duration to 1 ms,
  replaces transforms with opacity and slides with fades; the same switch exists as an in-app setting.
- **A chart while its data loads**: no loading state is added, no spinner, skeleton or shimmer. The
  chart's empty frame, busy, hidden from assistive technology and at its loaded height
  (`docs/ENGINEERING.md` §4), is the quiet state (§2: no decoration): Portfolio's value chart while
  the daily closes load, and an open holdings row's chart the same way. The frame's labels (the
  legend, the table toggle, the axis) stand unseen with it, since a toggle that opens nothing is a
  label for what is not there. Every state with nothing to draw (the closes unavailable, too few
  closes, a range with nothing, closes that end before the first entry, nothing held) keeps the frame's
  place, unseen, with one line at its top in a polite status slot mounted empty with the section, so
  the line is spoken once when it comes, nothing moves and a focused range keeps its focus; loading
  and a drawn chart say nothing. A state known before any read (a coin outside the catalogue) shows
  its line alone, with no frame.
- **Elevation**: flat. Overlays only: light `0 1px 2px oklch(0.2 0.01 80 / 0.10), 0 8px 24px -8px
  oklch(0.2 0.01 80 / 0.25)` over the scrim `oklch(0.2 0.01 80 / 0.25)`; dark overlays use
  `surface-2`, a 1 px `line-2` border and a scrim `oklch(0.1 0 0 / 0.5)`. No hover elevation.
- **Focus**: `:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px }`, radius
  inherited; `focus` = `ink` (≥ 11.5:1 on every surface: 11.55 on dark `surface-3`, which an earlier
  version of this line rounded twice to 11.6; the offset keeps the ring off filled
  buttons); never `outline: none`; sticky bars get `scroll-padding` equal to their height plus the
  focus ring's extent outside the box (`--focus-offset` plus `--focus-width`), so a focused element
  stops with its whole ring clear of the bar. The page's top edge keeps the ring's extent plus 1 px
  (`scroll-padding-top` on `<html>`), so a field that an earlier scroll left at or above the
  window's top edge comes back with its whole ring in view. A popup that scrolls (the Sheet) clips
  at its padding box, so it gets `scroll-padding` of the ring's extent plus 1 px, since browsers
  keep scroll offsets to whole pixels (Chromium and WebKit, measured on 2026-10-26): a field scrolled into it, or a
  button Tab reaches, stops with its whole ring inside it (the keyboard e2e check). Chromium's Tab into
  a text field scrolls at most its caret's line, so the Sheet itself, on `focusin` of a text field
  (an input, textarea, select or contenteditable) that shows its ring, scrolls by the least that
  shows the whole field and ring as it takes the focus (`revealFocusedField` in
  `packages/ui/src/lib/reveal.ts`, at once, as the browser's own focus scroll); any other focus,
  a module's section heading among them, is the browser's to place (WebKit centres the heading); the
  entry form's "Venue and note" panel, once open to its height, scrolls into the Sheet the same way,
  gliding unless motion is reduced (android-small and zoom-125, 2026-11-09); the module sheet's
  sticky `Close` adds no padding, its module taking a scroll margin instead (§8). A container that
  clips its children or draws a border around them (the collapsible's panel, the segmented control,
  the tab list, the table's scroller) is padded by the ring's extent on every side, so a focused
  child's whole ring stays inside it; where the padding must not move the layout (the panel, the
  table's scroller), an equal negative margin cancels it, and that margin stays inside the parent's
  own padding (the sheet's inset, the page's gutter), so nothing scrolls sideways. A cancelling
  margin that reaches under a control keeps that control's whole target: the collapsible's trigger
  is positioned (no z-index), so it paints above the open panel, whose margin reaches under its
  bottom edge when the root has no gap, and a tap there still closes it. A script focus move onto
  an element that may sit under the tab bar (a row after "Show all", the row in a deleted row's
  place, the row an Undo restores) focuses with `preventScroll` and then calls `scrollIntoView({ block: 'nearest' })`:
  Chromium's own focus scroll ignores the padding and leaves the element partly under the bar.
  Show newer entries, Show older entries and a Go to year that moves the window focus the window's
  first row with `preventScroll` once it commits and bring the line `Entries 1 to 100 of N` to the top
  (`scrollIntoView({ block: 'start' })`); the year's list then returns no focus to its choice, which
  sits under the grown window (off-screen at zoom-125, 2026-11-25). A year the window already starts
  on keeps the focus on the choice. A move of the window drops the focus an Undo would have moved later.
  The row an edit moved to another date, or the Log's heading when that row is not shown, takes the
  focus from the closing Sheet, which focuses without scrolling; a frame later, once the Sheet's
  scroll lock has let go of the page, the same least scroll brings it into view (the row stayed
  below the fold, zoom-125, 2026-11-14). Every element this move lands on carries a top scroll margin of `stack-md` (`scroll-mt-result`;
  the header is not sticky, §7): the Log rows' toggles, the country change's result line, the
  review's result line and heading, an import's result and problem lines, the buttons an Undo returns focus to and Today's headings. An
  import's preview heading scrolls to the top of the view instead (`block: 'start'`), its margin above it: the
  preview is read top to bottom, and the least scroll left the heading on the last line above the tab bar with the
  whole preview below the fold (android-small, 2026-11-14). Elsewhere the least scroll leaves the
  margin's room above the element: without one, the country change's result line stopped flush
  with the window's top edge, with nothing above it to read it by (android-small and
  zoom-125, 2026-11-05). The entry form's alert line takes none: the form scrolls a box around it
  into the Sheet, not the line into the window.
- **Focus after an action**: when the control that ran an action unmounts, or a dialog closes after
  its action, focus moves to the element that reports the result (a result line with
  `tabindex="-1"`), never to `body`. When that unmount shrinks the document (the country change's
  confirmation above its result line), the move waits for the commit that removes the control and
  uses the script focus move of the entry above. A focus before that commit leaves the line above
  the window (android-small and zoom-125, 2026-11-05). A Cancel returns it to the control that
  opened the dialog, and closing a "Why?" sheet returns it to its link, set as the sheet's
  `finalFocus`, since Safari does not focus a pressed button; a sheet opened on a section puts the
  focus on that heading. End buying's and Delete everything's Undo put the focus on the control that
  ran the action they undo, with its ring showing whether the Undo was reached by a click, F6 or
  Tab, unless the person moved the focus while the undo ran; a refused one gives it back where it
  was before the toast. A Log row's `Delete entry` sets its target before the write and, once the
  commit has removed the row, moves the focus by the script focus move above to the toggle of the
  row now at the deleted row's index among the transactions shown, else to the toggle before it,
  else to the Log's `h1`; before that commit the row at that index is still the deleted one, and a
  refused or failed delete moves no focus. Its Undo keeps the toast's default focus return, so the
  page never scrolls to its top. Once the toast has given the focus back, a Log row's Undo moves it to the
  restored row's toggle and a skipped month's Undo on Today to the action card's heading
  (`today-action`, `tabindex="-1"`) and on Log to the screen's `h1`. Dismissing the rule-change
  notice or the red-day banner at Today's foot, or `Later` on the annual review, takes its button away
  (the review gives way to the next box on the same visit), so the focus moves to that
  same heading by the script focus move above, once the commit has removed the banner, since on a
  phone the heading is above the window once the foot has been scrolled to; a failed `Later` keeps the
  review and the focus on its button, and the toast says so. The Log's `Hide this line` under its
  title takes the set-aside line away, so the focus moves to the Log's `h1` by the script focus move
  above; a failed write keeps the line and the focus on its button, and the toast says so.
  `Mark as reviewed` on `/plan/review` gives way to its result line (`tabindex="-1"`), which takes the
  focus by the script focus move above once the commit has replaced the button; a failed write keeps
  the button and the focus on it, and the toast says so. A mark refused because another tab replaced
  or deleted the plan re-opens the page on what is stored, which takes the button away, so the page's
  `h1` takes the focus by the script focus move above once that commit is in, and the toast says so.
  Accepting the re-ask of the risk text takes its button away with no new pathname for
  the shell to act on, so the focus moves to Today's `h1` by the script focus move above. An action
  that ends in a problem with no result to show (the import of a file) moves the focus to the
  `role="alert"` line that words it, also given `tabindex="-1"`, through every button and the dialog
  alike, since an empty result line reports nothing; a read that fails (a pasted text or a chosen
  file that cannot be read) is such an action, and the alert, like the result line, takes the script
  focus move above, so it stops clear of the tab bar. When reading an import adds a step below the
  control (the country step for a file from the DCA plan page with no plan), the focus moves once to
  the step's first line, given `tabindex="-1"`, as it appears. A refused save keeps the focus on
  Save, and its `role="alert"` line announces itself; the line stays above Save, and once it has
  rendered, the line and Save, grown by the focus ring's extent, scroll into the view of the sheet
  that holds them (that scroller only, by the least that shows both, as `block: 'nearest'` would),
  so the line never pushes the focused Save out of sight (WCAG 2.4.11; the entry sheet's
  refused-save stories at android-small and zoom-125). A save refused from a field (Enter in the
  date) moves the focus to the alert line, given `tabindex="-1"`, with `preventScroll`, and scrolls
  the line, grown by the focus ring's extent, into the sheet's view by the same least scroll: the
  line sits below the fields, and a sheet too short to show the focused field and the line together
  would leave the refusal or the focus out of sight; with the focus on the line the person reads the
  refusal in view, and Shift+Tab returns to the fields. The lines a Log form shows before Save (the
  entry form's earlier-date line, holding warnings, data line and move line; the move form's fee,
  short-source, duplicate and later-move lines) show at once with no live role. The form's one polite
  status, visually hidden and placed after Save, repeats them, one paragraph per line, once the form
  has stayed unchanged for 1,000 ms
  (`SETTLE_MS` in `packages/app/src/features/log/components/form-status.tsx`), the lines showing at
  opening included and only when the set differs from the last one it took; a
  line that disappears is not spoken, and Save leaves the status alone, since the toast or the alert
  speaks. A button disabled while its action runs
  stays focusable (Base UI's `focusableWhenDisabled`), since a browser drops the focus of a disabled
  button to `body` once the action outlasts a frame; so does a button whose action can only be
  refused again (Skip after `already skipped` or `already recorded`), with `aria-disabled`. A paste
  into the import's text box grows it and can push `Read the pasted text` below the fold: after the
  paste's frame the button scrolls by the least that shows it (`block: 'nearest'`, the page's scroll
  padding keeping it clear of the tab bar), and the focus stays in the box.
- **Focus on a route change**: the first screen leaves the focus where the page starts, also after a
  redirect; each later change of pathname moves it to the new screen's `h1` (given `tabindex="-1"`
  when it has none), once a lazy screen has rendered it, and scrolls to the top. Choosing a language
  reloads the page, which starts at the document's start with the skip link first, as every page load
  does; the focus does not return to the Language select, which would need a marker stored across
  the reload (decided 2026-11-26, #537).
- **Skip link and landmark**: the first tabbable element is "Skip to content", shown only while
  focused; it focuses the one `main` (the shell's, `tabindex="-1"`) without changing the URL.
- **Names in `planner.css`**: Tailwind owns the `--radius-*`, `--text-*`, `--ease-*` and `--shadow-*`
  names, so the tokens are `--corner-sm` to `--corner-full`, `--type-12` to `--type-40` (each with a
  `-leading`), `--easing-enter` and `--easing-exit`, `--overlay`,
  `--overlay-border`, `--overlay-shadow` and `--scrim` (`--duration-fast` to `--duration-draw` stay in
  `tokens.css` for both looks: in `planner.css` they would beat reduced motion); `theme.css` turns them into the
  utilities `rounded-md`, `text-13`, `ease-enter`, `shadow-overlay` and the rest. Values this document
  left open: `stack-sm` 8, `stack-md` 16, `stack-lg` 24; the chart heights 160 (line chart), 32
  (sparkline), 20 (strip) and 8 (allocation bar), and a bar chart's row 28 (`--bar-row`, in rem so it grows
  with the text); in-app reduced motion is `data-motion="reduce"` on
  `<html>`, beside `data-theme`.
- **Touch targets**: 44 × 44 CSS px for every interactive element (WCAG 2.5.5 and Apple's 44 pt;
  4 px under Material's 48 dp), 8 px between adjacent targets, 48 px list rows (the approved
  look's Row: at least 44 px, §8), icon buttons padded to 44, inline text links exempt, and so is "Why?" inside a sentence (on a line of its own it keeps
  the 44 px height); chart hit areas ≥ 24 px around a 2 px line. The days of the approved look's FirstWeeks stand
  closer together, and on a page under 360 px they are narrower (§8).

## 7. Layout

One column. Phones: bottom tab bar (Today · Portfolio · Log · Learn) with safe-area insets, a
gear for Settings in the header, Plan reached from the strip. Desktop: top navigation with the same
four destinations, content centred at the table measure. Hero on Today: the action first, the number
beside it on wide screens and below it on phones, the strip across the bottom. Holdings rows show
the coin and the value with its P/L beneath it, so they fit a phone at 125 % text, and expand
on tap; log rows show date, kind, total and chips. Every
screen is reachable in two taps from Today. No horizontal page scroll at any width (asserted in CI).

Values this section left open, chosen in M1: the tab bar shows below 48rem (768 px at the default
text size; in rem, so larger text keeps the tab bar longer) and the top navigation from 48rem, so a
tablet in portrait gets the top navigation. The tab bar is 56 px (`--tab-bar-height`) plus the home
indicator's inset, fixed, with an in-flow spacer of its height, so the end of a page scrolls clear of
it; while one is on the page, `--bottom-bar` holds that height and the toast viewport sits above it.
A Select's open list sits over its trigger, the chosen option on the value, only while that shows
every option of up to seven, or seven of a longer list; otherwise it opens beside the trigger, above
it near the bar, scrolled to the chosen option. It stays above the bar either way: beside, its
collision padding adds the spacer's height; while aligned, both positioner margins are
`--bottom-bar` when the list would reach the bar, measured as it opens. The height cap applies only
beside, and a touch always opens it beside.
`<html>` takes the larger of `--bottom-bar` and `--toast-inset` (in `max()`, never their sum) plus
the focus ring's extent (§6) as `scroll-padding-bottom`: while a toast shows, its viewport sets
`--toast-inset` (`0px` by default) on `<html>` to the band the toast covers, measured from its top to
the bottom of the window, plus the gutter, the bar or the home indicator's inset under it included,
and measured again once its entry transition (§8 Toast) has finished, since a translate never
resizes it. The screen area's bottom padding takes the inset less the bar's spacer, and a focused element the toast covers, when it shows or when focus lands there, scrolls clear with
`scrollIntoView({ block: 'nearest' })`, so the toast never hides the focus. A modal Sheet or Dialog
paints over the toast: it stays under the scrim, out of reach, and its window waits until the last
modal has closed (WCAG 2.2.1; each popup counts in `packages/ui/src/lib/modal-layer.ts` while it is
mounted). The insets apply once the host's
viewport sets `viewport-fit=cover`. The web host sets no `viewport-fit=cover` (2026-11-25): iOS
keeps the home indicator's strip out of the viewport there, so the bottom bar clears it with a zero
inset; the mobile host (`apps/mobile/index.html`) keeps its own setting. The check on a real iPhone
install is a step of the owner's device sitting in `docs/RELEASE.md`. The current destination is marked by `aria-current="page"`,
weight 600 and a 2 px `ink` bar (above the tab's icon, under the top navigation's word, under the
Settings gear's icon), never by colour alone. Neighbouring tabs and links sit 8 px apart
(`--target-gap`, §6). The header is not sticky. Links render through the link component the app
passes, its navigation adapter; `packages/ui` imports no router.

## 8. Component inventory (shadcn on Base UI, restyled; `packages/ui`)

**The approved look** has parts of its own, in new files beside the planner's (ADR-0071 item 3). The public site
uses some of them; no screen of the app does yet. Each one's stories show it in every state built, in light and dark.

- **ActionButton**: solid (ink, `press` under a pointer) or plain (clear with an ink border, `wash` under a pointer),
  `min-h-action` high with `text-lead` at 600, or `size="small"`, 44 px high with `text-body`. Pressed, it shrinks
  to 0.98. A long label takes a second line inside it, and only a third makes it higher. Two share a row while each
  label fits in two lines, and stand one above the other where one does not: the caller's grid holds the least width,
  as in the story (`repeat(auto-fit, minmax(min(100%, 9.25rem), 1fr))`). `actionClasses` gives a plain anchor the same
  look, for a page without a script.
- **TextLink**: a link on a line of its own, 44 px high, at 600, with a faint underline that is full under a pointer;
  `quiet` is `text-small` at 500 in `ink-2`, and its words turn `ink` under a pointer.
- **IconButton**: one icon in a 44 px square, `wash` under a pointer, 0.94 pressed. Its `aria-label` is required.
- **Amount**: one sum, number of units or percentage, as the formatter wrote it. Inside an `AmountsHidden` that hides
  them, a solid bar in the colour of the words stands in its place. The page then holds no figure, and a screen reader
  hears the word that `AmountsHidden` was given. A bar is 4.6 em wide whatever the amount, or 6.6 em with `units`, for a
  number of units in a list of facts, and never wider than its line. An amount alone keeps its own room. A short one is
  then as wide as a bar, so a row that holds an amount beside a label wraps, as `Row` does: large text puts the amount
  below its label and not outside the row.
- **Steady**: words with amounts in them, which take the same room whether these are hidden or not, so nothing below
  moves. Under the words lie two invisible layers that nothing reads out: the hidden words, and the shown ones with
  every digit as a 0. Zeros leave no figure in the page, and 0 is the widest digit in both typefaces, so they never take
  fewer lines than the amounts. The caller gives the words for either state and leaves "less", "more" and the percentage
  out of the hidden ones. Every figure that comes from an amount stands in an `Amount`; a count or a date does not.
- **Choice**: one of a few, as toggle buttons with exactly one pressed, never radio buttons. The arrows move the focus,
  Enter or Space chooses, and pressing the chosen one keeps it. It fills its column. The options share one
  row, and a label of two words takes a second line inside its option. Options go to a further row, with one line
  between neighbours, only when their longest words do not fit side by side or an option would be under 44 px wide.
  The focus ring lies 5 px inside the option, in `on-ink` on the chosen one, because the group cuts its corners.
  With `even`, for the chart's ranges, the options of a row have one width and `text-small`, and the group is at most
  420 px (26.25rem) wide: six options stand in one row from 280 px on, 44 px each or more. With no room for all in one
  row, as at large text, six stand three and three, five three and two, four two and two. It suits words as short as
  "5Y".
- **TextField**: one field for a text, an amount or a date: the label, the box, the error, then the note. The box is
  `min-h-action` high with `text-body`. Its padding of 14 px at the sides grows with the text, but not past 6 % of the
  box, or Chromium cuts the first digit of its own date in a narrow one. While it has the focus its border turns `ink`
  with a line of 1.5 px close round it, in place of the ring of §6. Its `id` names the parts too: `<id>-words`,
  `<id>-error` and `<id>-note`. The error's place is always in the markup, hidden while empty, and `aria-invalid`
  alone draws a wrong field, with a thicker `ink` border and no other colour; so a page without React needs only to
  write the words and set that attribute. Over a date stands the day in words, which the caller writes; the browser's
  own field shows while it is empty, and while it has the focus where a pointer can hover. On a page without React the
  server leaves the words empty and the script writes them, at load and at each change: words from the server would
  stay when somebody changes the day before the script runs. At the right edge of a date stands a small calendar of
  our own, the same in every browser: 20 px, 28 px with text at 200 %, in the ink of the text, also while the field is
  empty or has the focus. It is a picture, hidden from a screen reader, and presses go through it. Chromium's own
  button keeps its place under it, its press and its Tab stop, and has no picture; Firefox's lies covered. The words
  and the calendar share a line where it holds both, and where it does not the calendar gives its place to the words:
  their own width decides, and no width of the window. While the words are away under the focus, it is there at every
  width; only Safari keeps no place for a calendar, so there it goes where the day being typed has no room beside it. At
  the usual text size every day has room beside the calendar from a page of 300 px on. The words wrap and the box grows
  with them. With text at 200 % and two fields side by side on a phone, a long month is wider than its place, so there
  the caller passes a short day: '3 dez. 2026' keeps every word whole in a cell of 162 px or more.
- **Mark**: the four stripes of `docs/BRAND.md` §4 at any size, with nothing drawn between them and nothing read out.
- **Strip**: the purchases still held, one stripe each, the oldest at the left, with the `line` that explains it. Above
  400 purchases a stripe is a month (`docs/DOMAIN.md` §3.16): its name says the month and how many purchases, and it
  opens what `docs/UX.md` §4 says, not the purchase whose id it has. `raised` is the id of a stripe that stands up while
  nobody touches the strip; for a purchase in a month's stripe the caller finds it through `purchases` of
  `purchaseStrip`'s stripes. What a finger, a mouse or the keys raise, the strip handles itself: `onShow` gives the
  screen that stripe's id, for the sentence above, and null once it is down. While somebody raises a stripe that has
  `open`, a link with those words stands in place of the whole `line`, the oldest purchase's age too if given there; the
  room stays. With at most nine purchases and the `words` of each, a stripe says its amount, its day and its coin on
  three lines, and no years stand below. A `bare` strip never has the row of years, and an empty one shows its `hollow`
  words. `bought` is how many of the stripes had been bought by a day that a picture beside the strip reads, null while
  none is read: a strip knows the order of its purchases and not their days. Not built: more than one stripe up at a time
  (a month, a transfer), and the pale stripe of an unsaved purchase.

  The picture is `--strip-height` high with `--strip-rise` kept free above it, where a stripe goes that stands up; that
  one is at least 5 px wide and takes its words along. From below it holds the stripes in their shades, the seams
  (solid, at 60 % and at 17 % of the ground's colour) and the stripe that stands up, out of sight until one does. The
  years stand in a row under it. A veil lies over the stripes not bought yet, in the page's ground at 76 %, from the
  middle of the gap before the first of them to the strip's right edge, over their words too, and over the row of years
  from the tick of the first year that has none yet, or from its name where that begins before the tick, so that no
  year's name is cut. It is there and
  gone at once, no stripe moves or changes its shade, and it is for the eye alone: every stripe keeps its name, and the
  list over the veil answers as before. Ticks are 1.5 px wide, 7 px long with a name and 5 without. A stripe too narrow for its
  three lines stays without, and when that is half of them or more, none speaks and the years are back. While amounts
  are hidden a bar stands for each, the day and the coin stay, and nothing moves. An empty strip is the first shade at
  26 %, and it grows when its words wrap. The server draws for 320 px and writes places and widths as parts of the
  width, which fits any page; the browser measures before the first paint and draws in px. A script changes the height
  neither of the picture nor of an empty strip, but with at most nine purchases it can take the row of years away or
  bring it in: the server settles for 320 px and text at 100 % whether the stripes speak. So a page that a server draws
  with so few purchases sets that row's room aside itself, or its strip is `bare`. A year's name that would touch another
  in letters twice as large is away on a strip narrower than 17.5rem until a script has run, and the script names at
  least as many years as were there. The picture is hidden from a screen reader. Over it and the years lies a list of
  the stripes, unseen: one named link each, or a button in a sample. So a screen reader's cursor stands where the
  purchase is, a click is the browser's own, and the focus brings the strip into sight. The one Tab stop is at first the
  stripe that always stands taller, else the newest. A `plain` strip is for a page whose script comes later: its stripes
  are words, with no button and no Tab stop, until `scriptStrip` makes a button of each. The focus ring goes round the
  whole list, 1 px outside, since ink on the darkest shades cannot be seen. On paper there is no ring, and every link
  and button covers the whole list, as before the script: laid out for the window they would reach past the sheet, and
  the whole page would be printed smaller. The picture is drawn for the sheet where the page is as wide as the sheet
  while its script still runs, as in Chromium. Firefox prints a copy on which none runs, so before every print
  `scriptStrip` draws it in parts of the width, as the server did, with years' names that fit the narrowest phone; after
  it, for the window again. That is `watchPrinted` of `picture-measure.ts`, for any picture that a page's script draws.
  In `packages/ui/src/lib`, `strip-layout.ts`, `strip-years.ts`, `strip-words.ts` and `strip-shapes.ts` say where
  everything stands, `strip-measure.ts` what the browser measures and `picture-measure.ts` when, and `read-strip.ts` how
  it answers (`docs/UX.md` §10). A page without React carries the markup that this component renders when the page is
  built, and can call `scriptStrip` of `script-strip.ts` on it. The function draws the same picture in px, again
  whenever the width or the type changes, and answers a finger, a mouse and the keys; out of sight it waits for a width,
  `rest` puts down the stripe that is read, for a page where another picture speaks next, `veil` takes the same count as
  `bought`, and at null takes the veil away, and `destroy` ends it. The
  landing page calls it for its four strips (`apps/web/src/site/islands/landing-strips.ts`).
- **AgeBand**: how long a purchase has been held, as the `lead` of its Row: 14 px high, as long as its share of the
  oldest purchase in the list, at least 2 px, in the shade of its age. Each full year is a notch in the page's ground,
  cut from below, 38 % deep and 70 % at every fifth year. It is 1.5 px wide, and 1 px when the oldest purchase is over
  seven years old or the screen has one dot per pixel. A notch less than 1.2 % of the place from the band's end is left
  out.
- **AgeRuler**: the same band at the foot of the purchase's own page, 78 px high and as wide as its place, its right end
  today. Its notches are 3 px wide and 22 px deep, 34 at five years and 46 at ten, and the newest never stands past
  93.75 % of the width. Each year's number stands 8 px above its notch, in Besley at `text-small` and 600. Multiples of
  five always show. The others always show up to four years, and beyond that from a width of 1.5625 rem (25 px) for each
  year and one more, so they also go when the text grows. From 24 years on the limit stays at 39.0625 rem, which is
  enough up to 31 years, and no purchase can be older before 2041. In `packages/ui/src/lib`, `ruler-shapes.ts` says
  what it draws, and on a page without React `scriptRuler` of `script-ruler.ts` draws another age in its place, as the
  landing page does for the answer to one date. A screen reader hears nothing of band or ruler: the age stands beside them in
  words.
- **FirstWeeks**: the calendar that stands in the chart's place while the record is under a month old, in weeks from
  Monday. The caller gives the weeks, with null for a place that stays empty, and the words. A day with purchases has
  the first shade as its ground and its number in Besley at 650; with an `href` it is a link, and without one it is
  text. Today has a frame of 2 px in ink, and the days after it are `ink-3`. A screen reader hears the days with
  purchases and today, by their `name`, which holds no amount while amounts are hidden. The day in `raised` grows to
  1.14 and stands over its neighbours, if there were purchases on it. Under a pointer a day that is a link grows to
  1.08. A day is 44 px high, with 5 px between the rows, and the columns are 5 px apart from a page of 378 px on. Below
  that they move together down to 2 px, so on a page of 360 px a day is still 44 px wide.
  **On a page of 320 px it is 38 px wide, an exception to the 44 px of §6**: seven
  days of 44 px are wider than that page's 280 px, and 38 by 44 px stays above the 24 px of WCAG 2.5.8. The month's
  short name goes where the calendar is narrower than 17rem, as it is on a phone with text at 200 %, since the heading
  above it names the months. The numbers grow with the text up to a tenth of the calendar's width. Today's stops
  sooner, since the frame takes 4 px of its day: at 9.5 %, and at 8 % with a purchase, because Besley is wider. So each
  of the 31 numbers keeps 2 px clear of the frame on both sides, on a page of 320 px with text at 200 % too; the widest
  are 20 and 22, at 1.254 em.
- **Row**: one item of a list, for a purchase, a coin or a sample. A `title` and a `value` in `text-body` at 650,
  `under` and `valueUnder` below them in `text-small` and `ink-2`, a `last` line below both, from the title's left edge
  to the value's right one, and a `lead` for a picture, 84 px wide. On a viewport of up to 371 px the `lead` is 56 px
  wide and the title and the value are in `text-small` too. With an `href` the row is one link, at least 44 px high,
  with a chevron: its title is underlined under a pointer, and `wash` runs 10 px past both sides while it is pressed.
  Without one it has none of these. The lead keeps its width and the chevron its size when the text grows. A sum that
  does not fit beside its words goes below them. The caller joins units and their code with a plain space, not the
  no-break space of §5: units wider than a whole line then break before the code and not inside it, and units that fit
  on a line stay on one. The caller owns the list.
- **Fold**: what stands one tap away, on the browser's own `<details>`, so it opens without a script. `line` fills its
  place, at least 52 px high with a `line` on top, its title at 600, and at the right a count, if there is one, and the
  chevron. `small` is at least 44 px high and as wide as its words, with the chevron before them; `quiet` sets it at 500
  in `ink-2`. Under a pointer the title of `line` is underlined, and the words of `quiet` turn `ink`. The chevron turns
  half round. Paragraphs directly inside take the drawn text, in `ink-2`; a table or a list keeps its own look, the
  space below it included. On paper a `line` stands open without its chevron, and a sheet keeps its title with what it
  holds; a `small` one stays as the reader left it.
- **TickRow**: one row to tick, on the browser's own checkbox, so it ticks without a script. A `line` on top, a box of
  24 px on the first line of words, the `name` at 600 in the size of the row's text, and under it the `detail`, why it
  is there, in `text-small` and `ink-2`. A press anywhere in the row ticks it, and the checkbox itself is 44 px. The
  box has a `line-2` edge; ticked, it is filled with `ink` and holds a check in `on-ink`. The check is there or it is
  not, so the two differ in forced colours too; on paper the fill goes and the check is `ink`, the light look's even
  when the screen is dark (§3). There the row is smaller, with a box of 16 px whose edge is `ink`, the `detail` is in
  `ink` too, and no sheet cuts a row in two. The focus ring goes round the box. The box and the gap keep their size when the text
  grows. The `name` is the checkbox's name and the `detail` its description, so a screen reader says what
  the row is and whether it is ticked before it says why. The browser does not bring old ticks back on a reload
  (`autocomplete="off"`). The caller owns the list and the line under the last row.
- **YearTable**: the years of purchase, each with what was invested and what that is worth today, and a last line for
  all of them under a line of 1.5 px in `ink`. A swatch of 8 by 18 px has the shade of the year's age, for the eye
  only. The caller gives all the words, the table's name among them, which is read out and not drawn. In a place
  narrower than 17rem (272 px), as on a phone with text at 200 %, each year stacks: the column's name stands before each
  amount, and an amount with no room beside it goes under it. A screen reader hears the same table in both forms. A
  cell without a digit holds words, such as "not known": they stand in `text-small` and `ink-2`, and stay while the
  amounts are hidden.
- **WorthChart**: the picture of what a record is worth over time (`docs/UX.md` §7). One band for each year of
  age, the oldest at the bottom, in the shade of its age; over them what was paid, as a line of steps 2.2 px wide in
  `ink` with `background` around it.
  `worth-layout.ts` says where the bands and the line stand. Two points further apart than 45 days are not joined,
  so a longer hole stays empty. A point joined on neither side, such as a purchase made today, is a bar 2 px wide.
  A line 1 px wide in `background` parts two bands where both are at least 4 px thick. `worth-shapes.ts` says what is
  drawn, in which order and look, and `worth-measure.ts` what the browser measures. A server draws it 320 px
  wide in an `svg` that any page stretches to its width. The lines keep their widths, and only the bar of a single
  point is wider until the script has measured. The caller gives the height in rem, 12.875rem as drawn, and it grows with
  the text, as does the room above and below the picture. For the eye only: the caller says the same in words.
  Its words come from the caller, in the page's language. The note on the highest day stands above that day in `ink` at
  500, and moves up past a line it would touch. On the first or the last day of the picture its line and dot stand as far
  in as the whole dot needs. The amounts stand above their lines of the grid, all at the left, or at
  the right where more of them fit. On a band an amount takes the ink of that shade and a piece of its line under it,
  and one is left out where an edge of a band runs anywhere through its figures. The name of the line of what was paid
  stands beside the line at 600, on the ground where there is room, and else over the bands, its letters with
  `background` around them. Where they have no room together, the note comes first, then the name, then the amounts: an amount in the way of
  a name that has no other place is left out, and a name that large text leaves no place at the line stands
  a little away from it, nearer to the page's edge than its side if it must. There is no name where the line is shorter
  than it, as in a record begun today or a coin whose first price is only weeks old, nor on a phone with text at 200 %
  where the line jumps so often that no place is free. The days stand under the floor in `ink-2`, as many as fit: at
  most one for each 82 px, which grow with the text (164 px at 200 %), or three where the picture is narrower. Over the
  whole record one more may stand at the left, where the record begins, and it gives way to a first date too near to it.
  `worth-words.ts` places the words in the picture and `worth-dates.ts` the days. Hiding takes the euros off the
  page, and nothing else moves. Until a script has run, places are parts of the picture and widths are estimates, and
  an amount that may not have room is left out. At 320 px the note
  begins at the page's side for a day in the left third, ends there for one in the right third, and stands in the page's
  middle for one between them. On a wider page it stays as many px from its day, so up to 280 px of note are whole on
  every page.
  A word that would touch another in letters twice as large is away on a chart whose words have less than 17.5rem of
  room, and the script brings it back where it fits: an amount gives way to the note and to the name, the note to the
  name, a day to an earlier one, and the record's beginning to any day. None is cut. A year's name stands at the page's side only when its tick is at the very
  end, and else by its tick.
  Where the caller gives words for its points, one of them can be read (`docs/UX.md` §10). A line 1.25 px wide in
  `ink` then stands on its day from the top to the floor, with a full dot 8.5 px wide on the worth, which has 2.5 px
  of `background` around it, and a hollow one on what was paid, 10 px wide with its ring of 2 px and absent before the
  first cost that is known. What comes after the day is paler, under `background` at 62 %, and so are the words there,
  below the contrast that text needs: the caller's sentence says that day's amounts meanwhile, and at rest every word
  has its contrast again. The note on the highest day is away, as is the name or an amount within 6 px of the line,
  and each comes back to its own place. The dots, the line and the 6 px grow with the text. At rest nothing of this is
  seen, on the last day either. A screen reader finds a slider with the caller's words for each point, and focus from
  the keys puts the ring around the picture. The line stays on its day when the chart is drawn again, and goes back to
  rest when that day is no longer in the picture, the picture begins on another day, or the chart leaves the page, and
  the caller hears of it. `read-worth.ts` moves it, on a page without React too. There `scriptWorth` of
  `script-worth.ts` does for a chart that can be read what `scriptStrip` does for a strip, with the same `rest`, and its
  `change` draws another range on the same markup. Before a print it too draws in parts of the width, as the server
  did, and the day that is read goes to rest first, since the line on it is in px of the window.

**Ten parts belong to the public site alone**, and stand beside its pages:

- **The first screen of the landing page** (`apps/web/src/site/landing/first.tsx`): it ends where the window does, and
  in a window taller than 984 px (988 px on a phone) it grows no more. The headline stands over the sentence, the button and the day the app
  opens, or beside them from 900 px while the page leaves room for both columns in the size of its text. Under them
  three lines say what a stripe is and speak of the one that stands up, and the strip takes the height that is left, 128 px at the least with
  the room of its raised stripe (204 px from 900 px). The lines are those of the raised stripe, or
  of the one that is read, and the page's script counts every age and draws the strip on the reader's day.
  With motion on, the strip appears from its oldest purchase to its newest in 0.95 s, and then
  the two sentences about the raised one (`apps/web/src/next.css`); paper has no motion and no button. Where the main
  pointer cannot hover, a line of 22 px under the strip says that a stripe can be touched. CSS alone shows it, once a
  stripe is a button (`HINT`); it takes 10 px of the air under it and the rest from the strip, and none without scripts
  or on paper.
- **The samples on a hard day** (`apps/web/src/site/landing/hard-day.tsx`): three samples, chosen with three radio
  buttons that look like `Choice` (`sample-choice.tsx`), have their name over them and need no script: a rule in
  `apps/web/src/next.css` shows the sentence and the panel of the one that is checked. A panel (`sample.tsx`) opens with
  "Sample data, not yours.", as on Pricing, and holds what the sample is worth, its strip, its age line and the key, the
  chart, which opens on the whole record, or, in its first weeks, the calendar, and whose closes these
  are. The figure takes the size of Portfolio's, and a smaller one where its box would not hold it. While a
  stripe is read, its coin, its age, its day and what was paid stand in the place of the figure and the words around it,
  and while a day of the chart is read, that day, what the purchases were worth and how that compares with what had been
  invested, and the strip's veil lies over the purchases not made yet. That place, as the one on the first screen, holds the room of all these words from the start, but for the case in
  `docs/UX.md` §3 (`Readout`, `widestFills` and `widestStripes` in `strip-data.tsx`, `widestDays` in `chart-data.tsx`): unseen
  copies of every sentence that no other is as wide as in each of its words, by the widths of the typefaces' own digits and
  words (`letter-widths.ts`, which a browser test measures again). The age is smaller the longer it is, so that it stays on one line. The first
  screen's holds the ages of the twelve months after the build too (`yearOfFills`), since they are counted to the reader's
  day. A day's worth has the size of the figure it stands in for. The page's script draws the chart again at its real width with
  `scriptWorth` (`apps/web/src/site/islands/landing-charts.ts`), once its sample is seen. Under the chart stands the app's
  `Choice` with `even`, as markup that the page's script works (`landing-ranges.ts` beside it): it has its room from the start
  and is seen once the script is there, without a script it takes no room, and paper has none. A button's hidden words say
  its range in full after the short ones. In a browser that lacks `:has()` the
  buttons are away and all three panels stand under each other, each under its name. Paper has the chosen one alone, and no
  sheet parts the figure from the words around it. The closes are read when the page is built
  (`apps/web/scripts/sample-closes.ts`), and a day without one stops the build.
- **The answer to one date** (`apps/web/src/site/landing/answer.tsx`): a field in the shade of the purchase's age, 308
  px high at the least, and 330 px on a page under 20.5 rem and from 900 px, so that one line and two have the same height
  (`LEAST` in `apps/web/src/site/landing/answer-lines.ts`), with the age on it in words and the ruler of its years at the foot. The
  years are in the size of an age (`--type-age`) and the months under them are smaller. On a narrow field the large line
  follows the width by its number of letters, so "11 months" has room too. On paper the field keeps its shade, since its
  words are light, and no sheet cuts it (`apps/web/e2e/front.spec.ts`). The page's script counts it for another
  day, its words, its shade and its ruler together. A date that has no answer has a sentence in its place on the screen, in Besley at
  1.625 rem on the first shade at 26 %, and both share one box that keeps the height of the taller. The field for the date is
  a `TextField` over the day in words; it and the line that says why it is missing share one cell of the grid, so neither
  moves the other (`apps/web/src/site/landing/date.tsx`, `apps/web/e2e/landing-date.spec.ts`). Under the answer stands what the country's rule says of
  the date (`apps/web/src/site/landing/rule.tsx`): the day in semibold, the rule's sentence and its conditions in a
  small `Fold`. A country whose profile has no words for its rule has the age alone.
- **The plain parts and the end of the landing page** (`plain.tsx` and `end.tsx` beside it). Under "What it will do"
  stands "It will keep", then, as its picture, six purchases of the eleven-year sample as rows of the record, each with its
  band, its age, its short day and what was paid, under a line that says what they are. The other three answers follow.
  The sum stands beside the age, and under it only where a row cannot hold both. From 900 px, while the page leaves room
  for two columns, the rows stand under the heading and the four answers beside both, two and two. The markup has the same
  order on every page: the heading, the first answer beside or under it, the rows, the rest. These columns
  are those of every part under the first screen (`part.tsx` beside it): five and seven twelfths of the page without its
  right side, so at 1280 px the second runs from 510 px to 1224 px. The heading is 46 px from a page of about 1250 px on.
  On a narrower one its size is its column divided by 9.6, so the longest, "What it will do and what it won’t", keeps its
  two lines and ends at least 24 px before the second column. The first sentence of a part is in the serif, 21 px, then
  27 px, and never larger than the part's heading: beside it, it is at most the heading's column divided by 11. The page
  ends with a field, as the strip with no purchase in it, in the token `field`: by day the first shade at 26 %, by night the
  shade itself under near-black words, and paper has the day's. The line in it is a paragraph of two lines, which breaks
  between its halves; its size follows the longer half in each language. Only on a phone with the text at 200 %, where that
  would be smaller than the text, does it take more lines of whole words. Under or beside the field stand the day the app
  opens, its button and what already works, whose heading is small and in `ink-2`. On paper the field takes only the
  height of its words, which keep 20 px at its left as the answer's do, no row is cut, and the two sentences a part
  opens with stay on one sheet (`apps/web/e2e/front.spec.ts`).
- **The long text** (`apps/web/src/site/long-text.tsx`): sections under a heading each, and in a section, where the page
  needs them, parts under a heading of the second level. Something may stand before the first section, such as the line
  the guide to tax opens with. Words joined by no-break spaces stay on one line while a line holds them, a link's words
  too. No line begins with a comma, a full stop or a closing bracket, and none ends with an opening one
  (`apps/web/e2e/site-frame.spec.ts`). A list of sources, and what is said after it, is small and in `ink-2`, with the
  dots of any list and rows of 44 px. On paper no heading is the last line of a sheet at the usual size of text, on
  these pages or on Pricing, Help and About, the title of an offer's card included: the two cards of Pricing stand
  under each other there, and none is cut while one sheet holds it. The legal pages keep to it with the text at 200 %
  too, on A5 and on A4 on its side. A browser does so only where the parts stand in a plain column, not in a flexible one
  (`apps/web/e2e/site-frame.spec.ts`).
- **The line of ways** (`ways` of `apps/web/src/site/page.tsx`): one line that leads from a page's answer to its parts,
  in the size of the text. On a phone it stands under the page's day. From 900 px it stands 20 px under the answer in
  the right column, and the left column keeps the day and the list.
- **On this page** (`apps/web/src/site/on-this-page.tsx`): the sections of a long page, each a link of 44 px to its
  heading. The page asks for it. Up to 900 px it is a `Fold` of the `line` kind over the text, closed. From there on it
  is an open list in the left column, which stays in view as the text moves, with its own name over it in `ink-2`. The
  page has no script, so both stand in the markup and the width hides one. A page may name parts of the second level for
  the list; they stand one step in (18 px) under their section. Paper has no list.
- **The table of falls** (`apps/web/src/site/falls.tsx`): coin, fall, high and low, one row for each fall, the days
  short. Its text and gaps step down with the width of its box in rem, so no day is cut on a 360 px phone or at 125 %
  text (`apps/web/e2e/risk.spec.ts`). A coin's name is drawn on its first row and read out on every one, and a line parts the coins from edge to
  edge. Under it one line says which prices these are, who published them, and that the falls are our own
  computation. That line speaks of prices within the day, so the build stops at a fall between daily closes until
  there are words for it.
- **The table of facts** (`apps/web/src/site/facts-table.tsx`): three columns of words, the first in semibold, a hairline
  over each row. Under 600 px each row is a block: its first cell, then each other cell after the name of its column in
  `ink-2`, and the row of column names is for a screen reader alone. The markup states each part's role again, because
  a table drawn as blocks loses it (`apps/web/e2e/site-frame.spec.ts`). There the name of a column takes a colon, but one
  that ends in a question mark takes none, and an empty cell names no column, while a screen reader still finds the cell.
  Privacy opens with it, and the guide to tax has it in its sections.
- **The year as a document** (`apps/web/src/site/year-document.tsx`): a sheet of paper on Pricing, with square corners,
  a `line-2` border and a soft shadow made of `--scrim`, on `surface`, which by night is lighter than the page and by day
  is the same white. It says first that it is sample data. Its entries are read from the sample. The purchases, the sales
  and the number of pages are counted from those entries, and the build stops at a transfer, for which the document has no
  word. Its title stands on one line from 360 px on, and for that it is smaller on a page narrower than 27 rem: 23 px in
  English and 20 in Portuguese, where a wider page has 24. On two lines the year keeps the word before it. From 900 px
  the sheet stands beside its text, five parts to seven with 56 px between, and under it before. Its table always takes
  focus and has the sheet's title for a name: where the text is large it scrolls in a box of its own, while the rest of
  the sheet stays. In a box narrower than 17 rem the gaps between its columns close up and its text goes to 13 px, so a
  320 px phone shows it whole with room to spare. On paper the sheet keeps its lines, has no shadow, and is not cut while
  one page holds it (`apps/web/e2e/site-frame.spec.ts`).

**None of them has a disabled look.** The drawing dims one button, the import's while no row is chosen; that look is
not built here and belongs to the change that builds the import.

**The forms' own fields are not built here either.** Add purchase and the forms like it draw a value in Besley at 600
and the amount at 32 px and 650, with a unit or a picker in the box; that belongs to the change that builds them.

The rest of this section is the planner's.

Button (primary: `accent` fill with `on-accent` text; secondary: outline in `line-2`; ghost; link;
destructive: `negative`), Input (text and numeric with `inputmode="decimal"`, date), Select,
Segmented control (range selector, currency toggle, the entry sheet's choice of kinds), Coin chip (swatch dot + ticker + amount),
Circle toggle (sell parts), Tabs (Settings), Dialog, Sheet (bottom on phones, used for "Why?"
modules and forms), Toast with one action (undo, edit, reload), Tooltip, Table with expandable rows
(holdings, log) and month group headers, Progress strip with today marker, Timeline (SVG on
desktop, list on phones), Banner (one at a time), Empty state, Card, Menu, Switch, Date input,
Navigation (tab bar, top nav), Charts (`LineChart`, `CoinChart`, `AllocationBar`, `Sparkline`,
`SimulatorChart`, `ProgressStrip`, `BarChart`). Every component: Storybook stories at 360 px and 1280 px in
light and dark with the a11y addon; tokens only; `data-slot` attributes from shadcn kept for
styling hooks.

Built so far (M0): Button, Input (text, numeric, date) in a Field, Select, Segmented control, Coin
chip, Tabs, Dialog, Sheet, Toast, Table with expandable rows and group headers, Banner, Empty state,
Card, and the charts `ProgressStrip`, `LineChart`, `AllocationBar`, `Sparkline`; `BarChart`, one
labelled bar per row with its table, on 2026-11-09 (#62); `SimulatorChart`, the value as the ink line and
the money invested as the dashed `ink-2` level, the drawdown under the running maximum shaded in `surface-3` as
one path from the core's `underwaterPath`, a legend naming each mark drawn and the table, on 2026-11-27. Notes: the sheet
floats 8 px off the screen edges so its four corners keep one radius; one toast shows at a time; the
banner is a polite status, not an alert; labels are props, never strings inside `packages/ui`. A
table wider than its column scrolls inside its wrapper, which only then takes a tab stop, so the
keyboard can scroll it, and becomes a region named by the `label` prop or the caption; a focused
wrapper keeps both until it loses focus. A table with neither name gets the tab stop without the
region and logs an error in development, so give every table that can scroll a caption or a label. The
wrapper is padded by the focus ring's extent (§6) and pulled out by as much with a negative margin, so
its overflow never clips a focused row's ring and the table keeps its place in the column. A table
that stacks (the Table's `stack` prop, which the Log passes; every chart's table view) lays each row's
cells one under another while its columns side by side are wider than its box, as pt-PT's long dates
are at 360 px and at 125 % text, and keeps its columns while they fit: a probe in the wrapper, as wide
as the box and holding a hidden line of text, is measured against the table with `data-stacked`
removed at every change of the box, the text size, the font, the rows, a `<details>` in or around it
or a table in it stacking, in sub-pixels and before paint; the checks of one resize observation, or of
one task's changes in a microtask, run together (every attribute removed, every width read, every
attribute set), the mount's in its first observation, after the frame's layout. A chart's table view in a table's cell (a
coin's detail row in Holdings) has no width of its own and at least the cell's, so it stacks in the
cell instead of widening the outer table. No width that decides it is stored, since a stored width goes stale with every input it
depends on (`docs/research/narrow-tables.md`, 2026-11-16). Stacked, only the cells become blocks, so
assistive technology reads the same table; empty cells lose their padding. When the falls mix bases,
Learn's falls chart sets the Source column's name as a custom property after mount, and a stacked
table draws it before its last cell as generated text with empty alt text, which assistive
technology skips, so the cell's text stays the value alone and nothing shows side by side. The
charts draw the core's geometry as SVG attributes (positions, path data) and keep text in HTML: the
CSP allows no inline style attributes (`docs/SECURITY.md` §4), and stretched SVG text would distort.
The strip tells its phases apart by weight and by the labels under it; the accent marks today only.

The set-aside lines (`docs/CONTENT-STYLE.md` §3 Set aside) are plain `text-16` `ink-2` text with
no border directly under the `h1` of Today (with a plan) and of the Log, never at Today's foot: they say what a
screen leaves out, so they stand before it. Today's newer-version line (entries a newer build wrote, ADR-0019
Readings, "Row shape") is the same plain text and comes first, so Today reads the `h1`, the newer line, the
set-aside line, then the action card; under the `h1`, not above it, because a tab navigation puts the focus on
the `h1` and a line above it would be skipped. The Log's carries a secondary `Hide this line` button `stack-md`
under the text, as the calendar reminder's button stands under its line; Today's has only its link to the Log, so the hide stays out of Today's code. Settings counts
the set-aside rows in Currency & data's data section, after the export lines.

Today's foot, under the strip, holds one thing at most: the banner `bannerFor` picks (the red-day
banner, the rule-change notice, the annual review or the Backup needed banner, each a bordered box), or, when `docs/CONTENT-STYLE.md` §3 shows it
and no banner shows, the durability line as plain 14 px `ink-2` text with no border, no link and no
dismiss (ADR-0004, ADR-0019). It sits on Today, not in Settings, because Today is the screen a person
opens each month. The foot settles once per visit: with units held it shows nothing until the red-day
model answers (a failed read counts as no episode and says nothing), then the pick, and within the
visit it never swaps one box for another except by Dismiss or the review's `Later`; the red-day banner,
recorded as it shows, gives way to the next banner on the next visit. While a red-day episode is under way,
shown on this visit or an earlier one, the annual review waits (`reviewAsked`, `docs/DOMAIN.md` §3.12).

Settings ends with About, below its four tabs and outside them, so it shows on every tab: a heading at
20 px and two `ink-2` lines, the site line with its Risk link and the legal row, the legal pages joined
by middle dots (`docs/CONTENT-STYLE.md` §3), plain links in the text so their target size follows it.
Onboarding's country step ends with the same `ink-2` legal row, the Risk page first, with About's link
style and no heading. In both legal rows, and in the footer row of the site's old pages
(`apps/web/src/site/layout.tsx`), each item is one inline-block box: its link, then a no-break
space and the dot before the next item. A plain space joins the items, so a row wraps between whole
items only (an item wider than the line wraps inside its own box) and no line starts with a dot.

**The public site's frame** (`apps/web/src/site/frame.tsx`; what it links: `docs/UX.md` §3) stands around every new page.
The header holds the mark and the name, one link to the front page, then the links "This site": Pricing, Help and the
other language, and under 900 px without Help, which a phone has in the foot. They wrap under the name when the text is
large, and in English on a window narrower than 334 px. The foot holds the motto, on the pages that `docs/UX.md` §3
names, then what Proof of Calm is not, then the links "For the tax return" and "More pages". A page that has the two
tools just above its foot, as the landing page, goes without the first of the two rows (`tools`). From 900 px the links stand
at the right of the motto, and go under it as a whole, still at the right, where larger text leaves no room for its
longest sentence.
Nothing stands between two links but room, and each is a target of 44 × 44 px: a link has 8 px of its own at each side,
6 px in the header below 372 px, taken from the gap, so a short word such as "Risk" is wide enough and no two targets
meet. In the header the link of the page being read is in ink at 650; in the foot it looks like the others. Both carry
`aria-current="page"`. A link appears when its page is built, on every page that has its row. A row shows only at a
width where one of its links does.
A page with no address in the other language links none. Risk, Contact and Privacy always stand in the foot. On paper
only the mark and the name stay of the two, and all text is in ink. On the landing page, Pricing, the guide to tax, Help
and About the page's address without `https://` stands there too, small and in ink, at the right end of the name's row
and on the line of its letters (`source`). In the row it makes nothing higher, so it costs no sheet there. Where there is
no room for both, with larger text or, for the guide's longer address in English, on an upright A5 with wide margins, it
goes under the name, and on an upright A5 that line can cost a sheet. It is not displayed on a screen, so no screen
reader meets it. On the landing page the day its ages are counted to follows the address,
"proofofcalm.com/en · 1 January 2027": the day of the build, and the reader's once the script has run. A print reads no
new day, so the day on the sheet is the one its ages are counted to. A day never breaks, so where the line is too narrow
for both, the day goes under the address. What to keep and the legal pages have none. About leaves its links to Terms
and Risk off the paper, and its way to the privacy notice, as on the landing page, takes the room of its line there. The
room over a part of Pricing is a margin, which a browser drops where a new sheet begins; 4 px of it stay, for the accent
of «É justo perguntar».

Built in M1: Navigation (`TabBar`, `TopNav`, and `AppHeader` with the wordmark and the Settings gear as
a 44 px icon link), `Timeline`, `CoinChart`, Circle toggle, Switch, Checkbox, Radio group as choice
cards (`RadioCard`: a title, a line, an optional leading badge, and `describedBy` for text the cards share), Textarea, Collapsible and Tooltip,
and the Toast again, as our own instead of Base UI's (ADR-0045 §14). No Menu: no M1 screen needs one
(the header holds only the gear, Settings has its tabs, a log row's actions sit in its detail and in
the form), so it waits for a screen that does. Notes, and the values this document left open:

- **Timeline.** Each phase gets a row: its name and dates in HTML on the left, its bar on one shared
  time axis on the right. The prototype's single band with labels set along it would need text placed
  at a position, which takes a style attribute or stretched SVG text. The bars speak the strip's
  language (buy and sell 8 px, hold 2 px, the way out dashed), the past is a 2 px `ink` line over
  them, points on a bar (the holding date, the sell parts) are filled once done and rings before,
  and today is an `accent` line across the rows with a dot on top and a key under them. Phase names
  are 16 px at 600, their dates 13 px. The plan's references (the cycle plan's halving and expected
  peak, `docs/DOMAIN.md` §5) follow the phases as rows of their own, in the strip's language: a range
  is a 2 px `ink-3` line like the strip's peak, a point an `ink-3` ring. Below 48rem it is a list: a
  rail of dots in date order, past ones filled, coming ones rings filled with the backdrop (`on`),
  today the accent dot with its own word and `aria-current="date"`, under the drawing's name shown as
  a sentence (14 px `ink-2`), the one string the drawing carries from 48rem. Like every chart (ADR-0022) the
  drawing is named and described, and the table view sits under it at every width. The phases are
  named as nouns, `Buying` · `Holding` · `Selling` · `Out by`, never as instructions (`docs/LEGAL.md`
  §6), on Plan and in Today's strip alike. A plan with no sell window holds with no end: the axis ends
  on `No end set`, and the drawing's name says `Plan from 1 Oct 2026, with no end set.`, never a date
  the plan does not hold; the strip's end is only where it stops drawing.
- **Coin chart.** Buys are hollow 10 px circles and sales hollow 10 px squares, so shape tells them
  apart; the average cost is a 1.5 px dashed `ink-2` level labelled at its right end, drawn only
  inside the range; marks beyond the plot are clamped to its edge (y) or left out (x). The crosshair
  is a dotted `ink-3` line with an 8 px dot, and the tooltip, anchored to the point, follows a mouse or
  a finger sliding sideways (`touch-action: pan-y`). The average's label is the one visible SVG text:
  an overlay without a viewBox, placed in percent, so it neither stretches nor needs a style attribute.
  The overlay also holds a hidden copy of the label, as hidden from assistive technology as the
  overlay; its words and its line's height are measured on mount, when the plot or the label changes
  and when a web font loads. A label wider than the plot (a coin priced in fractions of a cent, at
  125 % text) breaks at its spaces into lines that each end at the plot's right edge, stacked upward
  from the level, the last where one line would sit, or downward below the level when that leaves less
  of the stack outside the plot (a level near the top); a word wider than the plot alone is squeezed
  to its width. A label that fits stays one line above the level.
  On Portfolio it is drawn in an open holdings row only (a closed row's detail is hidden, never
  emptied, so it holds no chart), over the value chart's range, its line in the coin's colour as in the
  allocation bar, and only while the value chart draws or loads. While the closes load, the row's frame
  stands unseen with its legend, table toggle and credit, so no label offers what is not there; with
  the closes unavailable, the frame's top holds the value chart's line, the same `ink-2` line at the
  same size in light and dark, seen and not announced (the chart's own slot speaks it), whether the
  row opened before or after the failure, since the chart's
  line is then off screen (`docs/CONTENT-STYLE.md` rule 8). While that chart shows a line instead
  (no purchase yet, the closes unavailable, too few closes, a range with nothing to draw, closes that
  end before the first entry, nothing held), an open row draws nothing: it would be the path's first
  historic view without the past-performance line (`docs/LEGAL.md` §4). With the closes unavailable,
  the row keeps its empty frame's place, unseen, as the value chart keeps its own. Pressing Portfolio's
  own tab then reads the closes again, as the value chart's line says; the same press while they load
  or once they are read reads nothing. A row opened while the closes load gives up its unseen frame
  when the read ends in another state with nothing to draw, so the rows below it move once: design
  check DC-B measured that shift at CLS 0.002 to 0.071 and kept it over a memory per row of whether
  its frame was shown (#545's comment 7183874702, 2026-11-26). A coin with closes but fewer
  than two inside the range shows no chart and one `ink-2` line of its own in its place, naming the coin
  and the range's dates (`docs/CONTENT-STYLE.md` §3); a coin with no closes at all shows nothing, and the
  value chart's line says why. The allocation bar shows only while something is held: a bar weighed by
  the amount invested would sit beside a value of 0.
- **Tooltip.** `ink` with `background` text, radius sm, 13 px, fading in 180 ms after Base UI's 600 ms
  hover delay (at once on a chart, which opens it itself); a visual aid only, whose words the
  trigger's name repeats. It weighs about 37 kB brotli
  (Base UI's positioning and hover handling), so it lives in the lazily loaded charts and never on
  every page: the header's gear has none.
- **Switch, checkbox, circle toggle.** The switch is a 52 × 44 target around a 44 × 24 track, on being
  the `ink` fill with the thumb to the right; the checkbox a 20 px box with a 2 px `line-2` border, the
  circle toggle a 20 px circle, each in a 44 px target, ticked or done being the `ink` fill with a
  check. Those checks are glyphs of 16 px or less at a stroke of 3, heavier than the icons' 1.75, so
  they stay legible. A refused, unticked checkbox (`aria-invalid`) has the `negative` border, as a
  refused field's is. Disabled boolean controls and choice cards are drawn at half opacity. The
  checkbox's focus ring is drawn just inside its 44 px target (an offset of minus the ring's width,
  the one exception to §6's offset), so it keeps clear of the label 4 px beside it.
- **Button.** In every variant §8's inventory names, a default-size button's label, or that of an
  element styled with `buttonVariants` at the default size, wraps onto a second, balanced line,
  centred, and the button is never wider than its container; the row it sits in is never stacked for
  it. A link-variant button takes the default size unless it is given `inline`. A one-line button stays
  the 44 px target, and a wrapped one grows with 8 px above and below its lines. The icon and inline
  sizes stay on one line. The measured case is Today's red-day link (`today.redDay.open`), which
  `packages/app/src/features/today/components/red-day-banner.tsx` styles as a default-size secondary
  button: its German label was 352 px on one line in a 308 px row at zoom-125, past its card and the
  page (measured 2026-11-23; the German red-day case in `apps/web/e2e/language-layout.spec.ts`).
  The button's base keeps `shrink-0`, so a button that shares a flex row with a `w-full` input sits in
  a `flex min-w-0` wrapper and the input in a `flex min-w-20 flex-1` one: the input keeps room for an
  amount and the label wraps in the rest. Without them the pt-PT fill-all button (`log.move.all`) of
  `packages/app/src/features/log/components/move-form.tsx` crossed the move sheet at 125 % text
  (2026-11-24; the pt-PT move-sheet case in the same spec). An input that takes an 8-decimal amount
  needs more than that room, so such a row wraps (`flex-wrap`), the input's wrapper takes `flex min-w-0
  grow basis-40`, and the button goes below the input whenever its one-line label and 10rem of input do
  not fit side by side; the input then takes the row's width. The move sheet's units row does this:
  beside the button at 125 % text, `0,00012345` showed only its tail, 143 of 98 px at zoom-125
  (2026-11-24; the 8-decimal move-sheet cases in the same spec).
- **Tabs.** The list never scrolls sideways: the tabs share its width and a long label wraps onto a
  second, balanced line, so four tabs fit a 360 px phone at 125 % text. The list is padded by the focus
  ring's extent (§6), so nothing clips a focused tab's ring, and the active tab's 2 px `ink` underline
  still sits on the list's hairline.
- **Segmented control.** It hugs its options (the range selector). With `stretch` it spans its
  container, and each option takes its label's width plus an equal share of the rest, never under
  44 px. Its border is padded by the focus ring's extent (§6), so the first and the last option's
  rings stay inside it. A label wraps onto a second, balanced line inside its option only when its share is too
  narrow. The entry sheet's choice of kinds uses it: every set of kinds reads on one line on a 360 px
  phone and at zoom-125, and at 360 px with 125 % text the starting amount's set wraps two of its
  labels (measured 2026-11-05).
- **Dialog footer.** The buttons keep their DOM order on screen at every width (WCAG 2.4.3): the safe
  action first and the destructive one last, stacked top to bottom on phones and in a row to the right
  from 640 px, so the order the eye reads is the Tab order. Focus stays inside while it is open, so
  Shift+Tab from the first button wraps to the last. While its action runs (a replace, a delete, an end
  of buying), the dialog stays open: Escape, a press outside it and the safe button do nothing. Both
  buttons are disabled but still focusable, so the focus stays put (§6). The action settles in the open
  dialog, and a refusal shows inside it.
- **Choice cards.** A `line-2` boundary on `surface`; chosen is an `ink` boundary on `surface-2` with
  a filled dot; in a refused group (`aria-invalid`) the chosen card's boundary is `negative`, as a
  refused field's is; the badge is a radius-sm tag in `ink-2`.
- **Textarea and Collapsible.** The textarea has the input's look, at least 5.5rem (three lines) tall,
  growing with its text where `field-sizing` is supported. The collapsible's trigger is a 44 px row
  whose chevron turns; its panel opens to its height in 180 ms, its fields' focus rings inside its clip
  (§6). The trigger's words name what it
  reveals, so they say what happens while it is closed (`docs/CONTENT-STYLE.md` §1 rule 7), and they stay
  once it is open (`Show 3 more conditions`, `Show the values as a table`): the chevron and
  `aria-expanded` carry the state. A reading page, such as the country card, holds no collapsible.
- **Toast.** M0's look on our own code: a new toast replaces the one on screen, its Undo included (a
  Settings save within End buying's undo window ends that Undo); at most one action
  (undo, edit, reload) beside the close button, both 44 px buttons in the tab order, and pressing the
  action closes the toast first. The viewport is a polite live region (`role="status"`) that stays in
  the document, so a toast is announced when it appears. It never takes focus; F6 moves focus into it,
  and focus goes back where it came from when the toast closes or is replaced (End buying's and Delete everything's Undo place it themselves; a Log row's and a skip's Undo move it after, §6), also after the page
  has lost focus and got it back. The manager the app creates holds the one toast and its timer
  (`UNDO_WINDOW_MS` for an undo, none for the update prompt), which waits while the pointer is on the
  toast, focus is in it, the page is out of focus or out of sight (another tab or app), or a modal
  Sheet or Dialog is open over it (§7), and then runs its whole window again. It rises 16 px and fades in over `slow`, fades out with the exit
  easing, and both take 1 ms under reduced motion. After Bought as planned or a different amount,
  the Recorded toast can cover part of Today's plan strip ("Out by") until it closes after
  `UNDO_WINDOW_MS` or is dismissed: `--toast-inset` gives the screen's bottom padding the toast's
  band (§7), so the strip scrolls clear, and the toast's promise is that it never hides the focus
  (§6), not every line (decided 2026-11-26, #537).
- **The module sheet's `Close`.** A "Why?" sheet has no foot, so its `Close` stays in view as the module
  scrolls, on the `overlay` fill, with the module keeping a 44 px column clear on its right, as a sheet's
  header does for its title, so the text scrolling past passes beside it, never under it (the caveat's
  box did at 125 % text zoom, by the card's padding falling short of the button), and the title scrolls
  off: a module's idea runs to several lines at 360 px, and the focus on the section keeps the place.
  Other sheets keep a `Close` that scrolls with them, because they have Save or Cancel at the foot. At
  rest it sits where theirs does, 8 px from the popup's top right, in the 44 px target. It is the
  popup's first child, since a last child cannot stick to the top of its scroller, so on this sheet it
  comes first in the tab order, and a sheet opened with no section puts the focus on it. The popup
  keeps every sheet's scroll padding (§6): more would cover `Close`'s band, the browser would scroll
  to reveal it on each focus, and only the reader's place would move. Every element of the module
  takes a scroll margin of that place and height instead, on top of the padding, so a section heading
  scrolled to the top, or a link Tab reaches under `Close`, stops with its whole ring clear of it;
  `Close` stands outside the module and takes none. Tested by the `module-sheet.stories.tsx` play functions and on the viewport
  matrix (`apps/web/e2e/why.spec.ts`).
- **Server HTML.** Base UI's checkbox, radio and switch render a hidden input with an inline style
  attribute, which the CSP blocks in server HTML, so they render a look-alike until hydration
  (`lib/hydrated.ts`), and an open collapsible panel waits for the client. Without a script the
  look-alikes stay inert and the panel's content never arrives, so Collapsible, Checkbox, Switch and
  RadioCard are for client-rendered app screens only, never for the site pages prerendered with no
  script (ADR-0045). The Table's wrapper takes its tab stop only after an effect measures that it
  scrolls, and no effect runs there, so a scroll container on a site page is always a focusable
  region named by its caption (`tabIndex` 0, `role="region"`, `aria-labelledby`), as the Risk page's
  falls table is (2026-11-15). A site table puts its main figure right after the row header, as the
  falls table puts the fall after the coin, so 360 px at 100 % and 125 % text reads it before any
  scroll. A caption takes its table's width, so a table that can be wider than its box has its caption
  for screen readers alone, and says what else it must in a line under the region, which wraps
  (2026-12-30); a link target that may wrap takes padding of half what one line leaves of the target above and below,
  so that a wrapped label keeps the padding of a single line, and the target as its minimum height, since the
  browser rounds the padding down, as the Risk page's warnings do (`apps/web/e2e/risk.spec.ts`, 2026-11-15). A unit test renders every component on the server and finds no style
  attribute. The M0 Select still carries Base UI's, so a screen renders it on the client only, as the
  screens do once the store has hydrated; its inline `<style>` elements: `docs/SECURITY.md` §4.

## 9. Icons and assets

Icons from `lucide-react` at 20 px, stroke 1.75, in `ink` or `ink-2`; no filled icons; no emoji.
App icons, all of them the mark of §1, in the colours of the day and with white between the stripes
where nothing else is said:

- `favicon.svg`: the colours of the day, and those of the night under a dark colour scheme; clear
  between the stripes and around the mark.
- `favicon.ico` (16, 32 and 48 px), `icon-192.png` and `icon-512.png` (`purpose: any`): clear around the mark.
- `icon-maskable-192.png` and `icon-maskable-512.png`: opaque, the stripes run to the edge, and all four
  stand inside the central 80 %. The Android adaptive-icon safe zone is 66 dp; the PWA uses the maskable icon.
- `icon-monochrome-512.png`: one ink, clear between the stripes and around them, whole inside the central 80 %.
- `apple-touch-icon.png`, 180 px: opaque, without rounded corners.
- The OG image `apps/web/public/og.png`, 1200 × 630: the mark centred on white at half the height, no
  text. Every site page's head names it at its absolute URL with a large Twitter card.

Beside them stand the manifest screenshots below and two `theme-color` meta tags, for light and dark, set
to the two backgrounds of the document's look: the planner's on its document and on the site's old pages, the
approved look's on the new app's (`apps/web/app.html`) and on the site's new pages.

Manifest screenshots (decided 2026-11-26), the set of ADR-0009's Reading of 2026-11-23, which names
no coin: four narrow images and one wide, in `apps/web/public/screenshots/`, named in
`apps/web/lib/pwa/manifest.ts` with a label each from `apps/web/messages/en.json` (`manifest.screenshots`).

- The order: the public holding-date page with a result for Portugal first, because it shows the
  difference first (`docs/GROWTH.md` §4.6); then Portugal's country page, Today with the current
  month recorded and no price answer (a seeded plan with no sell window, no sale and no template's
  dates), and the Learn index. The wide image is the holding-date page again.
- Each image is one frame at the project's device scale factor: narrow is android-small, 360 CSS
  pixels wide at 3; wide is desktop, 1280 at 1. A frame's height is android-small's 780 (1080 ×
  2340 px) unless no gap between blocks falls there; any other height keeps the longer side at most
  2.3 times the shorter, Chrome's limit for the richer install sheet. The set: the holding-date page
  1080 × 2340, Portugal's country page 1080 × 2469, Today 1080 × 2340, the Learn index
  1080 × 2169, and the holding-date page wide 1280 × 720, ending after Portugal's result and the
  line about the Log.
- The Learn index's frame ends in the gap before the Countries row, after "When the market drops":
  in the container that row's description wraps to one more line, so it ends past 828 CSS pixels,
  more than a narrow frame within 2.3 : 1 holds. The edge sits about 8 CSS pixels from each side of
  the gap (the capture spec records the measured positions), since the container's fonts run taller.
- No line is cut at an edge: the frame's top and bottom fall in gaps between blocks, and the spec
  fails on any text line, field, button or image that crosses either edge, and on anything a frame
  must show that is not wholly inside it.
- Portugal's frame runs from its second reporting rule (Anexo G Quadro 18B) to the date line: whole
  rules, the section's Sources link and "Reviewed on … · general information, not advice" in one
  image, with no row cut from its condition. From the Reporting heading to the date line is taller
  than 2.3 widths, so the frame cannot start at the heading.
- The capture's browser runs in en-GB (the `--lang` flag and the `LANG` and `LANGUAGE` variables that
  Chromium on Linux reads), so the native date field reads 05/10/2026 like the result's "5 Oct 2026";
  the context's locale alone does not reach that field. On Windows an English interface language
  takes the system's date format, so only the container's render shows the order.
- `apps/web/lib/pwa/manifest.test.ts` holds each file to its size and the 2.3 : 1 limit, and each
  label in English, pt-PT and German to 10 words or fewer, without "your", in sentence case, past
  the banned-words lint. A label says what its frame shows.
- The capture runs as a step of `.github/workflows/snapshots.yml` in the pinned Playwright container
  (the header of that workflow): `apps/web/e2e/manifest-capture.spec.ts` with `MANIFEST_CAPTURE=1`,
  uploaded as the artifact `manifest-screenshots` and committed over the files. Counsel and brand
  read each image before it ships.
- The coin count runs on every CI end-to-end run, not only at capture: the same spec opens each
  screen of the set and counts the catalogue's tickers and names (`packages/content/coins.json`) as
  whole words, and passes only at zero. It matches each string the screen reads on its own (every
  text node, each alt, `aria-label` and title, every field's value and placeholder, and the whole
  text once more for a name split across inline elements), so two neighbouring elements never run
  together; `apps/web/lib/pwa/coin-words.ts` holds the matcher. Lowercase words such as "near" are
  English, not coins, so the count is case-sensitive.
- The images stay inside the GB route with no exception (ADR-0029's Readings, 2026-11-26), with
  the request test in `apps/web/e2e/uk-block.spec.ts`; the worker's precache (`icons/*.png` among
  its patterns) and the mobile host leave them out.

## 10. Checks that enforce this document

- Lighthouse accessibility 100 and axe clean on every page and story.
- A unit test over `tokens.css` recomputes the contrast of every pair of the approved look, holds its two
  dark blocks equal and every type step at 12.5 px or more, and holds what the base layer resolves to on
  a planner page (`packages/ui/test/approved-look.test.ts`).
- A unit test over `planner.css` recomputes the contrast table in §3 and fails on regression
  (`packages/ui/test/tokens.test.ts`, from the OKLCH values; the hex fallbacks must name the same colour
  and pass WCAG on their own).
- The palette validator runs in CI when `planner.css` changes (light against `background`, dark
  against `surface`, all pairs), with the dark band exception asserted explicitly
  (`packages/ui/test/palette.test.ts`, which also asserts the results recorded in §4).
- Visual snapshots per screen, viewport and theme (`docs/ENGINEERING.md` §2).
- A lint forbids hex colours, `px` font sizes and font-family declarations outside `packages/ui/src/styles`
  (`tools/lint/styles.ts`, part of `pnpm lint`; it also forbids removing the focus outline).
