import Big from 'big.js';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { abs, compare, decimal, decimalPlaces, minus, type Price, product } from './decimal';
import { fromFloatSignificant, roundSignificant } from './significant';

// Decimal strings from an integer and a scale: (12345, 3) → "12.345".
function fromScaled(value: bigint, scale: number): string {
  const digits = value.toString().padStart(scale + 1, '0');
  return scale === 0 ? digits : `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

describe('roundSignificant', () => {
  it('never returns 0 for a positive value and keeps at least the significant figures it is given', () => {
    const positive = fc
      .tuple(fc.bigInt({ min: 1n, max: 10n ** 15n }), fc.integer({ min: 0, max: 20 }))
      .map(([value, scale]) => decimal<Price>(fromScaled(value, scale)));
    fc.assert(
      fc.property(positive, fc.integer({ min: 1, max: 6 }), fc.integer({ min: 0, max: 4 }), (value, figures, dp) => {
        const rounded = roundSignificant(value, figures, dp, 'half-even');
        expect(compare(rounded, decimal<Price>('0'))).toBe(1);
        // Within half a unit of the last kept figure: |rounded - value| <= value / (2 * 10^(figures - 1)).
        const error = product<Price>(abs(minus(rounded, value)), decimal<Price>(`${2 * 10 ** (figures - 1)}`));
        expect(compare(error, value)).toBeLessThanOrEqual(0);
        expect(decimalPlaces(rounded)).toBeLessThanOrEqual(Math.max(dp, decimalPlaces(value)));
      }),
    );
  });
});

describe('fromFloatSignificant', () => {
  it("equals roundSignificant of the double's shortest spelling for any finite positive double", () => {
    const Reference = Big();
    Reference.NE = -1e6;
    Reference.PE = 1e6;
    const positive = fc.double({ min: Number.MIN_VALUE, noNaN: true, noDefaultInfinity: true });
    fc.assert(
      fc.property(positive, fc.integer({ min: 1, max: 17 }), fc.integer({ min: 0, max: 12 }), (value, figures, dp) => {
        const spelled = decimal<Price>(new Reference(String(value)).toFixed());
        expect(fromFloatSignificant(value, figures, dp)).toBe(roundSignificant(spelled, figures, dp, 'half-even'));
      }),
      { numRuns: 500 },
    );
  });
});
