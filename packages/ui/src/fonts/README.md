# Fonts

Two looks, two pairs of files: the planner's (Calm Sans and Calm Mono) come first, the approved look's
(Besley and Calm Text) from "The approved look" down.

## The planner's look

Self-hosted subsets of IBM's builds of IBM Plex (docs/DESIGN.md §5), under the SIL Open Font
License 1.1 (`OFL.txt`, copied unchanged from the source package).

| File | Source | What was kept | Size |
|---|---|---|---|
| `calm-sans-latin.woff2` | `@ibm/plex-sans-variable@0.2.0`, `fonts/complete/ttf/IBM Plex Sans Var-Roman.ttf` (version 3.000) | upright, `wght` 400–600, `wdth` pinned at 100, Latin | 34,712 bytes |
| `calm-mono-latin.woff2` | `@ibm/plex-mono@2.5.0`, `fonts/complete/woff2/IBMPlexMono-Regular.woff2` (version 2.005) | Regular 400, Latin | 14,396 bytes |

### Why the files are called Calm Sans and Calm Mono

"Plex" is a Reserved Font Name. A subset is a Modified Version under the OFL (OFL FAQ 2.6), and a
Modified Version may not use a Reserved Font Name without the copyright holder's written permission
(OFL FAQ 5.8). The family names inside both files were therefore changed; the copyright record is
untouched, and the trademark and licence records (name IDs 7, 13 and 14) are not in the files:
pyftsubset drops them by default. The typeface is IBM Plex; only the name inside the files differs.

### How they were made

The IBM packages are fetched with `npm pack` into a scratch folder and never installed: they run a
telemetry `postinstall` script. fontTools 4.66.1 with its `woff` extra (Brotli) did the work, run with
`uv`. The Latin set is Google Fonts' `latin` range plus ≤ and ≥; it covers U+202F (French grouping),
U+2212 (minus), U+00D7 (multiplication sign), U+2013 (en dash) and U+20AC (euro).

```sh
npm pack @ibm/plex-sans-variable@0.2.0 @ibm/plex-mono@2.5.0 --pack-destination src --ignore-scripts
tar -xzf src/ibm-plex-sans-variable-0.2.0.tgz -C src/sans
tar -xzf src/ibm-plex-mono-2.5.0.tgz -C src/mono

LATIN="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2264-2265,U+FEFF,U+FFFD"
FEATURES="--layout-features+=tnum,zero,ss03,ss04,case,lnum"
FT='uv run --no-project --with fonttools[woff]==4.66.1'

$FT fonttools varLib.instancer "src/sans/package/fonts/complete/ttf/IBM Plex Sans Var-Roman.ttf" \
  wght=400:600 wdth=100 --output out/plex-sans-wght-400-600.ttf
$FT pyftsubset out/plex-sans-wght-400-600.ttf --unicodes="$LATIN" "$FEATURES" --flavor=woff2 \
  --output-file=out/ibm-plex-sans-latin.woff2
$FT pyftsubset src/mono/package/fonts/complete/woff2/IBMPlexMono-Regular.woff2 --unicodes="$LATIN" \
  "$FEATURES" --flavor=woff2 --output-file=out/ibm-plex-mono-latin.woff2
```

The rename then replaced the family in every name record except IDs 0, 7, 13 and 14 (copyright,
trademark, licence; of these the subset kept only ID 0): `IBM Plex Sans Var` became `Calm Sans`
(PostScript `IBMPlexSansVar` became `CalmSans`) and `IBM Plex Mono` became `Calm Mono` (`IBMPlexMono`
became `CalmMono`), saved as WOFF2 with fontTools' `TTFont`.

Both files keep `zero`, `ss03` and `ss04`. Plex has no `tnum` or `case` feature to keep: its figures are
tabular and lining by default, which is why the text family needs no `font-feature-settings` for numbers.

### Where they are used

`src/styles/fonts.css` declares both with `@font-face`; the hosts and Storybook import it, and
`theme.css` maps the sans family to `--font-sans`. The hosts' build preloads the sans file with its
hashed name (`packages/config/vite/font-preload-plugin.ts`; docs/DESIGN.md §5).

## The approved look

Besley and Source Sans 3 (`docs/BRAND.md` §4, Type), both under the SIL Open Font License 1.1. Each source's
own licence text is beside the files, whole (Git stores it with LF line endings): `OFL-Besley.txt` and
`OFL-Source-Sans-3.txt`.

| File | Source in github.com/google/fonts | What was kept | Size |
|---|---|---|---|
| `besley-latin.woff2` | `ofl/besley/Besley[wght].ttf` (version 2.001) | upright, `wght` 400–650, Latin | 33,020 bytes |
| `calm-text-latin.woff2` | `ofl/sourcesans3/SourceSans3[wght].ttf` (version 3.052) | upright, `wght` 400–650, Latin | 28,836 bytes |

Both sources were read on 2026-12-29 at commit `d50d12f162efc7bde4ce60f64b03949c56c9f317`. Their SHA-256:

