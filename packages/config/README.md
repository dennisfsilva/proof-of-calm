# @proofofcalm/config

Shared configuration, dev-time only. Biome and ESLint are root files (ADR-0025); Vitest and Playwright
configs live in their packages. See `docs/ENGINEERING.md`.

- `tsconfig.base.json`, `tsconfig.react.json`: the TypeScript bases.
- `dependency-cruiser.cjs`: the dependency rule of `docs/ARCHITECTURE.md`, run by `pnpm lint:deps`.
  Beside the layer rules: `wouter-only-in-navigation` (the router is imported only by
  `packages/app/src/lib/navigation`, ADR-0045 §9), `no-next-anywhere` (nothing under `apps` or
  `packages` imports `next`, ADR-0045 step 6) and `hosts-never-reach-server` (nothing under a
  host's `src/` reaches `server-only`, `@upstash/redis`, `@vercel/functions` or `apps/web`'s server
  folders, directly or through other modules; ADR-0045 §11), `learn-modules-only-in-learn` (only
  `packages/app/src/features/learn` and tests import `virtual:learn-modules`, ADR-0048, Deviations);
  the two test-data rules, `product-reaches-only-product` and `no-test-data-in-product`:
  `docs/ARCHITECTURE.md`, Packages and their boundaries.
- `vite/`: the hosts' Vite factory and its plugins (`@proofofcalm/config/vite`, ADR-0045):
  - `createHostConfig({ host, root, document, parseModule, prices, env })`: the Learn modules' plugins ahead of React, React
    with the compiler through Babel (its `include` covers `.mdx`), Tailwind, the six plugins below
    (and, on the web host, the chunk report), `resolve.dedupe: ['react']`, `build.assetsInlineLimit: 0`,
    Rolldown's `output.codeSplitting` from `chunkGroups()` and `output.chunkFileNames`, which puts
    another language's chunks of messages and content (a translated Learn module's and the language's
    Learn metadata, `learn-meta-<hash>.js`, included) under
    `assets/messages/<locale>/` (outside the worker's precache, ADR-0045's Deviations of 2026-11-15
    and 2026-11-16), names every other automatic shared chunk (neither an entry, a dynamic-import entry
    nor the document's group) by its hash alone, `assets/<hash>.js`, since Today's entry lists each shared chunk
    it may load in its preload list and a name there counts against Today's budget (since 2026-11-30;
    the figures: `docs/ENGINEERING.md` §4), and keeps `<name>-<hash>.js` for the rest,
    the host's `import.meta.env.VITE_API_BASE` and `VITE_SERVICE_WORKER`, the languages flag
    `__POC_LANGUAGES__` (`listed` only on the web host with `VERCEL_ENV` `preview` or `development`, read from
    `env`, `process.env` by default; ADR-0023, Deviations of 2026-11-18), and the document (`index.html` in the
    wrapper). On the web host `document` says which of its two documents the pass builds (ADR-0071 item 2), and with it
    four things: `planner` (the default) is `planner.html`, the font `calm-sans-latin`, the entry chunk `today` with
    the features `shell` and `today`, and the report `chunk-report.json`; `app` is `app.html`, the font
    `besley-latin`, the entry chunk `home` with no feature yet, and the report `chunk-report-app.json`. `parseModule` is the host's import from
    `@proofofcalm/content/modules` (ADR-0048, Deviations).
  - `learnPlugins({ dir, parseModule, elements })` (ADR-0048): three plugins, in order. The front-matter
    transform blanks the block between the two `---` lines and keeps every line number; `@mdx-js/rollup`
    in the `pre` phase with the remark plugin `closedBody`, which fails the build, naming the file and
    line, on an `import` or `export`, an `{expression}` (in the text, as an attribute value or as a
    `{...spread}` of an allowed element), an element outside `elements` (none by default; the hosts,
    Storybook and the app's tests pass `MODULE_BODY_ELEMENTS`, ADR-0048, Deviations), an element of
    `MODULE_FLOW_ELEMENTS` (`Chart`) that shares a line with text, where its block would sit inside a
    `<p>`, an allowed element with anything between its tags (each is self-closing and renders no
    children), or a Markdown link, image or link definition (a module holds no link: ADR-0048, Deviations); and the
    virtual module `virtual:learn-modules`, which reads the `.mdx` files of `dir` (the hosts: the Learn folder
    of `packages/content`; `packages/app`'s tests and stories: its fixture folder; a missing folder is
    no modules), parses each with `parseModule` (a failed parse
    or two files with one slug fails the build) and exports `LEARN_MODULES`, the metadata in the slug
    order of `docs/EDUCATION.md` §10 with no body text, and `LEARN_BODIES`, one lazy import per slug, so
    each body is its own chunk and imports only `react/jsx-runtime`; per language with translations,
    `LEARN_TRANSLATIONS`, one lazy import per translated body, and `LEARN_META`, a lazy import of
    `virtual:learn-meta/<language>`, every translated slug's metadata, built by the same read and fresh under
    `pnpm dev` (ADR-0048's last entry of 2026-11-17, on `LEARN_META`). A translated module compiles with
    `closedBody` and `sourceHeadings`, the English module's h2 texts by position, so each h2 keeps the
    English section id; the English module of its slug is read from disk and watched whether or not it
    parses (ADR-0048's entry of 2026-11-17).
  - `checkModuleBody(source, path, elements = MODULE_BODY_ELEMENTS)`: the same compiler and `closedBody` on
    one module with its front matter blanked; `problem` is the build's message or null, `flow` names the
    tree's flow elements, and `elements` every element as `flow:<Name>` or `text:<Name>` and every depth-2
    heading as `heading:2` in tree order, so an escaped element or one in code is none. `blocks` is the
    words the page shows (`pageBlocks`): one string per paragraph, heading or code block in tree order as
    the parser decoded it, a character reference included, inside a block the text of every node joined
    with no space between, a hard break as one space, and every default-ignorable code point removed; an attribute's value and a
    fence's info string are not in it, and a node type outside `PAGE_NODES` throws. `page` is the page
    in tree order (`pageOf`, `packages/config/vite/page-blocks.ts`): each heading with its depth, each
    paragraph and code block with its text, and each flow element by name, empty when the body does not
    compile; `blocks` is the texts of `page` without its elements. A block below the top level names its
    innermost `container` (listItem, blockquote or mdxJsxFlowElement); the first block of an ordered list
    item carries `listNumbers`, the number the page shows for each item it opens (the list's start plus the
    item's place), and an item with no block reads as an empty paragraph. A paragraph's `marks`, set only when
    non-empty, name each inline node other than text it holds (emphasis, strong, inlineCode, break,
    mdxJsxTextElement) once in tree order, then `ignorable` when a default-ignorable code point was removed.
    A heading, paragraph or code block that lost one keeps its text from before the removal in `written`,
    set only then. The count check (R7) reads it. Only `checkModuleBody` reads the page: the build's
    compiler runs without `pageOf`, so `written` never reaches the module the browser loads. `pnpm validate:content`
    runs it, and runs the ban list and the hyphen check on each of a translated module's `blocks`. It
    compares the module's `elements` with its English module's (`module-overlay-elements`). It reads the
    numbers of each of its `blocks` on its own, and each ordered item's `listNumbers`, and compares them,
    pooled into one sorted list on each side, with English's (`overlay-number-mismatch`).
  - `bootScriptPlugin()`: after every other html hook, in the client build only, the one module entry
    becomes the inline boot script `BOOT_SCRIPT` with the entry URL in `data-entry`; its fixed text
    has the fixed hash `BOOT_SCRIPT_HASH` that the CSP carries (`sha256()` computes such a hash). An
    inline script the source document does not hold fails the build (§3).
  - `fontPreloadPlugin({ file })`: the preload link of the one font the document names (the planner's
    text font, the new app's Besley), its hashed name read from the bundle (§7).
  - `precompileMessagesPlugin()`: every imported `messages/**/*.json` compiled with `icu-minify` and
    `use-intl/format-message` aliased to its format-only entry, so the ICU parser leaves the bundle (§8).
  - `clientNeverImportsServer()`: the client build fails in `resolveId` when a server module is
    resolved, naming the importer chain (§11, the first of the three guards).
  - `noChunkCycles()`: both hosts; fails the build on a static import cycle between chunks, naming
    it, since without `strictExecutionOrder` a chunk in one can run before the chunk it reads
    (`docs/ENGINEERING.md` §4).
  - `pricesPlugin({ dir, publish })`: the reference closes (`packages/data/README.md`, D8). The hosts pass
    `packages/data/prices` and `PUBLISH.display` from `@proofofcalm/data/publish`. While `publish` is on,
    the client build copies each `<COIN>-EUR.json` and `index.json` to `<outDir>/data/prices/` and the dev
    server answers `/data/prices/<name>` for those names alone as `application/json; charset=utf-8`; every
    other name under the path, a traversal included, is a 404. While it is off, the build writes no `data/`
    and the dev server answers 404 there too, so dev shows what the build serves (ADR-0045, Deviations of
    2026-12-01).
  - `renderOnly()`: not a host plugin; packages/app's pt-PT and German story projects put it first.
    In the `pre` phase it resolves `@storybook/addon-vitest/internal/test-utils` to a virtual module
    that re-exports it and wraps `testStory` with `withoutPlay`, so each story renders and runs axe
    with its play function and its meta's skipped (`docs/ENGINEERING.md` §2). Its test fails by name
    when a Storybook upgrade moves that module or drops `testStory`.
  - `chunkGroups({ name, features })` (`packages/config/vite/chunk-groups.ts`): not a plugin; the
    code-splitting options, one group, `name`, that keeps the modules the document's entry imports
    statically in its chunk, entering the modules of a feature outside `features` only for the names the
    entry imports; Today's by default (`docs/ENGINEERING.md` §4).
  - `chunkReport({ file })`: web host only, once per document; writes every chunk's brotli size at
    quality 3 and its share of code outside `node_modules` to `file` under `node_modules/.cache`:
    `chunk-report.json` for the planner, which `tools/size/today.ts` reads, and `chunk-report-app.json`
    for the new app; `tools/size/documents.ts` reads both (`docs/ENGINEERING.md` §4).

Run: `pnpm --filter @proofofcalm/config test` (the guard tests run a real `vite build` on a fixture
under a temporary directory) and `pnpm --filter @proofofcalm/config typecheck`; both run under
`pnpm check` through turbo.
