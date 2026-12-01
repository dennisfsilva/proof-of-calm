import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLISH } from '@proofofcalm/data';
import { describe, expect, it } from 'vitest';

// The simulator shows the reference closes, so the way to /learn/simulator rests on the publish switch's `display`
// (packages/data/README.md, The publish switch). With `display` on, Learn's index reaches the screen through the
// module of slug `simulator` (its row's link is the slug, no string literal) and the result's Why? opens that module;
// a link, a navigation call or the absolute path in any other product file of packages/app is a finding, and a new
// way in changes this test. The route's own `path="/simulator"` is none of these.

const SOURCE = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PRODUCT = /\.tsx?$/;
const NOT_PRODUCT = /\.(?:test|stories|testing)\.tsx?$|\.d\.ts$/;

const LEADS = [
  /\b(?:href|to)\s*=\s*\{?\s*["'`][^"'`]*\/simulator\b/,
  /\b(?:push|replace|navigate)\(\s*["'`][^"'`]*\/simulator\b/,
  /["'`]~?\/learn\/simulator\b/,
];

const leadsIn = (text: string) => LEADS.some((pattern) => pattern.test(text));

function productFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === 'fixtures' || entry.name === 'testing' ? [] : productFiles(path);
    return PRODUCT.test(entry.name) && !NOT_PRODUCT.test(entry.name) ? [path] : [];
  });
}

const WHY_SIMULATOR = /<WhyLink\b[^>]*\bmodule=\{?["'`]simulator["'`]/;

const found = (matches: (text: string) => boolean) =>
  productFiles(SOURCE)
    .filter((file) => matches(readFileSync(file, 'utf8')))
    .map((file) => relative(SOURCE, file).replaceAll('\\', '/'));

describe('the way to the simulator with PUBLISH.display on', () => {
  it('rests on the publish switch', () => {
    expect(PUBLISH.display).toBe(true);
  });

  it('finds a link, a navigation call and the absolute path, and not the route', () => {
    expect(leadsIn('<Link href="/simulator">')).toBe(true);
    expect(leadsIn("<Link href={'~/learn/simulator'}>")).toBe(true);
    expect(leadsIn("router.push('/learn/simulator')")).toBe(true);
    expect(leadsIn('const SIMULATOR = `/learn/simulator`;')).toBe(true);
    expect(leadsIn('<Route path="/simulator">')).toBe(false);
  });

  it('nothing else in the app links or navigates to /learn/simulator', () => {
    expect(productFiles(SOURCE).length).toBeGreaterThan(100);
    expect(found(leadsIn)).toEqual([]);
  });

  it('finds a Why? link to the module simulator, and not to another module', () => {
    expect(WHY_SIMULATOR.test("<WhyLink module='simulator' section='x' name={t('why')} />")).toBe(true);
    expect(WHY_SIMULATOR.test('<WhyLink\n  module="simulator"\n  name={name}\n/>')).toBe(true);
    expect(WHY_SIMULATOR.test('<WhyLink module="cycles" name={t(\'simulator\')} />')).toBe(false);
  });

  it('the result’s Why? opens the module simulator', () => {
    expect(found((text) => WHY_SIMULATOR.test(text))).toEqual(['features/learn/components/simulation-view.tsx']);
  });

  // Learn's index links each module at its slug (components/module-index.tsx), and the module schema allows the
  // slug `simulator`: a module of that slug would be a row leading to the screen with no string literal to find.
  // The files are read as the Learn plugin reads them (packages/config/vite/learn-plugin.ts), not through
  // `virtual:learn-modules`, whose transform the test cache can keep after a module is added.
  it('finds the slug simulator in a module’s front matter, and only there', () => {
    expect(isSimulatorModule('---\nslug: simulator\ntitle: Simulator\n---\n\nBody.')).toBe(true);
    expect(isSimulatorModule('---\r\nslug:  simulator \r\n---\r\n')).toBe(true);
    expect(isSimulatorModule('---\nslug: noise\n---\n\nslug: simulator')).toBe(false);
    expect(isSimulatorModule('---\nslug: simulator-notes\n---\n')).toBe(false);
  });

  it('one Learn module has the slug simulator, so the index has its row', () => {
    const modules = learnModules().filter((file) => isSimulatorModule(readFileSync(join(LEARN, file), 'utf8')));
    expect(learnModules().length).toBeGreaterThan(0);
    expect(modules).toEqual(['simulator.mdx']);
  });
});

const LEARN = resolve(SOURCE, '../../content/learn');

const learnModules = () => readdirSync(LEARN).filter((name) => name.endsWith('.mdx'));

function isSimulatorModule(text: string): boolean {
  const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  return /^slug:\s*simulator\s*$/m.test(frontMatter);
}
