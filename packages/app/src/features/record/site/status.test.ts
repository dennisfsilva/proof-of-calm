import type { CalendarDate, CoinId, Money } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import type { Purchase } from './record.ts';
import { statusFill } from './status.ts';

// The status line above the record ("Written down: …"): its plural templates live in the markup, and this fills them,
// the total put in as an exact decimal from the core's `plus` and the dates from `compareDates`.

const purchase = (paid: string, date: string, id = date): Purchase => ({
  id,
  coin: 'BTC' as CoinId,
  paid: paid as Money,
  date: date as CalendarDate,
  units: null,
  estimated: true,
  krakenOnly: false,
  fromUsd: false,
});

describe('statusFill', () => {
  it('gives nothing while no purchase is written down', () => {
    expect(statusFill([])).toBeNull();
  });

  it('fills the one-purchase form with what was paid and its date', () => {
    expect(statusFill([purchase('100', '2025-03-01')])).toEqual({
      form: 'one',
      count: 1,
      paid: '100',
      date: '2025-03-01',
    });
  });

  it('fills the one-day form when every purchase is on one date, so the status names the date once', () => {
    expect(statusFill([purchase('100', '2025-03-01', 'a'), purchase('50.5', '2025-03-01', 'b')])).toEqual({
      form: 'day',
      count: 2,
      paid: '150.5',
      date: '2025-03-01',
    });
  });

  it('fills the plural form with the exact total and the first and last dates, in any order typed', () => {
    const purchases = [
      purchase('0.10', '2026-02-01', 'a'),
      purchase('0.20', '2025-03-01', 'b'),
      purchase('0', '2026-02-01', 'c'),
    ];
    expect(statusFill(purchases)).toEqual({
      form: 'other',
      count: 3,
      paid: '0.3',
      first: '2025-03-01',
      last: '2026-02-01',
    });
  });
});
