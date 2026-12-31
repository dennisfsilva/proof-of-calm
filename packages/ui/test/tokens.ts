// Reads the token stylesheets for the token tests: the colour values each theme of the planner's look ends
// up with (src/styles/planner.css), and what any token computes to on a page. The files' shape is fixed:
// hex blocks first, the same scopes again with OKLCH inside @supports, so the parser only needs nested
// blocks and declarations.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hexToLinear, oklchToLinear, type Rgb } from './colour';

const TOKENS_CSS = fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url));
const PLANNER_CSS = fileURLToPath(new URL('../src/styles/planner.css', import.meta.url));

type Block = { prelude: string; declarations: Map<string, string>; children: Block[] };

function parseBlocks(css: string): Block[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const root: Block = { prelude: '', declarations: new Map(), children: [] };
  const stack: Block[] = [root];
  let buffer = '';
  const flush = (block: Block) => {
    for (const statement of buffer.split(';')) {
      const colon = statement.indexOf(':');
      const name = statement.slice(0, colon).trim();
      if (colon > 0 && (name.startsWith('--') || name === 'color-scheme'))
        block.declarations.set(name, statement.slice(colon + 1).trim());
    }
    buffer = '';
  };
  for (const char of source) {
    const current = stack.at(-1) ?? root;
    if (char === '{') {
      const lastSemicolon = buffer.lastIndexOf(';');
      const prelude = buffer.slice(lastSemicolon + 1).trim();
      buffer = buffer.slice(0, lastSemicolon + 1);
      flush(current);
      const child: Block = { prelude: prelude.replace(/\s+/g, ' '), declarations: new Map(), children: [] };
      current.children.push(child);
      stack.push(child);
    } else if (char === '}') {
      flush(current);
      stack.pop();
    } else buffer += char;
  }
  return root.children;
}

/** The block reached by following preludes from the top level, or undefined. */
function findBlock(blocks: readonly Block[], path: readonly string[]): Block | undefined {
  const [head, ...rest] = path;
  const block = blocks.find((candidate) => candidate.prelude === head);
  return block === undefined || rest.length === 0 ? block : findBlock(block.children, rest);
}

const LIGHT = ':root[data-look="planner"]';
const DARK_MEDIA = ['@media (prefers-color-scheme: dark)', `${LIGHT}:not([data-theme="light"])`] as const;
const DARK_ATTRIBUTE = `${LIGHT}[data-theme="dark"]`;
const SUPPORTS = '@supports (color: oklch(0 0 0))';

export type Scopes = {
  lightHex: Map<string, string>;
  lightOklch: Map<string, string>;
  darkMediaHex: Map<string, string>;
  darkMediaOklch: Map<string, string>;
  darkAttributeHex: Map<string, string>;
  darkAttributeOklch: Map<string, string>;
};

/** The planner's scopes. Its focus ring is the one colour the block leaves to tokens.css, so it is read there. */
export function readScopes(): Scopes {
  const blocks = parseBlocks(readFileSync(PLANNER_CSS, 'utf8'));
  const focus = findBlock(parseBlocks(readFileSync(TOKENS_CSS, 'utf8')), [':root'])?.declarations.get('--focus');
  if (focus === undefined) throw new Error('tokens.css declares no --focus');
  const declarations = (path: readonly string[]) => {
    const block = findBlock(blocks, path);
    if (block === undefined) throw new Error(`planner.css has no block ${path.join(' > ')}`);
    return block.declarations;
  };
  return {
    lightHex: new Map([...declarations([LIGHT]), ['--focus', focus]]),
    lightOklch: declarations([SUPPORTS, LIGHT]),
    darkMediaHex: declarations(DARK_MEDIA),
    darkMediaOklch: declarations([SUPPORTS, ...DARK_MEDIA]),
    darkAttributeHex: declarations([DARK_ATTRIBUTE]),
    darkAttributeOklch: declarations([SUPPORTS, DARK_ATTRIBUTE]),
  };
}

/** What a page brings to the token stylesheets: the attributes of its `<html>`, the system's settings and its width. */
export type Context = {
  look?: 'planner';
  theme?: 'light' | 'dark';
  system: 'light' | 'dark';
  width: number;
  /** The in-app setting, `data-motion` on `<html>`. */
  motion?: 'reduce';
  /** The system's setting. */
  systemMotion?: 'reduce';
  oklch: boolean;
  tabBar?: boolean;
  /** The page is printed: what is for screens only does not count. */
  paper?: boolean;
};

