import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['**/node_modules/**'],
    // Slowest on a busy computer (2026-12-29): two data/daily.test.ts cases, cut off at 45 s; then a git case of
    // content-review/propose.test.ts, 28,666 ms (its cases and data/commit-step.test.ts's passed 30 s before). 120 s is
    // about 4 times the 28,666 ms, under 3 times the 45 s: short of docs/BRIEF-LESSONS.md (6 times the worst in a third
    // of the limit). A limit on a case, a describe or a hook overrides this one: write one there only to go above it.
    testTimeout: 120_000,
    hookTimeout: 120_000,
    // One dot per test in CI and under `pnpm check` (CREW_QUIET): the output stays short.
    reporters: process.env.CI || process.env.CREW_QUIET ? ['dot'] : ['default'],
  },
});
