import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { type Context, cascade } from './tokens';

// ADR-0071 item 3: the planner's look is frozen until the planner leaves. fixtures/planner-tokens.css.txt is
// packages/ui/src/styles/tokens.css as it stood on 29 December 2026 (commit 2f56bfeef), byte for byte, when
// the planner's look was the only one; it ends in .txt so that no formatter or lint reads it. Never edit it:
// these tests hold today's stylesheets against it.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

const frozen = read('./fixtures/planner-tokens.css.txt');
// The token stylesheets a page loads, in the order globals.css imports them; theme.css only names them for Tailwind.
const imported = [...read('../src/styles/globals.css').matchAll(/^@import "\.\/([\w-]+\.css)";$/gm)].map(
  (match) => match[1] ?? '',
);
const today = imported
  .filter((file) => file !== 'theme.css')
  .map((file) => read(`../src/styles/${file}`))
  .join('\n');

// What the block leaves to tokens.css, since both looks share it. A duration repeated in the block would switch
// reduced motion off, and --bottom-bar would beat the tab bar's rule.
const SHARED = /^--(duration-.+|bottom-bar|space-unit|stack-.+|target|target-gap|row|measure-.+|weight-.+|focus)$/;
const declared = (css: string) => new Set([...css.matchAll(/^\s*(--[\w-]+):/gm)].map((match) => match[1] ?? ''));
const planner = read('../src/styles/planner.css');
const held = [...declared(frozen)].filter((name) => !SHARED.test(name));

/** A default look that gives every token of the block another value, in every rule a default look has. */
function madeUpDefault(): string {
  const body = held.map((name) => `${name}: made-up;`).join(' ');
  const rules = `:root { ${body} }
    @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ${body} } }
    :root[data-theme="dark"] { ${body} }`;
  return `${rules} @supports (color: oklch(0 0 0)) { ${rules} } @media (width >= 37.5rem) { :root { ${body} } }`;
}

const THEMES = [{}, { theme: 'light' }, { theme: 'dark' }] as const;
const MOTIONS = [{}, { motion: 'reduce' }, { systemMotion: 'reduce' }] as const;
const contexts: Context[] = THEMES.flatMap((theme) =>
  (['light', 'dark'] as const).flatMap((system) =>
    [360, 1280].flatMap((width) =>
      MOTIONS.flatMap((motion) =>
        [true, false].flatMap((oklch) =>
          [true, false].flatMap((tabBar) =>
            [true, false].map((paper) => ({
              look: 'planner' as const,
              ...theme,
              system,
              width,
              ...motion,
              oklch,
              tabBar,
              paper,
            })),
          ),
        ),
      ),
    ),
  ),
);
const sorted = (tokens: Map<string, string>) => Object.fromEntries([...tokens].sort(([a], [b]) => a.localeCompare(b)));

describe('the planner’s look (ADR-0071 item 3)', () => {
  it('every token of the planner and its colour scheme are what they were on 29 December 2026, on paper too', () => {
    expect(contexts).toHaveLength(288);
    for (const context of contexts) {
      const before = cascade(frozen, context);
      const now = cascade(today, context);
      const kept = new Map([...now].filter(([name]) => before.has(name)));
      expect(sorted(kept), JSON.stringify(context)).toEqual(sorted(before));
    }
  });

  it('the planner’s block wins over the default look by day, by night and by choice', () => {
    const page = `${read('../src/styles/tokens.css')}\n${madeUpDefault()}\n${planner}`;
    for (const context of contexts) {
      const { look: _, ...unasked } = context;
      const byDefault = cascade(page, unasked);
      expect(held.filter((name) => byDefault.get(name) !== 'made-up')).toEqual([]);
      const before = cascade(frozen, context);
      const now = cascade(page, context);
      const wrong = held.filter((name) => now.get(name) !== before.get(name));
      expect(wrong, JSON.stringify(context)).toEqual([]);
    }
  });

  it('holds what the approved look changes or lacks, and leaves to tokens.css what both looks share', () => {
    const names = declared(planner);
    expect(held.filter((name) => !names.has(name))).toEqual([]);
    expect([...names].filter((name) => SHARED.test(name))).toEqual([]);
    // The colour scheme follows the theme, not the look.
    expect(planner).not.toMatch(/^\s*color-scheme:/m);
  });

  it('stands after the default look and before Tailwind’s theme', () => {
    expect(imported).toEqual(['tokens.css', 'planner.css', 'theme.css']);
  });
});

describe('the cascade the comparison rests on', () => {
  const page: Context = { look: 'planner', theme: 'dark', system: 'light', width: 1280, oklch: true };

  it('lets the heavier selector win, and of two that weigh the same the later one', () => {
    const heavier = ':root[data-theme="dark"] { --a: 1; } :root { --a: 2; }';
    expect(cascade(heavier, page).get('--a')).toBe('1');
    const equal = ':root[data-theme="dark"] { --a: 1; } :root[data-look="planner"] { --a: 2; }';
    expect(cascade(equal, page).get('--a')).toBe('2');
  });

  it('refuses what it does not know', () => {
    for (const css of [
      'html { --a: 1; }',
      ':root[data-look="other"] { --a: 1; }',
      ':root, body { --a: 1; }',
      ':root { &[data-theme="dark"] { --a: 1; } }',
      '@media speech { :root { --a: 1; } }',
      ':root { --a: 1 !important; }',
    ]) {
      expect(() => cascade(css, page), css).toThrow();
    }
  });
});