const CONDITIONS = new Map<string, (context: Context) => boolean>([
  ['@media (prefers-color-scheme: dark)', ({ system }) => system === 'dark'],
  ['@media screen and (prefers-color-scheme: dark)', ({ system, paper }) => !paper && system === 'dark'],
  ['@media print and (prefers-color-scheme: dark)', ({ system, paper }) => paper === true && system === 'dark'],
  ['@media screen', ({ paper }) => !paper],
  ['@media print', ({ paper }) => paper === true],
  ['@media (prefers-reduced-motion: reduce)', ({ systemMotion }) => systemMotion === 'reduce'],
  ['@media (width >= 37.5rem)', ({ width }) => width >= 600],
  ['@media (width >= 56.25rem)', ({ width }) => width >= 900],
  ['@media (width < 48rem)', ({ width }) => width < 768],
  ['@supports (color: oklch(0 0 0))', ({ oklch }) => oklch],
]);

// What may follow `:root` in a selector. Each part weighs what one attribute weighs, `:not()` and `:has()`
// included, since they take the weight of what they hold.
const SELECTOR_PARTS = new Map<string, (context: Context) => boolean>([
  ['[data-look="planner"]', ({ look }) => look === 'planner'],
  ['[data-theme="dark"]', ({ theme }) => theme === 'dark'],
  [':not([data-theme="light"])', ({ theme }) => theme !== 'light'],
  ['[data-motion="reduce"]', ({ motion }) => motion === 'reduce'],
  [':has([data-slot="tab-bar"])', ({ tabBar }) => tabBar === true],
]);

function matchSelector(selector: string, context: Context): { matches: boolean; weight: number } {
  const compound = /^:root((?:\[[^\]]+\]|:(?:not|has)\(\[[^\]]+\]\))*)$/.exec(selector);
  const parts = compound?.[1]?.match(/\[[^\]]+\]|:(?:not|has)\(\[[^\]]+\]\)/g) ?? [];
  const tests = parts.map((part) => SELECTOR_PARTS.get(part));
  if (compound === null || tests.includes(undefined))
    throw new Error(`a selector the cascade does not know: ${selector}`);
  return { matches: tests.every((test) => test?.(context)), weight: 1 + parts.length };
}

/**
 * The value each custom property of `:root` and its `color-scheme` take in a context, `var()` left as it is
 * written. As in a browser, the heavier selector wins, and of two that weigh the same the later one.
 */
export function cascade(css: string, context: Context): Map<string, string> {
  const winners = new Map<string, { value: string; weight: number }>();
  const visit = (blocks: readonly Block[], applies: boolean) => {
    for (const { prelude, declarations, children } of blocks) {
      if (prelude.startsWith('@')) {
        const condition = CONDITIONS.get(prelude);
        if (condition === undefined || declarations.size > 0)
          throw new Error(`a rule the cascade does not know: ${prelude}`);
        visit(children, applies && condition(context));
        continue;
      }
      if (children.length > 0) throw new Error(`a nested rule in ${prelude}`);
      const { matches, weight } = matchSelector(prelude, context);
      if (!applies || !matches) continue;
      for (const [name, value] of declarations) {
        if (value.includes('!')) throw new Error(`${name} is important in ${prelude}`);
        if (weight >= (winners.get(name)?.weight ?? 0))
          winners.set(name, { value: value.replace(/\s+/g, ' '), weight });
      }
    }
  };
  visit(parseBlocks(css), true);
  return new Map([...winners].map(([name, { value }]) => [name, value]));
}

/** What a theme computes to: later maps win, as later rules do in the cascade. */
export const merge = (...maps: Map<string, string>[]) => new Map(maps.flatMap((map) => [...map]));

export type Parsed = { kind: 'hex'; hex: string } | { kind: 'oklch'; l: number; c: number; h: number };

export function parseColour(value: string): Parsed | null {
  if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)) return { kind: 'hex', hex: value };
  const match = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*[\d.]+\s*)?\)$/.exec(value);
  if (match === null) return null;
  return { kind: 'oklch', l: Number(match[1]), c: Number(match[2]), h: Number(match[3]) };
}

/** A token's colour in a theme, following var() references. */
export function resolve(theme: Map<string, string>, name: string, seen: readonly string[] = []): Rgb {
  const value = theme.get(name);
  if (value === undefined) throw new Error(`${name} is not declared`);
  const reference = /^var\((--[\w-]+)\)$/.exec(value);
  if (reference?.[1] !== undefined) {
    if (seen.includes(reference[1])) throw new Error(`${name} refers to itself`);
    return resolve(theme, reference[1], [...seen, name]);
  }
  const parsed = parseColour(value);
  if (parsed === null) throw new Error(`${name} is not a colour: ${value}`);
  return parsed.kind === 'hex' ? hexToLinear(parsed.hex) : oklchToLinear(parsed.l, parsed.c, parsed.h).rgb;
}
