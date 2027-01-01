import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, posix, relative } from 'node:path';
import type { CalendarDate } from '@proofofcalm/core';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { guideFiles } from '../scripts/guide-files';
import { sampleCloses } from '../scripts/sample-closes';
import { loadSiteData, renderSitePage, sitePages } from './site/render';

// The planner's stylesheet holds the classes of the files that app.css names, and a page of the approved look adds
// nothing to it; next.css, the approved look's, leaves out what the planner alone draws with (docs/DESIGN.md §3). Tailwind reports neither a file that is missing from the list nor a path that
// leads nowhere: the class is gone from the page without a word. Which page has which look is read from the code that
// renders it: a function whose every result says `look: 'site'` renders a page in the approved look.
const SRC = import.meta.dirname;
const WEB = join(SRC, '..');
const RENDER = join(SRC, 'site', 'render.tsx');
const STYLES = join(WEB, '../../packages/ui/src/styles');
const name = (file: string) => relative(WEB, file).replaceAll('\\', '/');

/** The `@source` rules of a sheet. They start a line, so a comment has none. */
const sources = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/^@source (not )?"([^"]+)";/gm)].map(([, not, path = '']) => ({
    not: !!not,
    path,
  }));
const rules = sources(join(SRC, 'app.css'));
/** `{a,b}` written out, as files of this package; the folders of other packages are left as they stand. */
const written = (path: string): string[] => {
  const [, before = '', names = '', after = ''] = /^([^{]*)\{([^}]*)\}(.*)$/.exec(path) ?? [];
  return (names ? names.split(',').map((one) => `${before}${one}${after}`) : [path]).map((one) => join(SRC, one));
};
const listed = rules
  .filter(({ not }) => !not)
  .flatMap(({ path }) => written(path))
  .filter((file) => !name(file).startsWith('..'));

type Import = { file: string | undefined; name: string };
type Module = { declared: Map<string, ts.Node>; imported: Map<string, Import> };
const modules = new Map<string, Module>();

/** The file of this package that an import names; none for a package's or a file of data. */
function resolved(from: string, specifier: string): string | undefined {
  if (!specifier.startsWith('.') || /\.(?:json|css)$/.test(specifier)) return undefined;
  const path = join(dirname(from), specifier);
  const paths = /\.tsx?$/.test(path) ? [path] : [`${path}.ts`, `${path}.tsx`, join(path, 'index.ts')];
  const file = paths.find((one) => existsSync(one));
  if (!file) throw new Error(`${name(from)} imports ${specifier}, which this test cannot find`);
  return file;
}

/** What a file declares at its top level, and what it imports or hands on from another file. */
function read(file: string): Module {
  const known = modules.get(file);
  if (known) return known;
  const module: Module = { declared: new Map(), imported: new Map() };
  modules.set(file, module);
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) {
      const from = statement.moduleSpecifier;
      if (!from || !ts.isStringLiteral(from)) continue;
      const target = resolved(file, from.text);
      const clause = ts.isImportDeclaration(statement) ? statement.importClause?.namedBindings : statement.exportClause;
      if (!clause || !(ts.isNamedImports(clause) || ts.isNamedExports(clause))) {
        if (target) throw new Error(`${name(file)}: this test follows imports by name alone, not ${from.text}`);
        continue;
      }
      for (const each of clause.elements)
        module.imported.set(each.name.text, { file: target, name: (each.propertyName ?? each.name).text });
    } else if (ts.isVariableStatement(statement)) {
      for (const one of statement.declarationList.declarations) {
        if (!ts.isIdentifier(one.name)) throw new Error(`${name(file)}: this test reads no pattern at the top level`);
        module.declared.set(one.name.text, one);
      }
    } else if (ts.isFunctionDeclaration(statement) && statement.name) {
      module.declared.set(statement.name.text, statement);
    }
  }
  return module;
}

/** The expressions a function gives back, its inner functions aside. */
function results(fn: ts.FunctionLikeDeclaration): ts.Expression[] {
  if (!fn.body) return [];
  if (!ts.isBlock(fn.body)) return [fn.body];
  const found: ts.Expression[] = [];
  ts.forEachChild(fn.body, function look(node) {
    if (ts.isReturnStatement(node) && node.expression) found.push(node.expression);
    else if (!ts.isFunctionLike(node)) ts.forEachChild(node, look);
  });
  return found;
}

const isFunction = (node: ts.Node): node is ts.FunctionLikeDeclaration =>
  ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node);

/** Whether every result of a function is a page in the approved look: it says so, or a function that does gives it. */
function rendersApproved(file: string, fn: ts.FunctionLikeDeclaration): boolean {
  const given = results(fn);
  return (
    given.length > 0 &&
    given.every((result) => {
      const value = ts.isParenthesizedExpression(result) ? result.expression : result;
      if (ts.isObjectLiteralExpression(value))
        return value.properties.some((each) => /^look: 'site'$/.test(each.getText()));
      if (!ts.isCallExpression(value) || !ts.isIdentifier(value.expression)) return false;
      const called = read(file).declared.get(value.expression.text);
      const inner = called && ts.isVariableDeclaration(called) ? called.initializer : called;
      return inner !== undefined && inner !== fn && isFunction(inner) && rendersApproved(file, inner);
    })
  );
}