- Besley: `71f352d8859c787631a0978161d48497a72caa69dcae6996d6712a564df86c1e`
- Source Sans 3: `042fe2cc0b933e328410d7acbd0aa6a1873dca5aef81875f4bc214b08825c7b9`

### The names

"Source" is a Reserved Font Name of Adobe, so the second file is called Calm Text, for the reason given
above for Plex. Besley's licence reserves no name, so Besley keeps its own.

### The commands

`LATIN` and `FT` are the ones above. The sources sit in a scratch folder, `src`, without the brackets in
their names.

```sh
FEATURES="--layout-features+=tnum,lnum,pnum,zero,case"

$FT fonttools varLib.instancer src/Besley.ttf wght=400:650 --output out/besley-wght-400-650.ttf
$FT pyftsubset out/besley-wght-400-650.ttf --unicodes="$LATIN" "$FEATURES" --flavor=woff2 \
  --output-file=out/besley-latin.woff2
$FT fonttools varLib.instancer src/SourceSans3.ttf wght=400:650 --output out/source-sans-3-wght-400-650.ttf
$FT pyftsubset out/source-sans-3-wght-400-650.ttf --unicodes="$LATIN" "$FEATURES" --flavor=woff2 \
  --output-file=out/source-sans-3-latin.woff2
```

The rename then replaced the family in every name record of the second file except IDs 0, 7, 13 and 14 (of
these the subset kept only ID 0): `Source Sans 3` became `Calm Text` and `SourceSans3` became `CalmText`.
The source's records also said ExtraLight, its lightest weight, which the cut no longer has: the family
is plain `Calm Text` and the unique ID says `Calm Text-Regular`. Saved as WOFF2 with fontTools' `TTFont`.

Made again, both files hold the same tables; only the time and the checksum in `head` differ, which moves
the compressed size by some bytes (33,004 and 28,804 on a second run).

### What fontTools reports

| | `besley-latin.woff2` | `calm-text-latin.woff2` |
|---|---|---|
| Weight axis | 400 to 650, default 400 | 400 to 650, default 400 |
| U+2212, the minus | yes | yes |
| U+202F, the narrow no-break space | no | yes |
| U+2192, the arrow | no | yes |
| ã õ ç á à â é ê í ó ô ú, their capitals, € « » „ “ ” ’ … – · | all | all |
| Figures by default | lining, proportional | lining, tabular |
| Number features kept | `tnum` | `pnum`, `zero`, `case` |

**Besley's tabular figures line up at weight 400 only.** The source has the fault, and the cut keeps it. The
`tnum` zero has one drawing for every weight, so above 400 it is lighter than the other figures. Measured on
2026-12-29 at 650, in Playwright's Chromium and WebKit, a zero is 0.55 em wide, a six 0.596 em and every
other figure 0.61 em; at 400 all ten are 0.55 em. The proportional figures all follow the weight.

### The fallback

`Calm Text Fallback` in `src/styles/faces.css` is the system's own sans with four overrides, so the text keeps its lines
when Calm Text arrives: Arial on Windows and Apple, Liberation Sans on Linux, Roboto on Android. They were computed with fontTools from `calm-text-latin.woff2` at 400 and Arial 7.07:

- The average width of a letter is the mean advance over `aaabcdeeeefghiijklmnnoopqrrssttuvwxyz` and six
  spaces, the common letters repeated (the sample next/font uses for a local font): 429.814 of 1,000 units
  in Calm Text, 934.512 of 2,048 in Arial.
- `size-adjust` = (429.814 / 1,000) / (934.512 / 2,048) = 94.19 %.
- Calm Text's `hhea` table has an ascent of 1,024, a descent of 400 and a line gap of 0, per 1,000 units.
  Each is divided by `size-adjust`: `ascent-override` 108.71 %, `descent-override` 42.47 %,
  `line-gap-override` 0 %.
- Liberation Sans 2.1.5 gives the same 934.512 of 2,048 as Arial, and Roboto 938 of 2,048 (Android's 3.005 and
  Google Fonts' 3.015), 0.37 % wider. Under 1 % the values above serve all three, so one face names them all.
- Chrome finds a system font by "full font name or postscript name", on Linux (Chromium's `web_sandbox_support.h`) and
  on Android (`font_unique_name_table.proto`), both read on 2026-12-31. Roboto's full name is "Roboto" in Android's file
  and "Roboto Regular" in Google Fonts', its PostScript name "Roboto-Regular" in both, so the face names it twice.
- On a machine with none of the three the stand-in is not used, and the text takes the next family of the stack at that
  family's own width.

The same steps on `calm-sans-latin.woff2` give the four values `src/styles/fonts.css` already has. Measure
the cut file and not the source, whose default weight is 200 and narrower (it would give 89.41 %).

### Where they are used

`src/styles/faces.css` declares both, and Besley a second time for U+202F and U+2192 only, from Calm Text's
file, so the two signs cost no byte. The new app's document (`apps/web/src/next.css`) and this package's
Storybook (`packages/ui/.storybook/preview.tsx`) import it; the planner does not. `test/faces.test.ts` holds the declarations, the four values, the
sizes and the names inside the files.
