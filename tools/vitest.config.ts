import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['**/*.test.ts'],
    exclude: ['**/node_modules/**'],
    // Git tests took up to 11,276 ms on a busy computer; six times that is 68 s of the 120 (docs/BRIEF-LESSONS.md).
    // A limit written on a case, a describe or a hook overrides this one: write one there only to go above it.
    testTimeout: 120_000,
    hookTimeout: 120_000,
    // One dot per test in CI and under `pnpm check` (CREW_QUIET): the output stays short.
    reporters: process.env.CI || process.env.CREW_QUIET ? ['dot'] : ['default'],
  },
});
