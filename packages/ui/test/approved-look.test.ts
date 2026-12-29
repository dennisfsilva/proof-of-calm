import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { type Context, cascade } from './tokens';

// The approved look (docs/BRAND.md §4) as src/styles/tokens.css holds it, and the base layer both looks share.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const bare = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const sheets = `${read('../src/styles/tokens.css')}\n${read('../src/styles/planner.css')}`;
const theme = bare(read('../src/styles/theme.css'));
const globals = bare(read('../src/styles/globals.css'));

/** A value with every token it names put in, and theirs; a name nothing declares stays as it is written. */
const settle = (value: string, tokens: Map<string, string>): string =>
  value.replace(/var\((--[\w-]+)(?:, [^()]+)?\)/g, (written: string, name: string) => {
    const held = tokens.get(name);
    return held === undefined ? written : settle(held, tokens);
  });

describe('a planner page’s base layer resolves to what it did (ADR-0071 item 3)', () => {
  // What globals.css set from a token on 29 December 2026, read with the tokens of that day.
  const WAS: Record<string, Record<string, string>> = {
    html: {
      'scroll-padding-top': 'calc(var(--focus-offset) + var(--focus-width) + 1px)',
      'scroll-padding-bottom':
        'calc( max(var(--bottom-bar), var(--toast-inset, 0px)) + var(--focus-offset) + var(--focus-width) )',
    },
    body: {
      'background-color': 'var(--background)',
      color: 'var(--ink)',
      'font-family': 'var(--typeface-text)',
      'font-size': 'var(--type-16)',
      'line-height': 'var(--type-16-leading)',
    },
    // The rule named no family: a heading took the one of the body.
    'h1, h2, h3, h4': {
      'font-family': 'var(--typeface-text)',
      'font-weight': 'var(--weight-semibold)',
      'letter-spacing': 'var(--heading-tracking)',
    },
    a: { color: 'var(--ink)', 'text-decoration-line': 'underline', 'text-underline-offset': '0.2em' },
    '[data-stacked] td:last-child::before': {
      content: 'var(--source-label) / ""',
      display: 'block',
      color: 'var(--ink-2)',
      'font-size': 'var(--type-13)',
      'line-height': 'var(--type-13-leading)',
    },
    ':focus-visible': {
      outline: 'var(--focus-width) solid var(--focus)',
      'outline-offset': 'var(--focus-offset)',
    },
    '::selection': { 'background-color': 'var(--surface-3)', color: 'var(--ink)' },
  };

  const flat = (text: string) => text.trim().replace(/\s+/g, ' ');
  const layer = globals.slice(globals.indexOf('@layer base'));
  const rules = new Map(
    [...layer.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector = '', body = '']) => [
      flat(selector),
      Object.fromEntries(
        body
          .split(';')
          .map(flat)
          .filter(Boolean)
          .map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]),
      ) as Record<string, string>,
    ]),
  );

  it('knows every rule of the layer that reads a token', () => {
    const reading = [...rules].filter(([, body]) => Object.values(body).some((value) => value.includes('var(')));
    expect(reading.map(([selector]) => selector)).toEqual(Object.keys(WAS));
  });

  it.each(Object.keys(WAS))('%s', (selector) => {
    const sans = /--font-sans:\s*([^;]+);/.exec(theme)?.[1] ?? '';
    const family = selector.startsWith('h1') ? { 'font-family': rules.get('body')?.['font-family'] ?? '' } : {};
    const now = { ...family, ...rules.get(selector) };
    for (const system of ['light', 'dark'] as const)
      for (const chosen of [{}, { theme: 'light' }, { theme: 'dark' }] as const)
        for (const oklch of [true, false]) {
          const page: Context = { look: 'planner', system, ...chosen, width: 360, oklch, tabBar: true };
          const before = cascade(read('./fixtures/planner-tokens.css.txt'), page);
          const after = cascade(sheets, page).set('--font-sans', sans);
          const each = (body: Record<string, string>, tokens: Map<string, string>) =>
            Object.fromEntries(Object.entries(body).map(([name, value]) => [name, settle(value, tokens)]));
          expect(each(now, after), JSON.stringify(page)).toEqual(each(WAS[selector] ?? {}, before));
        }
  });
});
