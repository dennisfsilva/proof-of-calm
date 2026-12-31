# ADR-0048: Learn modules are MDX compiled at build, with flat front matter

Status: Accepted; superseded in part by ADR-0067 (Learn as a part of the app) · Date: 2026-10-30 · Deciders: the build session, on the owner's delegation

## Context

M2 ships the seven Learn modules (`docs/ROADMAP.md` M2, `docs/EDUCATION.md`). Each is one idea under
400 words with front matter the content test validates (`docs/EDUCATION.md` §10), one caveat, at most
one chart, a reading time and a "last reviewed" date. A module opens in three places: the sheet behind
a "Why?" link, Learn's own route in the app, and a public, indexable site page (`docs/GROWTH.md` §4.1).
The content pipeline has the agent draft and a person publish (ADR-0015), so a module is a text file
whose diff a person reads, and the banned-words lint reads module bodies (ADR-0025). Today's budget
(`docs/ENGINEERING.md` §4) leaves no room for a Markdown parser at run time, and the site pages are
prerendered by `apps/web/src/site/render.tsx` with no script (ADR-0045).

Facts from mdxjs.com, read 2026-10-30: `@mdx-js/rollup` (release line 3) is the Rollup and Vite plugin
that compiles MDX; with `@vitejs/plugin-react` it must run in the `pre` phase. Its options are those
of `@mdx-js/mdx`'s compile: with the default `jsxRuntime: 'automatic'` and `jsxImportSource: 'react'`
the output imports only `Fragment`, `jsx` and `jsxs` from `react/jsx-runtime`, and exports a default
`MDXContent(props)` that takes its elements from `props.components`. MDX does not support front matter
by default; `remark-frontmatter` recognises the block but does not parse it. MDX adds `import` and
`export` statements, expressions in curly braces and JSX to Markdown, and an unescaped `{` or `<` must
be escaped.

## Options considered

1. **MDX compiled at build by `@mdx-js/rollup`.** A module becomes a React component in its own chunk;
   nothing parses Markdown on the device. One dev dependency.
2. **Markdown parsed at run time** (a parser in the client). Adds the parser to the Learn chunk and
   to every sheet, renders through HTML strings that need sanitising, and gives the chart no place in
   the text.
3. **Plain `.md` compiled by the same plugin** (`format: 'md'`). No expressions to police, but no
   element either, so the one chart cannot sit where it earns its place in the text.
4. **Modules as TSX or JSON in code.** Typed, but the person who publishes reads code diffs, and the
   banned-words lint has to find the prose inside it.
5. **YAML front matter** through `remark-frontmatter` and a YAML library. A second dependency, and
   YAML's implicit types (a bare date read as a date, `no` as false in YAML 1.1) for a schema that
   needs only strings.

## Decision

Option 1, with these constraints.

