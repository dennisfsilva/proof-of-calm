import type { Plugin, Rolldown } from 'vite';

/** A document's entry chunk: its group's name, and the features whose modules it holds. */
export type EntryChunk = { name: string; features: readonly string[] };

/**
 * The planner's: the shell and Today, the one screen imported statically; every other screen is a
 * lazy chunk (ADR-0045 §9). The group's name makes the chunk Today's entry chunk.
 */
export const TODAY_ENTRY: EntryChunk = { name: 'today', features: ['shell', 'today'] };
const FEATURE = /[\\/]packages[\\/]app[\\/]src[\\/]features[\\/]([^\\/]+)[\\/]/;

/**
 * Whether the walk from the entry passes through a module: everything but another feature's
 * modules. Another feature's barrel re-exports components Today never renders, and Rolldown's
 * `$initial` tag follows every static import, so the tag alone pulled 36 lazy-only modules (42 kB
 * rendered, through `features/learn/index.ts`) into the entry on 2026-11-09.
 */
export function walksInto(id: string, features: readonly string[] = TODAY_ENTRY.features): boolean {
  const feature = FEATURE.exec(id)?.[1];
  return feature === undefined || features.includes(feature);
}

/** The features walked into, the entries walked, the modules they reach, and the names the walk asked of each module. */
type Reach = {
  features: readonly string[];
  entries: Set<string>;
  modules: Set<string>;
  asked: Map<string, Set<string>>;
};

/** The user entries above a module, through its static importers. */
function entriesAbove(ctx: Rolldown.ChunkingContext, id: string): string[] {
  const found: string[] = [];
  const seen = new Set([id]);
  const queue = [id];
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    const info = ctx.getModuleInfo(next);
    if (info?.isEntry) found.push(next);
    for (const importer of info?.importers ?? []) {
      if (seen.has(importer)) continue;
      seen.add(importer);
      queue.push(importer);
    }
  }
  return found;
}

