import type { Plugin } from 'vite';

// The module every transformed story file imports its `testStory` from (Storybook's Vitest addon,
// `@storybook/addon-vitest/internal/test-utils`); render-only.test.ts fails by name if it moves.
const TEST_UTILS = '@storybook/addon-vitest/internal/test-utils';
const VIRTUAL = '\0render-only-test-utils';

/** A story's or a meta's annotations without its play function. */
export function withoutPlay<T extends object>(annotations: T): Omit<T, 'play'> {
  const { play, ...rest } = annotations as T & { play?: unknown };
  return rest;
}

/**
 * A story project that renders each story and runs axe, with every play function skipped: the
 * packages/app projects in pt-PT and German, whose plays still find elements by English names
 * (docs/ENGINEERING.md §2). Each story file's import of `testStory` resolves to a virtual module
 * that re-exports the addon's module and wraps `testStory`, so the story and its meta reach it
 * without `play`. `enforce: 'pre'` places the resolveId before Vite's own, and before its
 * pre-bundled copy of the module; the virtual module's own import of the original passes through.
 */
export function renderOnly(): Plugin {
  return {
    name: 'poc:render-only',
    enforce: 'pre',
    resolveId(id, importer) {
      return id === TEST_UTILS && importer !== VIRTUAL ? VIRTUAL : null;
    },
    load(id) {
      if (id !== VIRTUAL) return null;
      return [
        `export * from '${TEST_UTILS}';`,
        `import { testStory as original } from '${TEST_UTILS}';`,
        `const withoutPlay = ${withoutPlay.toString()};`,
        'export const testStory = (options) =>',
        '  original({ ...options, story: withoutPlay(options.story), meta: withoutPlay(options.meta) });',
      ].join('\n');
    },
  };
}
