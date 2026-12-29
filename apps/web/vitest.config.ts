import { resolve } from 'node:path';
import { learnPlugins, MODULE_BODY_ELEMENTS } from '@proofofcalm/config/vite';
import { parseModule } from '@proofofcalm/content/modules';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  // The Learn modules as the prerender reads them (ADR-0048), so the site tests render the public Learn pages.
  plugins: learnPlugins({
    dir: resolve(import.meta.dirname, '../../packages/content/learn'),
    parseModule,
    elements: MODULE_BODY_ELEMENTS,
  }),
  test: {
    environment: 'node',
    include: [
      'lib/**/*.test.ts',
      'src/**/*.test.ts',
      'server/**/*.test.ts',
      'scripts/**/*.test.ts',
      'lighthouse/**/*.test.ts',
    ],
    // Playwright owns e2e/ (`pnpm test:e2e`); Vitest never collects a spec from it.
    exclude: [...configDefaults.exclude, 'e2e/**'],
    // Slowest on 2026-12-29: scripts/site-today.test.ts, whose cases each start a Vite module runner, cut off at 10 s on a
    // busy computer (9,250 ms in another run); lighthouse/rc.test.ts, which loads all of Lighthouse, cut off at 5 s in
    // its first run after an install and 5,994 ms on a busy computer. 120 s is 12 times the 10 s: short of
    // docs/BRIEF-LESSONS.md (6 times the worst in a third of the limit). A limit on a case, a describe or a hook
    // overrides this one: write one there only to go above it.
    testTimeout: 120_000,
    hookTimeout: 120_000,
    // One dot per test in CI and under `pnpm check` (CREW_QUIET): the output stays short.
    reporters: process.env.CI || process.env.CREW_QUIET ? ['dot'] : ['default'],
  },
});