/** A static `import … from` or `export { … } from` with its clause, and every `from '…'` of a module. */
const STATEMENT = /\b(import|export)\s+((?:(?!\b(?:import|export)\b)[\w$\s,{}])*?)\s*\bfrom\s*['"]/g;
const FROM = /\bfrom\s*['"]/g;

/**
 * The names a module's static imports ask of the modules they import: `imported`, which its code
 * runs on, and per name it re-exports the name its target exports (`passed`). `null` for the forms
 * it does not resolve: a namespace import or re-export, an `export *`, an import read for its
 * effects, and a `from '…'` outside a statement it reads (a comment in a clause, say).
 */
function statementsOf(code: string): { imported: Set<string>; passed: [string, string][] } | null {
  if (/\b(import|export)\s*(['"]|\*)|\bimport\s[^;'"]*\*\s*as\b/.test(code)) return null;
  const imported = new Set<string>();
  const passed: [string, string][] = [];
  const statements = [...code.matchAll(STATEMENT)];
  if (statements.length !== [...code.matchAll(FROM)].length) return null;
  for (const [, kind, clause = ''] of statements) {
    const braces = /\{([^}]*)\}/.exec(clause);
    if (kind === 'import' && /^\s*(type\s+)?[\w$]+\s*(,|$)/.test(clause.replace(/\{[^}]*\}/, ''))) {
      imported.add('default');
    }
    for (const item of braces?.[1]?.split(',') ?? []) {
      const [source, as = source] = item
        .replace(/^\s*type\s+/, '')
        .trim()
        .split(/\s+as\s+/);
      if (!source) continue;
      if (kind === 'import') imported.add(source);
      else passed.push([source, as ?? source]);
    }
  }
  return { imported, passed };
}

/**
 * The names an import from `from` asks of another feature's module `to`, or `null` when the walk
 * leaves `to` out. Resolved by name, from `from`'s code: `import X from` (asks `default`),
 * `import { X } from` and `import { X as Y } from` (ask `X`), and `export { X } from`,
 * `export { X as Y } from`, `export { default } from` and `export { default as Y } from` (ask `X` or
 * `default` when the walk asked `Y` of `from`, or always when `from` is walked into). It cannot tell
 * which statement imports `to`, so it asks every statement's names of each module `from` imports:
 * an over-count, as is a name imported for its type only. Walked whole (every export of `to`
 * asked), since an under-count would leave a module Today runs outside its chunk: `to` without
 * exports, `from` without its code, and `from` with any form `statementsOf` does not resolve.
 */
function asks(ctx: Rolldown.ChunkingContext, reach: Reach, from: string, to: string): string[] | null {
  if (walksInto(to, reach.features)) return [];
  const names = ctx.getModuleInfo(to)?.exports ?? [];
  const code = ctx.getModuleInfo(from)?.code;
  const statements = typeof code === 'string' ? statementsOf(code) : null;
  if (names.length === 0 || statements === null) return names;
  const asked = reach.asked.get(from);
  const wanted = new Set(statements.imported);
  const whole = walksInto(from, reach.features);
  for (const [source, as] of statements.passed) if (whole || asked?.has(as)) wanted.add(source);
  const found = names.filter((name) => wanted.has(name));
  return found.length > 0 ? found : null;
}

/**
 * Adds what an entry reaches through static imports: every module outside another feature, and of
 * another feature's modules the ones whose names the walk asks for. A module asked for new names is
 * walked again, since its barrel may now pass them on.
 */
function walkFrom(ctx: Rolldown.ChunkingContext, entry: string, reach: Reach): void {
  reach.entries.add(entry);
  reach.modules.add(entry);
  const queue = [entry];
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    for (const imported of ctx.getModuleInfo(next)?.importedIds ?? []) {
      const names = asks(ctx, reach, next, imported);
      if (names === null) continue;
      const asked = reach.asked.get(imported) ?? new Set<string>();
      const more = names.filter((name) => !asked.has(name));
      for (const name of more) asked.add(name);
      reach.asked.set(imported, asked);
      if (reach.modules.has(imported) && more.length === 0) continue;
      reach.modules.add(imported);
      queue.push(imported);
    }
  }
}

/**
 * Whether the walk from a module's entries reaches it, kept per chunking pass: a module whose
 * entries are walked already and that the walk missed came only through another feature.
 */
function reaches(
  cache: WeakMap<Rolldown.ChunkingContext, Reach>,
  ctx: Rolldown.ChunkingContext,
  id: string,
  features: readonly string[],
) {
  let reach = cache.get(ctx);
  if (!reach) {
    reach = { features, entries: new Set(), modules: new Set(), asked: new Map() };
    cache.set(ctx, reach);
  }
  if (reach.modules.has(id)) return true;
  for (const entry of entriesAbove(ctx, id)) if (!reach.entries.has(entry)) walkFrom(ctx, entry, reach);
  return reach.modules.has(id);
}

/**
 * Rolldown's code-splitting options for both hosts (`output.codeSplitting`, rolldown 1.2.13's
 * types): one group that keeps the modules a user entry imports statically in the entry's chunk,
 * packages and own code together, so a lazy chunk that imports some of them reads them from there
 * instead of splitting them into new shared chunks (Rolldown groups modules by the entries that
 * reach them). It takes only modules tagged `$initial` (statically imported by a user entry), and
 * its name function drops the ones the walk reaches only through another feature's names Today does
 * not import, which fall back to automatic splitting. It captures no dependencies on its own
 * (`includeDependenciesRecursively`), since the dependencies of a captured barrel are the lazy-only
 * modules it drops. Rolldown's types ask for `strictExecutionOrder: true` with that; it is off,
 * because it keeps every re-export of a barrel in the static graph (75 lazy-only modules moved into
 * Today's load on 2026-11-09). The output is valid instead because a module Today runs never sits in a
 * chunk outside the group that imports the group back: on 2026-11-09 the walk left `why-link.tsx` out,
 * its chunk and the group's imported each other, and the app stopped at boot with `TypeError: c is not
 * a function` (the chunk ran before the React it reads); `noChunkCycles` fails such a build. Each
 * document names its own chunk and features (`host-config.ts`); the planner's are the default.
 */
export function chunkGroups({ name, features }: EntryChunk = TODAY_ENTRY): Rolldown.CodeSplittingOptions {
  const cache = new WeakMap<Rolldown.ChunkingContext, Reach>();
  return {
    groups: [
      {
        debugName: name,
        name: (id, ctx) => (reaches(cache, ctx, id, features) ? name : null),
        tags: ['$initial'],
        includeDependenciesRecursively: false,
      },
    ],
  };
}

/** The first cycle of static imports between chunks, as file names from its first chunk back to it. */
function firstCycle(imports: Map<string, string[]>): string[] | null {
  const done = new Set<string>();
  const path: string[] = [];
  const visit = (file: string): string[] | null => {
    const open = path.indexOf(file);
    if (open >= 0) return [...path.slice(open), file];
    if (done.has(file)) return null;
    path.push(file);
    for (const next of imports.get(file) ?? []) {
      const cycle = visit(next);
      if (cycle) return cycle;
    }
    path.pop();
    done.add(file);
    return null;
  };
  for (const file of imports.keys()) {
    const cycle = visit(file);
    if (cycle) return cycle;
  }
  return null;
}

/**
 * Fails a build whose chunks import each other statically. Without `strictExecutionOrder`, a chunk
 * in such a cycle can run before the chunk it reads, which stopped the app at boot on 2026-11-09.
 */
export function noChunkCycles(): Plugin {
  return {
    name: 'poc:no-chunk-cycles',
    apply: 'build',
    generateBundle(_options, bundle) {
      const imports = new Map<string, string[]>();
      for (const item of Object.values(bundle)) if (item.type === 'chunk') imports.set(item.fileName, item.imports);
      const cycle = firstCycle(imports);
      if (cycle) this.error(`static import cycle between chunks: ${cycle.join(' -> ')}`);
    },
  };
}
