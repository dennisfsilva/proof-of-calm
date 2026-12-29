import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Plugin, PluginOption } from 'vite';
import { describe, expect, it } from 'vitest';
import { createHostConfig, type HostConfigOptions } from './host-config.ts';

/** The plugins in a config, nested arrays flattened (the React plugin returns several). */
function pluginsOf(plugins: PluginOption[] | undefined): Plugin[] {
  const found: Plugin[] = [];
  const visit = (option: PluginOption): void => {
    if (Array.isArray(option)) for (const inner of option) visit(inner);
    else if (option && typeof option === 'object' && 'name' in option) found.push(option);
  };
  for (const option of plugins ?? []) visit(option);
  return found;
}

const pluginNames = (plugins: PluginOption[] | undefined): string[] => pluginsOf(plugins).map(({ name }) => name);

const OWN = [
  'poc:precompile-messages',
  'poc:client-never-imports-server',
  'poc:font-preload',
  'poc:no-chunk-cycles',
  'poc:prices',
  'poc:boot-script',
];
const parseModule = () => ({ ok: false as const, error: [] });
const prices = { dir: '/repo/packages/data/prices', publish: false };

describe('createHostConfig', () => {
  it('web: React with the compiler through Babel, Tailwind, the six plugins and the chunk report, planner.html, no inlined assets', () => {
    const config = createHostConfig({ host: 'web', root: '/repo/apps/web', parseModule, prices, env: {} });
    const names = pluginNames(config.plugins);
    for (const name of OWN) expect(names).toContain(name);
    expect(names.some((name) => name.includes('react'))).toBe(true);
    expect(names.some((name) => name.includes('babel'))).toBe(true);
    expect(names.some((name) => name.includes('tailwindcss'))).toBe(true);
    expect(names.indexOf('poc:boot-script')).toBe(names.length - 1);
    expect(names).toContain('poc:chunk-report');
    expect(config.root).toBe('/repo/apps/web');
    expect(config.build?.assetsInlineLimit).toBe(0);
    expect(config.build?.rolldownOptions?.input).toBe(resolve('/repo/apps/web', 'planner.html'));
    expect(config.define).toEqual({
      'import.meta.env.VITE_API_BASE': '""',
      'import.meta.env.VITE_SERVICE_WORKER': '"on"',
      __POC_LANGUAGES__: '"visible"',
    });
  });

  it('mobile: index.html, the absolute API origin, no service worker and no chunk report (ADR-0045 §10)', () => {
    const config = createHostConfig({ host: 'mobile', root: '/repo/apps/mobile', parseModule, prices, env: {} });
    expect(pluginNames(config.plugins)).toEqual(expect.arrayContaining(OWN));
    expect(pluginNames(config.plugins)).not.toContain('poc:chunk-report');
    expect(config.build?.rolldownOptions?.input).toBe(resolve('/repo/apps/mobile', 'index.html'));
    expect(config.define).toEqual({
      'import.meta.env.VITE_API_BASE': '"https://proofofcalm.com"',
      'import.meta.env.VITE_SERVICE_WORKER': '"off"',
      __POC_LANGUAGES__: '"visible"',
    });
  });

  // The web host builds one document per pass (ADR-0071 item 1); the planner is the default until it leaves.
  describe("the web host's documents", () => {
    /** What a pass makes: its input, the font it preloads, its entry chunk's name and the report it writes. */
    function pass(document?: HostConfigOptions['document']) {
      const root = mkdtempSync(join(tmpdir(), 'poc-host-config-'));
      try {
        const config = createHostConfig({
          host: 'web',
          root,
          parseModule,
          prices,
          env: {},
          ...(document && { document }),
        });
        const plugin = (name: string) => pluginsOf(config.plugins).find((each) => each.name === name);
        const { input, output } = config.build?.rolldownOptions ?? {};
        if (!output || Array.isArray(output)) throw new Error('expected one output');
        const { codeSplitting, chunkFileNames } = output;
        if (typeof codeSplitting !== 'object' || typeof chunkFileNames !== 'function') throw new Error('expected both');
        const named = (name: string) =>
          chunkFileNames({ name, isEntry: false, isDynamicEntry: false, facadeModuleId: null } as Parameters<
            typeof chunkFileNames
          >[0]).includes('[name]');
        // The preload plugin names its font when the bundle does not hold it, and the report plugin writes its file.
        const preload = plugin('poc:font-preload')?.transformIndexHtml as { handler: (...args: unknown[]) => unknown };
        let font = '';
        try {
          preload.handler('', { bundle: {} });
        } catch (error) {
          font = /^(\S+)\.woff2 is not in the bundle/.exec(String((error as Error).message))?.[1] ?? '';
        }
        const report = plugin('poc:chunk-report')?.generateBundle as { handler: (...args: unknown[]) => void };
        report.handler({}, {});
        return {
          input:
            input === resolve(root, 'planner.html')
              ? 'planner.html'
              : input === resolve(root, 'app.html') && 'app.html',
          font,
          groups: codeSplitting.groups?.map((group) => group.debugName),
          named: ['today', 'home'].filter(named),
          reports: readdirSync(join(root, 'node_modules/.cache')),
        };
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }

    it("the planner's: planner.html, the planner's text font, Today's chunk and chunk-report.json", () => {
      const planner = {
        input: 'planner.html',
        font: 'calm-sans-latin',
        groups: ['today'],
        named: ['today'],
        reports: ['chunk-report.json'],
      };
      expect(pass('planner')).toEqual(planner);
      expect(pass(), 'the default').toEqual(planner);
    });

    it("the new app's: app.html, Besley, Home's chunk and chunk-report-app.json", () => {
      expect(pass('app')).toEqual({
        input: 'app.html',
        font: 'besley-latin',
        groups: ['home'],
        named: ['home'],
        reports: ['chunk-report-app.json'],
      });
    });

    it('the mobile host has one document and takes no other', () => {
      const options = { host: 'mobile', root: '/repo/apps/mobile', parseModule, prices } as const;
      expect(() => createHostConfig({ ...options, document: 'app' })).toThrow(/web host/);
    });
  });

  // The language picker's flag (ADR-0023, Deviations of 2026-11-18): only Vercel's own VERCEL_ENV lists the
  // preview languages, and only on the web host's preview and development deployments; anything else, a stray
  // VITE_* variable included (Vite hands every one to import.meta.env), gives English alone.
  describe('the languages flag', () => {
    const flag = (host: 'web' | 'mobile', env: Record<string, string | undefined>) =>
      createHostConfig({ host, root: `/repo/apps/${host}`, parseModule, prices, env }).define?.__POC_LANGUAGES__;

    it("lists the preview languages on the web host's preview and development deployments", () => {
      expect(flag('web', { VERCEL_ENV: 'preview' })).toBe('"listed"');
      expect(flag('web', { VERCEL_ENV: 'development' })).toBe('"listed"');
    });

    it('keeps them hidden in production, without VERCEL_ENV, on the mobile host and for any other value', () => {
      expect(flag('web', { VERCEL_ENV: 'production' })).toBe('"visible"');
      expect(flag('web', {})).toBe('"visible"');
      expect(flag('web', { VERCEL_ENV: '' })).toBe('"visible"');
      expect(flag('web', { VERCEL_ENV: 'Preview' })).toBe('"visible"');
      expect(flag('mobile', { VERCEL_ENV: 'preview' })).toBe('"visible"');
      expect(flag('mobile', { VERCEL_ENV: 'development' })).toBe('"visible"');
    });

    it('ignores a stray VITE_* variable on a production build', () => {
      const env = {
        VERCEL_ENV: 'production',
        VITE_LANGUAGES: 'listed',
        VITE_POC_LANGUAGES: 'listed',
        VITE_VERCEL_ENV: 'preview',
      };
      const config = createHostConfig({ host: 'web', root: '/repo/apps/web', parseModule, prices, env });
      expect(config.define?.__POC_LANGUAGES__).toBe('"visible"');
      // The flag is no import.meta.env key, so no VITE_* variable can stand in for it.
      expect(Object.keys(config.define ?? {}).filter((key) => /LANGUAGE/i.test(key))).toEqual(['__POC_LANGUAGES__']);
    });

    it("reads process.env when no env is given (the hosts' vite.config.ts)", () => {
      const before = process.env.VERCEL_ENV;
      process.env.VERCEL_ENV = 'preview';
      try {
        expect(
          createHostConfig({ host: 'web', root: '/repo/apps/web', parseModule, prices }).define?.__POC_LANGUAGES__,
        ).toBe('"listed"');
      } finally {
        if (before === undefined) delete process.env.VERCEL_ENV;
        else process.env.VERCEL_ENV = before;
      }
    });
  });

  it("both hosts carry the code-splitting groups that keep Today's static modules together", () => {
    for (const host of ['web', 'mobile'] as const) {
      const output = createHostConfig({ host, root: `/repo/apps/${host}`, parseModule, prices }).build?.rolldownOptions
        ?.output;
      const splitting = output && !Array.isArray(output) ? output.codeSplitting : undefined;
      if (typeof splitting !== 'object') throw new Error(`${host}: expected codeSplitting groups`);
      expect(splitting.groups?.map((group) => group.debugName)).toEqual(['today']);
    }
  });

  it("puts a hidden language's message chunks under assets/messages/<locale>/, English's and the rest under assets/", () => {
    const output = createHostConfig({ host: 'web', root: '/repo/apps/web', parseModule, prices }).build?.rolldownOptions
      ?.output;
    const name = output && !Array.isArray(output) ? output.chunkFileNames : undefined;
    if (typeof name !== 'function') throw new Error('expected a chunkFileNames function');
    // A message or content chunk is a dynamic-import entry, and so is the facade-less case's group below.
    const chunk = (facadeModuleId: string | null) =>
      ({ name: 'x', isEntry: false, isDynamicEntry: true, facadeModuleId }) as Parameters<typeof name>[0];
    expect(name(chunk('/repo/packages/app/src/messages/pt-PT/learn.json'))).toBe(
      'assets/messages/pt-PT/[name]-[hash].js',
    );
    expect(name(chunk('C:\\repo\\packages\\app\\src\\messages\\de\\log.json'))).toBe(
      'assets/messages/de/[name]-[hash].js',
    );
    expect(name(chunk('/repo/packages/app/src/messages/en/learn.json'))).toBe('assets/[name]-[hash].js');
    // A language's content chunks join them (ADR-0057); English content keeps assets/.
    expect(name(chunk('/repo/packages/content/rules/pt-PT/pt.json'))).toBe('assets/messages/pt-PT/[name]-[hash].js');
    expect(name(chunk('C:\\repo\\packages\\content\\i18n\\pt-PT\\jurisdictions\\pt.json'))).toBe(
      'assets/messages/pt-PT/[name]-[hash].js',
    );
    expect(name(chunk('/repo/packages/content/i18n/de/templates/steady.json'))).toBe(
      'assets/messages/de/[name]-[hash].js',
    );
    // A translated Learn module's chunk and its language's metadata module (ADR-0048 Deviations); English modules keep
    // assets/.
    expect(name(chunk('C:\\repo\\packages\\content\\i18n\\pt-PT\\learn\\start-here.mdx'))).toBe(
      'assets/messages/pt-PT/[name]-[hash].js',
    );
    expect(name(chunk('\0virtual:learn-meta/pt-PT'))).toBe('assets/messages/pt-PT/learn-meta-[hash].js');
    expect(name(chunk('\0virtual:learn-meta/de'))).toBe('assets/messages/de/learn-meta-[hash].js');
    expect(name(chunk('/repo/packages/content/learn/start-here.mdx'))).toBe('assets/[name]-[hash].js');
    expect(name(chunk('/repo/packages/content/rules/pt.json'))).toBe('assets/[name]-[hash].js');
    expect(name(chunk('/repo/packages/content/rules/locales.json'))).toBe('assets/[name]-[hash].js');
    expect(name(chunk('/repo/packages/content/jurisdictions/pt.json'))).toBe('assets/[name]-[hash].js');
    expect(name(chunk('/repo/packages/app/src/features/learn/index.ts'))).toBe('assets/[name]-[hash].js');
    expect(name(chunk(null))).toBe('assets/[name]-[hash].js');
  });

  // Each automatic shared chunk's path sits in Today's preload list (`docs/ENGINEERING.md` §4, 2026-11-30): its
  // name is dropped, every other chunk keeps it.
  it("names an automatic shared chunk by its hash alone and keeps the name of entries and Today's group", () => {
    for (const host of ['web', 'mobile'] as const) {
      const output = createHostConfig({ host, root: `/repo/apps/${host}`, parseModule, prices }).build?.rolldownOptions
        ?.output;
      const name = output && !Array.isArray(output) ? output.chunkFileNames : undefined;
      if (typeof name !== 'function') throw new Error('expected a chunkFileNames function');
      const chunk = (fields: { name: string; isEntry?: boolean; isDynamicEntry?: boolean; facade?: string | null }) =>
        ({
          name: fields.name,
          isEntry: fields.isEntry ?? false,
          isDynamicEntry: fields.isDynamicEntry ?? false,
          facadeModuleId: fields.facade ?? null,
          moduleIds: [],
          exports: [],
        }) as Parameters<typeof name>[0];
      // Automatic shared chunks, with or without a facade.
      expect(name(chunk({ name: 'select' }))).toBe('assets/[hash].js');
      expect(
        name(chunk({ name: 'coin-editor', facade: '/repo/packages/app/src/features/learn/coin-editor.tsx' })),
      ).toBe('assets/[hash].js');
      // A user entry, a lazy screen and another dynamic-import entry, and Today's group keep their names.
      expect(name(chunk({ name: 'planner', isEntry: true, facade: '/repo/apps/web/planner.html' }))).toBe(
        'assets/[name]-[hash].js',
      );
      expect(
        name(chunk({ name: 'screen', isDynamicEntry: true, facade: '/repo/packages/app/src/features/log/screen.tsx' })),
      ).toBe('assets/[name]-[hash].js');
      expect(name(chunk({ name: 'pt', isDynamicEntry: true, facade: '/repo/packages/content/rules/pt.json' }))).toBe(
        'assets/[name]-[hash].js',
      );
      expect(name(chunk({ name: 'today' }))).toBe('assets/[name]-[hash].js');
      // A hidden language's chunk stays under its folder whatever kind it is.
      expect(name(chunk({ name: 'learn', facade: '/repo/packages/app/src/messages/pt-PT/learn.json' }))).toBe(
        'assets/messages/pt-PT/[name]-[hash].js',
      );
    }
  });

  it('the MDX plugins run before react (ADR-0048)', () => {
    const names = pluginNames(createHostConfig({ host: 'web', root: '/repo/apps/web', parseModule, prices }).plugins);
    const react = names.findIndex((name) => name.includes('react'));
    for (const name of ['poc:learn-front-matter', '@mdx-js/rollup', 'poc:learn-modules']) {
      expect(names).toContain(name);
      expect(names.indexOf(name)).toBeLessThan(react);
    }
    expect(names.indexOf('poc:learn-front-matter')).toBeLessThan(names.indexOf('@mdx-js/rollup'));
  });
});