/** The code of a folder, its stories and tests aside. */
const code = (folder: string) =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((file) => /(?<!\.(?:stories|test|testing))\.tsx?$/.test(file))
    .map((file) => join(folder, file));

/** The classes of those pages that stand as a word in none of the files. */
function missing(of: readonly string[], from: readonly string[]): string[] {
  const words = new Set(from.flatMap((file) => readFileSync(file, 'utf8').split(/[\s"'`]+/)));
  return [...new Set(values('class', of).flatMap((all) => all.split(' ')))].filter((one) => !words.has(one));
}

/** The files of this package whose code a page in the planner's look runs, from `renderSitePage` down. */
function reached(): string[] {
  const files = new Set<string>();
  const seen = new Set<string>();
  const visit = (file: string, wanted: string) => {
    if (seen.has(`${file} ${wanted}`)) return;
    seen.add(`${file} ${wanted}`);
    const { declared, imported } = read(file);
    const node = declared.get(wanted);
    const from = imported.get(wanted);
    if (from?.file) visit(from.file, from.name);
    if (node) walk(file, node);
  };
  const walk = (file: string, node: ts.Node) => {
    if (ts.isTypeNode(node) || (isFunction(node) && rendersApproved(file, node))) return;
    if (isFunction(node) || ts.isVariableDeclaration(node)) files.add(file);
    if (ts.isIdentifier(node)) visit(file, node.text);
    else if (ts.isPropertyAccessExpression(node)) walk(file, node.expression);
    else if (ts.isPropertyAssignment(node)) walk(file, node.initializer);
    else ts.forEachChild(node, (child) => walk(file, child));
  };
  visit(RENDER, 'renderSitePage');
  return [...files];
}

const files = reached();

const index: unknown = JSON.parse(readFileSync(join(WEB, '../../packages/data/prices/index.json'), 'utf8'));
// Each island by the name of its source, so that a page's boot script says which one it loads.
const entries = { 'holding-date': 'holding-date', record: 'record', keep: 'keep', print: 'print' };
const data = await loadSiteData(
  '2026-10-20' as CalendarDate,
  { boot: '', entries },
  index,
  guideFiles(),
  sampleCloses(),
);
/** The pages as the build writes them, those in the planner's look apart from the others. */
const rendered = sitePages(data).map((page) => renderSitePage(page, { planner: [], site: [] }, data));
const inPlannerLook = (html: string) => html.includes('data-look="planner"');
const pages = rendered.filter(inPlannerLook);
/** Every value that the pages give an attribute. */
const values = (attribute: string, of: readonly string[]) => [
  ...new Set(
    of.flatMap((html) =>
      [...html.matchAll(new RegExp(` ${attribute}="([^"]*)"`, 'g'))].map(([, value = '']) =>
        value.replaceAll('&gt;', '>').replaceAll('&amp;', '&'),
      ),
    ),
  ),
];

/** What a file imports, a lazy `import()` too; an import of types alone loads nothing. */
function imports(file: string): string[] {
  const found: string[] = [];
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  ts.forEachChild(source, function look(node) {
    let from: ts.Expression | undefined;
    if (ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly) from = node.moduleSpecifier;
    else if (ts.isExportDeclaration(node) && !node.isTypeOnly) from = node.moduleSpecifier;
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
      from = node.arguments[0];
    if (from && !ts.isStringLiteralLike(from))
      throw new Error(`${name(file)}: this test cannot follow import(${from.getText()})`);
    if (from) found.push(from.text);
    ts.forEachChild(node, look);
  });
  return found;
}

/** These files and every file they load, as far as `next` names the file of an import. */
function loaded(entries: readonly string[], next: (from: string, specifier: string) => string | undefined): string[] {
  const queue = new Set(entries);
  // A Set yields what is added while it is walked, so this reaches every file once.
  for (const file of queue)
    for (const specifier of imports(file)) {
      const found = next(file, specifier);
      if (found) queue.add(found);
    }
  return [...queue];
}

/** The planner's entry and the islands those pages load, with every file of this package they import. */
const scripts = () =>
  loaded(
    [join(SRC, 'main.tsx'), ...values('data-entry', pages).map((one) => join(SRC, 'site/islands', `${one}.ts`))],
    resolved,
  );

/** The file an import names, in packages/app and packages/ui too: no other package has a class. */
const resolvedInApp = (from: string, specifier: string) =>
  /^(?:#|@proofofcalm\/(?:app|ui)\/)/.test(specifier) && !/\.(?:json|css)$/.test(specifier)
    ? createRequire(from).resolve(specifier)
    : resolved(from, specifier);

describe('the files of this package that the planner’s stylesheet reads', () => {
  it('are the planner’s document and entry, and the files its pages are made of', () => {
    // Markup stands in .tsx files alone here, which the next case holds.
    const markup = files.filter((file) => file.endsWith('.tsx')).map(name);
    expect(markup).toContain('src/site/layout.tsx');
    expect(listed.map(name).sort()).toEqual(['planner.html', 'src/main.tsx', ...markup].sort());
  });

  it('leave out no file that writes a class: none of the others does', () => {
    expect(scripts().map(name)).toContain('src/site/islands/record-chart.ts');
    const others = [...files, ...scripts()].filter((file) => !listed.includes(file));
    expect(others.filter((file) => /className|classList|class=/.test(readFileSync(file, 'utf8'))).map(name)).toEqual(
      [],
    );
  });

  it('are all there', () => {
    expect(listed.filter((file) => !existsSync(file)).map(name)).toEqual([]);
  });

  it('are let in after the folder is left out, since the other way round none is read', () => {
    const own = rules.filter(({ path }) => !path.startsWith('../../../'));
    expect(own[0]).toEqual({ not: true, path: '../' });
    expect(own.slice(1).filter(({ not }) => not)).toEqual([]);
  });

  it('hold every class that a page in the planner’s look has from this package', () => {
    expect(pages.length).toBeGreaterThan(20);
    // The product's files, all of them, and those of packages/ui that planner-sources.css lets in.
    const inUi = readFileSync(join(STYLES, 'planner-sources.css'), 'utf8').split(/[^\w-]+/);
    const ui = code(join(STYLES, '..')).filter((file) => inUi.includes(basename(file).replace(/\.tsx?$/, '')));
    expect(missing(pages, [...listed, ...code(join(WEB, '../../packages/app/src')), ...ui])).toEqual([]);
  });
});

describe('what the approved look’s stylesheet leaves out', () => {
  // The sheets in the order next.css imports them, its own rules last. Tailwind reads Vite's root by itself, and of two
  // rules that name a file the later one holds.
  const named = [join(STYLES, 'globals.css'), join(STYLES, 'approved-sources.css'), join(SRC, 'next.css')]
    .flatMap((sheet) => sources(sheet).map(({ not, path }) => ({ not, path: join(dirname(sheet), path) })))
    .map(({ not, path }) => ({ not, path: path.replaceAll('\\', '/').replace(/\/$/, '') }));
  const isRead = (file: string) => {
    const path = file.replaceAll('\\', '/');
    const last = named.findLast((rule) => [rule.path, `${rule.path}/**`].some((one) => posix.matchesGlob(path, one)));
    return last ? !last.not : !name(file).startsWith('..');
  };
  /** The files with classes that an entry of this package loads: in markup, or as the start of a string for it. */
  const drawn = (entry: string) =>
    loaded([join(SRC, entry)], resolvedInApp).filter((file) =>
      /className|classList|class=|['"`](?:bg|fill|stroke|text|border)-[a-z]/.test(readFileSync(file, 'utf8')),
    );

  it('is written by no page of the site in that look', () => {
    const read = [...code(SRC), ...code(join(STYLES, '..'))].filter(isRead);
    expect(read.map(name)).not.toContain('../../packages/ui/src/components/card.tsx');
    const others = rendered.filter((html) => !inPlannerLook(html));
    expect(others.length).toBeGreaterThan(10);
    // The icon library's own names, which no rule is written for.
    expect(missing(others, read).filter((one) => !one.startsWith('lucide'))).toEqual([]);
  });

  it('is loaded by no screen of the new app, a lazy one included', () => {
    // The planner's entry shows that the walk finds them: a screen behind import(), a part of packages/ui that it draws
    // with, and a file with its classes in strings. next.css names none of the planner's folders.
    const planner = drawn('main.tsx');
    const screen = '../../packages/app/src/features/log/components/log-screen.tsx';
    const parts = ['../../packages/ui/src/components/dialog.tsx', '../../packages/ui/src/lib/series.ts'];
    expect(planner.map(name)).toEqual(expect.arrayContaining([screen, ...parts]));
    expect(planner.filter((file) => !isRead(file)).map(name)).toContain(screen);
    const unread = drawn('next.ts').filter((file) => !isRead(file));
    expect(
      unread.map(name),
      'The new app loads these files and next.css does not read them, so their classes are missing from its stylesheet. ' +
        'A file of packages/ui: take it off the list in packages/ui/src/styles/approved-sources.css and draw it in a story ' +
        'of the approved look. A file of packages/app: name its folder in an @source of apps/web/src/next.css.',
    ).toEqual([]);
  });

  it('holds every story and test, the end-to-end ones too', () => {
    const tests = ['src', 'lib', 'server', 'scripts', 'e2e', '../../packages/ui/src'].flatMap((folder) =>
      readdirSync(join(WEB, folder), { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.(?:stories|test|testing|spec)\.tsx?$/.test(file))
        .map((file) => join(WEB, folder, file)),
    );
    expect(tests.length).toBeGreaterThan(100);
    expect(tests.filter(isRead).map(name)).toEqual([]);
  });
});
