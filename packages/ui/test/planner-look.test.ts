import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { type Context, cascade } from './tokens';

// ADR-0071 item 3: the planner's look is frozen until the planner leaves. fixtures/planner-tokens.css is
// packages/ui/src/styles/tokens.css as it stood on 29 December 2026 (commit 2f56bfeef), byte for byte, when
// the planner's look was the only one. Never edit it: these tests hold today's stylesheets against it.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

const frozen = read('./fixtures/planner-tokens.css');
// The token stylesheets a page loads, in the order globals.css imports them; theme.css only names them for Tailwind.
const imported = [...read('../src/styles/globals.css').matchAll(/^@import "\.\/([\w-]+\.css)";$/gm)].map(
  (match) => match[1] ?? '',
);
const today = imported
  .filter((file) => file !== 'theme.css')
  .map((file) => read(`../src/styles/${file}`))
  .join('\n');

const THEMES = [{}, { theme: 'light' }, { theme: 'dark' }] as const;
const MOTIONS = [{}, { motion: 'reduce' }, { systemMotion: 'reduce' }] as const;
const contexts: Context[] = THEMES.flatMap((theme) =>
  (['light', 'dark'] as const).flatMap((system) =>
    [360, 1280].flatMap((width) =>
      MOTIONS.flatMap((motion) =>
        [true, false].flatMap((oklch) =>
          [true, false].map((tabBar) => ({
            look: 'planner' as const,
            ...theme,
            system,
            width,
            ...motion,
            oklch,
            tabBar,
          })),
        ),
      ),
    ),
  ),
);
const sorted = (tokens: Map<string, string>) => Object.fromEntries([...tokens].sort(([a], [b]) => a.localeCompare(b)));

describe('the planner’s look (ADR-0071 item 3)', () => {
  it('every token of the planner computes to what it was on 29 December 2026', () => {
    expect(contexts).toHaveLength(144);
    for (const context of contexts) {
      const before = cascade(frozen, context);
      const now = cascade(today, context);
      const kept = new Map([...now].filter(([name]) => before.has(name)));
      expect(sorted(kept), JSON.stringify(context)).toEqual(sorted(before));
    }
  });
});
