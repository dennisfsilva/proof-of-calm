import type { Price } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { createFormatters } from '.';
import { shownPrice } from './price';

const p = (value: string) => value as Price;
const NBSP = ' ';
const pt = createFormatters('pt-PT', 'pt-PT');
const en = createFormatters('en-IE', 'en-GB');

describe('shownPrice (docs/DOMAIN.md §9 PRICE_FIGURES)', () => {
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

  it('keeps the minor unit for a price of 10 or more and for whole or short prices', () => {
    expect(shownPrice(en, p('12.3456'), 'USD')).toBe('US$12.35');
    expect(shownPrice(en, p('3'), 'GBP')).toBe('£3.00');
    expect(shownPrice(en, p('0.5'), 'EUR')).toBe('€0.50');
  });
});
