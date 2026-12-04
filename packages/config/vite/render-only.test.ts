import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { describe, expect, it } from 'vitest';
import { renderOnly, withoutPlay } from './render-only.ts';

const SPECIFIER = '@storybook/addon-vitest/internal/test-utils';
const VIRTUAL = '\0render-only-test-utils';

const hook = <K extends 'resolveId' | 'load'>(plugin: Plugin, name: K) =>
  plugin[name] as unknown as (this: unknown, id: string, importer?: string) => unknown;
const resolveId = (id: string, importer?: string) => hook(renderOnly(), 'resolveId').call({}, id, importer);
const load = (id: string) => hook(renderOnly(), 'load').call({}, id);

describe('renderOnly', () => {
  it('runs before the core plugins, so its resolveId sees the specifier first', () => {
    expect(renderOnly().enforce).toBe('pre');
  });

  it('redirects the addon test utilities to the virtual module', () => {
    expect(resolveId(SPECIFIER, '/repo/packages/app/src/a.stories.tsx')).toBe(VIRTUAL);
  });

  it('leaves the specifier alone when the virtual module imports the original', () => {
    expect(resolveId(SPECIFIER, VIRTUAL)).toBeFalsy();
  });

  it('leaves every other specifier alone', () => {
    expect(resolveId('@storybook/addon-vitest', '/repo/a.stories.tsx')).toBeFalsy();
    expect(resolveId('storybook/test', '/repo/a.stories.tsx')).toBeFalsy();
  });

  it('loads a module that re-exports the original and wraps testStory with withoutPlay', () => {
    const code = load(VIRTUAL);
    expect(typeof code).toBe('string');
    expect(code).toContain(`export * from '${SPECIFIER}';`);
    expect(code).toContain(`import { testStory as original } from '${SPECIFIER}';`);
    expect(code).toContain(withoutPlay.toString());
    expect(code).toMatch(
      /export const testStory = .*story: withoutPlay\(options\.story\).*meta: withoutPlay\(options\.meta\)/s,
    );
  });

  it('loads nothing for any other id', () => {
    expect(load('/repo/a.stories.tsx')).toBeFalsy();
  });
});

describe('withoutPlay', () => {
  it('drops play and keeps the rest', () => {
    const play = async () => {};
    const args = { name: 'x' };
    const result = withoutPlay({ play, args, tags: ['test'] });
    expect(result).toEqual({ args, tags: ['test'] });
    expect('play' in result).toBe(false);
  });

  it('leaves annotations without a play as they were', () => {
    expect(withoutPlay({ args: {} })).toEqual({ args: {} });
  });
});

// A Storybook upgrade that moves or renames the module fails here by name, instead of turning every
// language story red. The file is read, not imported: it pulls in vitest's browser context.
describe('the addon module renderOnly wraps', () => {
  const fromApp = createRequire(resolve(import.meta.dirname, '../../app/package.json'));

  it('still resolves from packages/app and still exports testStory', () => {
    const file = fromApp.resolve(SPECIFIER);
    expect(readFileSync(file, 'utf8')).toMatch(/export\s*\{[^}]*\btestStory\b[^}]*\}/);
  });
});
