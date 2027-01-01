import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ageShade } from '#lib/age-shade';
import { contrast } from './colour';
import { cascade, resolve } from './tokens';

// The classes of a purchase's shade (docs/DESIGN.md §8): a picture's two and, for a field with words on it, the ground
// and the ink together. What the names resolve to on a screen: src/foundations/shades.stories.tsx.

const sheet = readFileSync(fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url)), 'utf8');
const YEARS = Array.from({ length: 14 }, (_, years) => years);

describe('the shade of an age', () => {
  it.each(YEARS)(
    'of %i full years is one and the same for a picture and for a field, and the last from eleven on',
    (years) => {
      const shade = `age-${Math.min(years, 11)}`;
      expect(ageShade(years)).toEqual({
        fill: `fill-${shade}`,
        ink: `fill-on-${shade}`,
        field: `bg-${shade} text-on-${shade}`,
      });
    },
  );

  it.each(['light', 'dark'] as const)('carries the words of its field at 4.5:1, in a %s look', (system) => {
    const tokens = cascade(sheet, { system, width: 360, oklch: true });
    const unread = YEARS.filter((years) => {
      const [ground = '', ink = ''] = ageShade(years).field.split(' ');
      const colour = (name: string, prefix: string) => resolve(tokens, name.replace(prefix, '--'));
      return contrast(colour(ink, 'text-'), colour(ground, 'bg-')) < 4.5;
    });
    expect(unread).toEqual([]);
  });
});