- **The compiler.** `@mdx-js/rollup` is a dev dependency of `packages/config`, added to the hosts' Vite
  factory in the `pre` phase, so `apps/web`, `apps/mobile` and the prerender share one configuration.
  The defaults stay: automatic runtime, `react` as the import source, no `providerImportSource`. The
  exact version is pinned when it is added (ADR-0025's catalog and release-age rules). No runtime
  dependency: a compiled module imports only `react/jsx-runtime`, which the app already ships.
- **Front matter is flat `key: value` lines** between two `---` lines at the top of the file, parsed
  in-house in `packages/content`: one key per line, the value is the rest of the line as a string, no
  nesting, no quotes, no multi-line values. A list (the `facts` keys) is one comma-separated value
  that the schema splits. The zod schema of `docs/EDUCATION.md` §10 validates and converts the
  strings. The same parser serves the loader and `pnpm validate:content`.
- **A module body is Markdown and a closed set of elements.** No `import`, no `export`, no `{}`
  expression: a module carries text, never code. The elements a body may use are the ones the
  renderer passes through `components` (the chart named in front matter, placed where it earns its
  place, and the Markdown elements mapped to `packages/ui`'s type). The loader walks the syntax tree
  and fails the build on an `mdxjsEsm`, `mdxFlowExpression` or `mdxTextExpression` node and on any
  element outside the set; the content validation refuses the same files, so the failure shows before
  a build.
- **The loader computes, the author never types**: the body's word count and the reading time
  (`docs/CONTENT-STYLE.md` §5 owns the formula) are computed from the body without front matter and
  added to the module's metadata; the 400-word limit is checked on that count.
- **Metadata apart from bodies.** The loader strips the front matter before compiling and exposes
  every module's metadata (front matter plus words and reading time) as one small module, so the
  Learn index and the "Why?" links show titles and reading times without loading a body; each body is
  a lazily loaded chunk.
- **The rendering points.** One renderer in `packages/app`'s learn feature takes a module's component
  and its metadata and renders the caveat box, the dated figures and the body. Three places use it:
  the sheet that a "Why?" link opens without leaving the screen (`docs/EDUCATION.md`'s table), Learn's
  route for one module, and the site pages, where the prerender renders the same component to static
  HTML with no script.

## Consequences

- No Markdown parser reaches the device; Today's budget is untouched, since no body loads with Today.
- A module's diff is prose and a few `key: value` lines, which the person who publishes can read
  (ADR-0015); the banned-words and styling lints read module files as text (ADR-0025).
- An unescaped `{` or `<` in prose fails the build; the author writes `\{` and `\<`. The content
  validation names the line.
- Storybook stories that render a module need the same plugin in their Vite configuration; knip and
  the dependency rule must know the `.mdx` extension. Both land with the dependency.
- The flat front matter cannot hold structure. A module that needs structured data takes it from
  `packages/content` by key, as `facts` does, never from its own front matter.
- If MDX's compiler stops emitting the automatic runtime's imports, or a module needs an expression,
  this ADR is superseded, not bent.

## Disagreement

None.

## Deviations

Recorded by the build session on 2026-11-01, when the pipeline landed in `packages/config/vite/learn-plugin.ts`.

- `@mdx-js/rollup` goes in `packages/config`'s `dependencies`, beside its sibling plugins. That package
  is dev-time only, so nothing reaches a bundle.
- `parseModule` is passed into the plugin, because `packages/content` already devDepends on
  `packages/config`, and turbo refuses a cycle in the package graph.
- The install of `@mdx-js/rollup` 3.1.1 (published 2025-08-29) under the release-age, trust and
  exotic-subdependency settings of `pnpm-workspace.yaml` added 111 packages and removed 2; nothing was
  refused. mdxjs.com's Vite section (read 2026-11-01) also has `@vitejs/plugin-react` take `.mdx` in its
  `include`, so the factory passes it.

Recorded by the build session on 2026-11-02, when the screens landed in `packages/app/src/features/learn`.

- The early check in `packages/content/src/modules-validate.ts` may refuse more than the compiler's tree
  walk, so a body can fail validation on something the compiler would have passed; that is the safe side.
- `packages/config/dependency-cruiser.cjs` names `virtual:learn-modules` for two rules. `no-unresolvable`
  lists it as built in. `product-reaches-only-product` gains that one exact name, because the module is
  generated at build from `packages/content/learn/`, already a product folder. Neither rule is otherwise
  changed: both still fail on any other virtual name. The new rule `learn-modules-only-in-learn` keeps the
  name's importers to the learn feature; the shell and the hosts reach it through the feature's index.
- `createHostConfig` sets `resolve.dedupe: ['react']`, because a compiled module imports `react/jsx-runtime`
  from `packages/content`, a package that may not depend on react. The host's react serves it.

Recorded by the build session on 2026-11-02, when the "Why?" sheet landed in
`packages/app/src/features/learn/components/module-sheet.tsx`.

- A body holds no link. `MODULE_ELEMENTS` has no `a`, so a Markdown link would compile to a raw `<a>` that
  leaves the hash route on mobile. `closedBody` refuses a link, a reference link, an image and a link
  definition; the early check in `packages/content/src/modules-validate.ts` refuses an inline one. The screens
  link to a module, never the other way round.
- An h2's id comes from `MODULE_ELEMENTS` (`headingId`), from the heading's text, so the compiled module
  carries none and no new dependency is needed.
- The metadata sits in the lazy chunks, not with Today, so the link shows `Why?` alone, not a title or a
  reading time. The module's idea titles the sheet, once it has loaded.

Recorded on 2026-11-02, when the Cycles module brought the first past-performance line into a body. The owner
delegated the call to a session (ADR-0015 Deviations).

- The closed set gains one element, `PastPerformance`, which sets that line's sentence and the Risk link as one:
  `MODULE_ELEMENTS` holds it and `createHostConfig` allows it. ADR-0047's Style asks for a link with every disclosure,
  and Learn's route opens with no plan, so that reader may have met no disclosure and has no footer. A module's text
  still holds no link. `packages/content/src/modules-validate.ts` refuses the words `past performance` in a module's
  own text, so the sentence cannot stand without its link and a module with no such line shows no link. One element
  was chosen over a link that must follow the sentence: two review rounds showed that a check on the text could not
  read a list, a quote, a heading or a sentence's end, and only the compiler reads those.

- 2026-11-09: `pnpm validate:content` runs the build's compiler and `closedBody` on every module (`checkModuleBody`),
  with the one list `MODULE_BODY_ELEMENTS` that the hosts, Storybook and the app's tests also take; it reports
  `module-closed-body`.
- 2026-11-09: `<Chart />` draws a block, so `closedBody` refuses it inside a sentence (`MODULE_FLOW_ELEMENTS`), and
  `pnpm validate:content` counts the flow `<Chart />` elements of the compiled tree against the front matter's
  `chart` (`module-chart-element`); an escaped element or a code span counts as none.
- 2026-11-09: an allowed element is self-closing: the renderer passes it no children, so `closedBody` refuses one with
  anything between its tags, a flow or a text element alike (an empty `<Chart></Chart>` passes). No `<Chart />` can
  then sit inside another element, where it would never mount, and the count above is the page's.

Recorded on 2026-11-15, when the site's half of the rendering points landed in `packages/app/src/features/learn/site`.

- The one renderer is `ModuleArticle` in `components/module-view.tsx`, which takes the formatters, the day and the chart
  as props; `ModuleView` is the app's wrapper over it with the services' hooks, and renders as before. The chart splits
  the same way: `DrawdownBars` draws the rows it is given, and `ModuleChart` keeps the red-day port's read.
- The site pages are `SiteLearnIndex` and `SiteModulePage` inside `StaticLearn` (English, the formatters of no
  country), exported as `@proofofcalm/app/features/learn/site` and never imported by the app, so the lazy Learn chunk
  does not reach them (`lazy-chunk.test.ts`). A static render cannot suspend, so `loadLearnSite` awaits every body and
  the cycles file before the prerender renders. The host passes the day the pages are read at and every path
  (`SiteLinks`), and the pages link with plain anchors.
- A static page shows only what holds on any device: no row or line for a fall under way and no plan's country card,
  which read the device's plan and prices. A module whose front matter names `drawdowns-bar` draws it from the cycles
  file, with its source line and the past-performance line, as the app does.
- The country library splits the same way: `CountryCardView` in `components/country-card.tsx` takes the formatters, and
  `CountryCard` is the app's wrapper. `loadCountrySite` derives the rows and the cards from every profile at the day
  passed in, with the countries port's own functions, so a card past its review renders under review as in the app. The
  pages are `SiteCountryList`, `SiteCountryPage`, `SiteCountryRows` (every country under `Countries`, after the tax
  module's text, since a public page has no plan) and `SiteHoldingDates`, each listed country's holding rule with every
  condition, its Sources link and the card's date line; it computes no date.
- 2026-11-16: a module's translation is `packages/content/i18n/<language>/learn/<slug>.mdx`, its front matter
  only `slug`, `title`, `idea` and `caveat`. `pnpm validate:content` checks it against the English module of its slug
  (`packages/content/src/i18n/module-overlay-validate.ts`). A slug with no English module fails, and English's line
  reader (`readFields`) reads the front matter, so a key outside the four, a key twice or an indented line fails at its
  line. The idea and the caveat keep English's limits; the title, the idea, the caveat and the body carry English's
  numbers. The ban list and the no-break hyphen run on the translated text. The facts, the review dates and the word
  cap are English's, checked on the English module only. `checkModuleBody` compiles the translation with `closedBody`
  as it does English, failing at the translation's own line, and its `<Chart />` is held to the English module's
  chart. English's body is compiled too, and the two element lists, each element a block or inside a sentence and
  each depth-2 heading as `heading:2`, match in order (`module-overlay-elements`,
  `packages/content/scripts/closed-body.ts`), so a translation holds English's sections: code hides an element on
  both sides as the page does.
- 2026-11-17: the ban list, the number check and the hyphen check of a translated body read the text its compiled
  page shows, not its source, block by block. `checkModuleBody` returns `blocks`: one string per paragraph, heading
  or code block of the tree its closed-body compile parses, in tree order, as the parser decoded it, a character
  reference included. Inside a block, the text of every node is joined with no space between, and a hard break
  becomes one space; an attribute's value and a fence's info string are not in it. Every default-ignorable code point (`\p{Default_Ignorable_Code_Point}`,
  a soft hyphen or a zero-width space among them) is removed, since the page shows the word without it. The reader
  knows the closed set of node types a compiling body holds (`PAGE_NODES`: `closedBody` refuses the rest, and the
  compiler runs without remark-gfm) and throws on any other, so a remark plugin added later fails closed. A module
  holds no link (`closedBody` refuses one), so none is read. `closedBodyProblems` runs the ban list and the hyphen
  check on each block of the translation, so no phrase is read across a block. It reads the numbers block by block
  and compares one sorted list per side with English's compiled body's, so no figure is read across a block.
  `translatedModuleProblems` reads the front matter only, each field without a default-ignorable code point too. A
  translation that does not compile gets `module-closed-body` and none of the three; while English's body does not
  compile, the translation gets the ban list and the hyphen check, and English's own run reports its body. English's own checks still read its source
  through `plainText`, which drops every tag, one in code included, keeps a fence's info string and decodes no
  character reference, so on English they can over-report or miss: a limit carried to the next session.
- 2026-11-24: a translated body's ban list also reads its source body with the English module's three reads
  (`bodyFindings`, `packages/content/src/modules-validate.ts`: as it stands, joined, and the German line rule on the
  lines the page sets). These reads run beside the block read of the entry above, with no change to `pageOf`.

  A source finding and a block finding pair when both have one rule and the words of one stand in order within the
  other's. The pairing is a maximum matching, so each block finding pairs with at most one source finding, whatever
  the order of the blocks. A line both reads refuse is reported once, in the block read's quote, and a phrase refused
  on two lines is reported twice. Neither read gives a source line. So the pairing can merge two lines when each read
  refuses only one of them and both hold the same words.

  The block read joins a hard break, an inline `<PastPerformance />`, and a fence's lines with a space and reads every
  block whole. Alone, it passed 21 of the 148 decided rows of D4's case table (#421) that English refuses, among them
  a capital German form after a hard break. With both reads a translation's body refuses each of the 106 rows English
  refuses, as many times per rule as English.

  The source read brings English's limits with it: a fence's info string is read, which the page does not show. The
  English imperative whose asset follows a source wrap (b:R7) still passes in English and is refused in a translation
  by its block read. The 6 pt-PT translations give 0 new findings.
- 2026-11-17: the plugin reads the modules' translations from `packages/content/i18n/<language>/learn/`, the
  folder beside `dir` (`translations` overrides it, `packages/config/vite/learn-translations.ts`). The build fails on
  a translation whose slug has no English module or whose front matter holds a key a translation does not take. A
  translation's metadata is the English module's, with the translated texts in place of the English ones, parsed by
  the same `parseModule` from the translation's own body, so the reading time counts the translation's words. The
  metadata travels in the translation's chunk as `meta` beside its body (`LEARN_TRANSLATIONS`, under
  `assets/messages/<language>/`, outside the precache), never in the entry. `closedBody` runs on the translation as
  on English, failing at the translation's own line.
- 2026-11-17: a translated module keeps English's section ids, so a Why? link that names a section opens it in every
  language. Compiling a translation, the remark plugin `sourceHeadings` (`packages/config/vite/learn-translations.ts`)
  gives each depth-2 heading the English module's depth-2 heading text at the same position as
  `data.hProperties.sourceHeading`; a heading past English's count keeps its own text. The compiler reads the English
  module of the translation's slug from disk as it compiles the translation, and registers it with `addWatchFile`, so
  under `pnpm dev` an English edit compiles the translation again with the new headings. The English file is watched
  whether or not it parses: while it does not, the translation compiles without `sourceHeadings`, and once it is fixed
  the translation takes the new ids with no restart. The page's h2
  (`packages/app/src/features/learn/lib/body-elements.tsx`) takes its id from `headingId(sourceHeading ?? children)`
  and never passes the prop to the page; `headingId` stays the one slug, and English pages are unchanged. The position
  holds because `pnpm validate:content` matches the two bodies' depth-2 headings in order (the 2026-11-16 entry).
  `why-sections.test.ts` checks every named section against each translation of its module too. A refused link's
  build message now says to write the link's words as plain text.
- 2026-11-17: the page reader is its own file, `packages/config/vite/page-blocks.ts`, and `checkModuleBody` returns
  the compiled page beside `blocks`: `page`, one entry per paragraph, heading (with its depth) or code block, with the
  same text `blocks` holds, and one per flow element by name where it stands in tree order, so a check can tell the
  section a `<Chart />` sits in. An element inside a sentence stays inside its paragraph's text, and a node outside
  `PAGE_NODES` throws, naming the path and the line, as before. `pageOf` reads it with `pageBlocks`' node rules, and
  `blocks` is the texts of `page` without its elements, so its values are unchanged on every English module and
  every translation. A check of a module's figures reads `page`, never a second split of the MDX source.
- 2026-11-17: a translation's metadata leaves its body's chunk (this supersedes the `meta` of the entry above on the
  plugin's reading of translations). Each language with a translation folder gets one virtual module,
  `virtual:learn-meta/<language>`, whose default export maps each translated slug to its metadata; `virtual:learn-modules`
  exports `LEARN_META`, a lazy import of it per language. The same read that builds `LEARN_MODULES` builds it and
  watches the same files, so under `pnpm dev` an English front-matter edit, a save that does not parse and the fix all
  reach it with no restart. Its chunk goes under `assets/messages/<language>/learn-meta-<hash>.js`, outside the entry
  and the precache. Learn's index shows each translated module's title, idea and reading time in the person's
  language (`useModuleIndex` in `packages/app/src/features/learn/lib/bodies.ts`): English, its title and idea marked
  `lang="en"`, stands until the chunk resolves and for good if it fails, and an untranslated module stays English and
  marked. A module's screen reads its translated metadata from the same chunk beside its body's.
- 2026-11-18: `pageOf` records where each block stands, since the page shows an ordered list item's number, which no
  block's text holds (`1975. Text.` is a list that starts at 1975). A block below the page's top level names its
  innermost `container` (`listItem`, `blockquote` or `mdxJsxFlowElement`), and the first block of an ordered item
  carries `listNumbers`, the number the page shows for each item it opens (the list's start, 1 by default, plus the
  item's place), outermost first. An item with no block reads as an empty paragraph, since the page still shows its
  marker. Both fields are optional and unset on the top level, so `blocks` keeps its strings on every live module
  (`page-blocks.test.ts` compares them with the reader as it stood before). A translated body's number check reads
  each shown number as one of the page's numbers, on both sides, and a translated chart section refuses every block
  in a container (`docs/CONTENT-STYLE.md` §4 R5).
- 2026-11-18: `pageOf` keeps a heading's, paragraph's or code block's decoded text from before it drops the
  default-ignorable code points in `written`, and sets it only when it dropped one. R7 reads a count, its gap and its
  noun from `written` (`docs/CONTENT-STYLE.md` §4 R7).
- 2026-12-31: a guide is not a Learn module and does not use this compiler, which leaves with the planner (#888). It is
  Markdown in a closed form with a reader of its own, `packages/content/src/loaders/guides.ts`, whose blocks the page
  draws itself (`packages/content/README.md`, A guide). So the compile step leaves with the last module, with no
  exception for the guide. The two share the front matter's reader, `packages/content/src/front-matter.ts`.

## Corrections recorded on 2026-12-27

- 2026-12-27, the re-plan of the same day (`docs/UX.md` §12): Learn's page, its "Why?" sheets and the simulator leave with
  the planner (ADR-0071). `docs/EDUCATION.md` names the place of each module's text. The compile step leaves with the
  last module, unless the guide is written as one.
- 2026-12-31: the guide is not written as one (Deviations, the entry of the same day).
