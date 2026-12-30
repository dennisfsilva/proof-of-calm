import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import colours from './colours.json';

// What stands outside the stylesheet, the page for the United Kingdom first, needs plain colours, so it reads these:
// the approved look's tokens (packages/ui/src/styles/tokens.css, docs/DESIGN.md §3), by day and by night.
const tokens = readFileSync(new URL('../../../../packages/ui/src/styles/tokens.css', import.meta.url), 'utf8');
const TOKENS = { ground: 'background', ink: 'ink', ink2: 'ink-2', rule: 'line' } as const;

function token(scope: string, name: string): string | undefined {
  const block = tokens.split(`${scope} {`)[1]?.split('}')[0] ?? '';
  return new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`).exec(block)?.[1];
}

describe('the approved colours used outside the stylesheet', () => {
  it.each([
    ['light', ':root'],
    ['dark', ':root:not([data-theme="light"])'],
    ['dark', ':root[data-theme="dark"]'],
  ] as const)('are the %s tokens of %s', (theme, scope) => {
    const expected = Object.fromEntries(Object.entries(TOKENS).map(([key, name]) => [key, token(scope, name)]));
    expect(Object.values(expected)).not.toContain(undefined);
    expect(colours[theme]).toEqual(expected);
  });
});
