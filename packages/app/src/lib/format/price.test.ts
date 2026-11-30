import type { Price } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { createFormatters } from '.';
import { shownPrice } from './price';

const p = (value: string) => value as Price;
const NBSP = ' ';
const pt = createFormatters('pt-PT', 'pt-PT');
const en = createFormatters('en-IE', 'en-GB');

describe('shownPrice (docs/DESIGN.md §5, Number typography, rule 11)', () => {
  it('shows 0,0000003123 € for 0.000000312345679, never 0,00 €', () => {
    expect(shownPrice(pt, p('0.000000312345679'), 'EUR')).toBe(`0,0000003123${NBSP}€`);
  });

  it('80 123,46 € for 80123.4567, as before', () => {
    expect(shownPrice(pt, p('80123.4567'), 'EUR')).toBe(`80${NBSP}123,46${NBSP}€`);
    expect(shownPrice(pt, p('80123.4567'), 'EUR')).toBe(pt.money(p('80123.4567'), 'EUR'));
  });

  it('3,457 € for 3.4567', () => {
    expect(shownPrice(pt, p('3.4567'), 'EUR')).toBe(`3,457${NBSP}€`);
  });

  it('keeps the minor unit for a price of 10 or more, and four figures for a whole or short one under 10', () => {
    expect(shownPrice(en, p('12.3456'), 'USD')).toBe('US$12.35');
    expect(shownPrice(en, p('3'), 'GBP')).toBe('£3.000');
    expect(shownPrice(en, p('0.5'), 'EUR')).toBe('€0.5000');
  });

  it('keeps four figures when the fourth is 0, so a column reads at one precision', () => {
    expect(shownPrice(en, p('0.000000319996'), 'EUR')).toBe('€0.0000003200');
    expect(shownPrice(en, p('0.0000003212'), 'EUR')).toBe('€0.0000003212');
    expect(shownPrice(en, p('1.2003'), 'EUR')).toBe('€1.200');
    expect(shownPrice(en, p('1.2345'), 'EUR')).toBe('€1.234');
  });

  it('counts the figures from the rounded value, so 0.0099999 shows €0.01000', () => {
    expect(shownPrice(en, p('0.0099999'), 'EUR')).toBe('€0.01000');
    expect(shownPrice(en, p('9.9996'), 'EUR')).toBe('€10.00');
  });

  it('shows a price of 10 € or more as before, and a zero price at the minor unit', () => {
    expect(shownPrice(en, p('80123.4567'), 'EUR')).toBe('€80,123.46');
    expect(shownPrice(en, p('12.3456'), 'EUR')).toBe('€12.35');
    expect(shownPrice(en, p('0'), 'EUR')).toBe('€0.00');
  });
});
