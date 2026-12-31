import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

// The planner is frozen (ADR-0071), and its stylesheet holds the classes of the files that planner-sources.css
// names. Tailwind reports neither a file that is missing from the list nor a path that leads nowhere: the class
// is gone from the planner's screens without a word. The stories already say which parts are the planner's.
const src = join(import.meta.dirname, '..', 'src');
const styles = join(src, 'styles');
const apps = join(import.meta.dirname, '..', '..', '..', 'apps');

const withoutComments = (css: string) => css.replaceAll(/\/\*[\s\S]*?\*\//g, '');
const list = withoutComments(readFileSync(join(styles, 'planner-sources.css'), 'utf8'));
const name = (file: string) => relative(src, file).replaceAll('\\', '/');

/** The files that a sheet's rules name, `{a,b}` written out; without another word, those that the list lets in. */
function listed(css = list, rule = /@source "([^"]+)";/g): string[] {
  return [...css.matchAll(rule)].flatMap(([, path = '']) => {
    const [, before = '', names = '', after = ''] = /^([^{]*)\{([^}]*)\}(.*)$/.exec(path) ?? [];
    const paths = names ? names.split(',').map((one) => `${before}${one}${after}`) : [path];
    return paths.map((one) => join(styles, one));
  });
}

/** The file an import of this package's own code names; none for an installed package. */
function resolved(from: string, specifier: string): string | undefined {
  if (!/^(?:\.|#)/.test(specifier)) return undefined;
  const path = specifier.startsWith('#') ? join(src, specifier.slice(1)) : join(dirname(from), specifier);
  const file = [`${path}.ts`, `${path}.tsx`].find((one) => existsSync(one));
  if (!file) throw new Error(`${name(from)} imports ${specifier}, which this test cannot find`);
  return file;
}

/** What the stories of a look draw with: every file they import, and what those import. */
function reached(look: 'planner' | 'approved'): string[] {
  const queue = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.stories.tsx'))
    .map((file) => join(src, file))
    .filter((file) => readFileSync(file, 'utf8').includes("look: 'planner'") === (look === 'planner'));
  const seen = new Set(queue);
  for (const file of queue) {
    for (const [, specifier = ''] of readFileSync(file, 'utf8').matchAll(/(?:from |import |import\()'([^']+)'/g)) {
      const next = resolved(file, specifier);
      if (!next || seen.has(next) || name(next).startsWith('..') || /\.testing\.tsx?$/.test(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return [...seen].filter((file) => !file.endsWith('.stories.tsx'));
}

describe('the files the planner’s stylesheet reads', () => {
  it('are all that the planner’s stories draw with, and no part of the approved look', () => {
    const files = reached('planner').map(name).sort();
    expect(files).toContain('components/button.tsx');
    expect(listed().map(name).sort()).toEqual(files);
  });

  it('are all there', () => {
    expect(
      listed()
        .filter((file) => !existsSync(file))
        .map(name),
    ).toEqual([]);
  });

  it('are let back in after the folder is left out, since the other way round none is read', () => {
    const rules = [...list.matchAll(/@source [^;]+;/g)].map(([rule]) => rule);
    expect(rules[0]).toBe('@source not "../";');
    expect(rules.slice(1).filter((rule) => rule.includes(' not '))).toEqual([]);
  });

  it.each(['web', 'mobile'])('are the ones the planner in apps/%s is built with', (app) => {
    const sheet = withoutComments(readFileSync(join(apps, app, 'src', 'app.css'), 'utf8'));
    expect(sheet).toContain('@import "@proofofcalm/ui/styles/planner-sources.css";');
  });
});

// The other way round for the approved look: its stylesheet reads the folder, a new part included, and leaves out what
// the planner alone draws with. A part that the approved look takes over has to come off this list.
describe('the files the approved look’s stylesheet leaves out', () => {
  const left = withoutComments(readFileSync(join(styles, 'approved-sources.css'), 'utf8'));

  it('are the planner’s, those aside that a story of the approved look draws with', () => {
    const drawn = reached('approved');
    const files = listed().filter((file) => !drawn.includes(file));
    expect(files.map(name)).toContain('components/card.tsx');
    expect(files.map(name)).not.toContain('components/button.tsx');
    expect(
      listed(left, /@source not "([^"]+)";/g)
        .map(name)
        .sort(),
    ).toEqual(files.map(name).sort());
    expect(listed(left)).toEqual([]);
  });

  it('are left out of the new app’s stylesheet in apps/web', () => {
    const sheet = withoutComments(readFileSync(join(apps, 'web', 'src', 'next.css'), 'utf8'));
    expect(sheet).toContain('@import "@proofofcalm/ui/styles/approved-sources.css";');
  });
});
