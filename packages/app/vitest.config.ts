import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { learnPlugins, MODULE_BODY_ELEMENTS, renderOnly } from '@proofofcalm/config/vite';
import { parseModule } from '@proofofcalm/content/modules';
import { TESTED_VIEWPORTS } from '@proofofcalm/ui/storybook';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// Pre-bundled before the run: a dependency Vite discovers mid-run reloads the page and breaks the
// suites (Storybook's Vitest addon FAQ). Every entry point the screens and their providers import
// belongs here, from this package's own dependencies (Vite resolves the list from here, so
// packages/ui's, lucide-react among them, cannot be named and are found through its linked sources);
// the React Compiler's Babel plugin (.storybook/main.ts) adds react/compiler-runtime itself.
const PREBUNDLED = [
  'idb',
  'react-dom/server',
  'use-intl',
  'wouter',
  'wouter/memory-location',
  'zustand',
  'zustand/vanilla',
];

// When STORIES_BROWSER_LOG names a folder (the stories job in CI, .github/workflows/ci.yml), Chromium
// logs to its stderr and Playwright's browser lines (each launch and its pid, that stderr, how the
// process exited) go to browser-app.log there, so a lost page leaves its cause (docs/BUILD-PROMPT.md).
// Playwright's `logger` launch option receives only its API calls, so the lines come from its
// `pw:browser` debug channel, which DEBUG_FILE sends to a file: set here, before the provider loads
// Playwright, so that packages/ui's run does not write the same file. Unset, nothing changes.
const browserLogDir = process.env.STORIES_BROWSER_LOG;
if (browserLogDir) {
  const dir = resolve(browserLogDir);
  mkdirSync(dir, { recursive: true });
  process.env.DEBUG = [process.env.DEBUG, 'pw:browser'].filter(Boolean).join(',');
  process.env.DEBUG_FILE = join(dir, 'browser-app.log');
}
const providerOptions = browserLogDir ? { launchOptions: { args: ['--enable-logging=stderr', '--v=0'] } } : undefined;

// Every story runs as a browser test with axe in each combination of the phone and desktop widths
// and the light and dark themes (docs/ENGINEERING.md §2), as in packages/ui; and in pt-PT and German
// at both widths in the light theme only (the theme changes colours alone, and the English projects
// cover both), render and axe with every play function skipped by renderOnly, since the plays still
// find elements by English names. The Storybook configuration directory is read relative to the
// working directory, which turbo and `pnpm --filter` set to this package. Each project gets its own
// instances array: a shared one fails at startup ("project name … already defined").
const storyProject = (name: string, initialGlobals: Record<string, unknown>, playsSkipped = false) => ({
  extends: true,
  optimizeDeps: { include: PREBUNDLED },
  plugins: [
    ...(playsSkipped ? [renderOnly()] : []),
    storybookTest({
      configDir: '.storybook',
      // Its default stubs every `.mdx` import with an empty module, which the Learn pipeline would refuse.
      disableAddonDocs: false,
      initialGlobals,
    }),
  ],
  test: {
    name,
    browser: {
      enabled: true,
      provider: playwright(providerOptions),
      headless: true,
      instances: [{ browser: 'chromium' as const }],
    },
  },
});
const storyProjects = TESTED_VIEWPORTS.flatMap((viewport) =>
  (['light', 'dark'] as const).map((theme) =>
    storyProject(`storybook:${viewport}:${theme}`, { theme, viewport: { value: viewport, isRotated: false } }),
  ),
);
const languageProjects = (['pt-PT', 'de'] as const).flatMap((language) =>
  TESTED_VIEWPORTS.map((viewport) =>
    storyProject(
      `storybook:${language}:${viewport}:light`,
      { theme: 'light', language, viewport: { value: viewport, isRotated: false } },
      true,
    ),
  ),
);

export default defineConfig({
  test: {
    // One dot per test in CI and under `pnpm check` (CREW_QUIET): the output stays short.
    reporters: process.env.CI || process.env.CREW_QUIET ? ['dot'] : ['default'],
    projects: [
      {
        // The Learn pipeline over the fixture folder (ADR-0048), so the tests import `.mdx` and the virtual
        // module as a host does, with the host's one element; packages/content/learn stays out, and no test depends
        // on a real module.
        plugins: learnPlugins({
          dir: resolve(import.meta.dirname, 'src/features/learn/fixtures'),
          parseModule,
          elements: MODULE_BODY_ELEMENTS,
        }),
        test: {
          // The lib modules run in Node; a component test chooses jsdom per file
          // (`// @vitest-environment jsdom`, ADR-0024).
          name: 'unit',
          environment: 'node',
          // Vitest 5's persistent module cache would keep an unchanged test's old `import.meta.glob`
          // expansion, so a new message file went unread locally (#413). Off for the tests that glob
          // the message files: lib/i18n's locales, language, control-names, precompiled and twins,
          // and onboarding's disclosure test.
          fsModuleCache: false,
          include: ['src/**/*.test.{ts,tsx}'],
        },
      },
      ...storyProjects,
      ...languageProjects,
    ],
  },
});
