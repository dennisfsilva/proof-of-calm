import type { CalendarDate, Price, PriceSnapshot } from '@proofofcalm/core';
import { aPlan, date, instant } from '@proofofcalm/core/testing';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createNumberInput } from '../../../lib/format';
import { type CloseOn, editBesideClose, withDate } from './dated';
import { type FormState, initialState } from './form';

// A form Today's "Bought on <buy day>" opens dated the buy day (docs/DOMAIN.md §3.4, §6 Fill a form row), as
// EntryForm builds it: today's form moved to the buy day once, without closes, then the day's closes once read, with
// today kept as the opening day. Over any sequence of date changes, cleared and partly typed dates included, and
// edits, it is the form opened today with the buy day typed first, so every rule of dated.property.test.ts holds for
// it; and back on the opening day or later, with nothing typed, it is today's form again, the live price included.

const opening = '2026-10-20';
const buyDays = ['2026-10-05', '2026-10-01'] as const;
/** BTC and ETH close on the buy day 5 Oct, BTC alone on 12 Oct; nothing on 1 Oct. */
const closes: CloseOn = (coin, day) => {
  const table: Record<string, Record<string, string>> = {
    '2026-10-05': { BTC: '58000', ETH: '2400' },
    '2026-10-12': { BTC: '59000' },
  };
  const close = table[day]?.[coin];
  return close === undefined ? null : (close as Price);
};
const live: PriceSnapshot = {
  at: instant('2026-10-20T09:59:30.000Z'),
  prices: { BTC: { EUR: '60000.12' }, ETH: { EUR: '2500.5' } } as PriceSnapshot['prices'],
};
const locales = [
  { name: 'en-GB', input: createNumberInput('en-GB'), point: '.' },
  { name: 'pt-PT', input: createNumberInput('pt-PT'), point: ',' },
] as const;

type Kind = 'dca' | 'lump';
type Field = 'amount' | 'units' | 'price';
type Step = { readonly day: string } | { readonly row: number; readonly field: Field; readonly text: string };

describe.each(locales)('a form opened dated the buy day in $name (DOMAIN §3.4, §6)', ({ input, point }) => {
  const today = (kind: Kind) =>
    initialState(kind, [], undefined, {
      plan: aPlan(),
      entries: [],
      today: date(opening),
      prices: live,
      numberInput: input,
    });
  const typed = (text: string) => text.replace('.', point);
  const apply = (state: FormState, each: Step, initial: FormState) =>
    'day' in each
      ? withDate(state, each.day, initial, input, 'EUR', closes)
      : editBesideClose(state, each.row, each.field, each.text, initial, input, 'EUR', closes);

  /** EntryForm's dated opening: `moved` once, then the closes' arrival, the opening day still today's. */
  const opened = (initial: FormState, buyDay: CalendarDate) => {
    const moved = withDate(initial, buyDay, initial, input, 'EUR');
    return withDate(moved, moved.date, initial, input, 'EUR', closes);
  };

  /** Runs `steps` from the dated opening beside the form opened today with the buy day typed first. */
  const run = (kind: Kind, buyDay: CalendarDate, steps: readonly Step[]) => {
    const initial = today(kind);
    let dated = opened(initial, buyDay);
    let undated = apply(initial, { day: buyDay }, initial);
    expect(dated, 'the opened form').toEqual(undated);
    let touched = false;
    for (const each of steps) {
      dated = apply(dated, each, initial);
      undated = apply(undated, each, initial);
      touched ||= !('day' in each);
      expect(dated, `after ${JSON.stringify(each)}`).toEqual(undated);
      // Back on the opening day or later with nothing typed: today's rows, the live price and its units.
      if (!touched && 'day' in each && /^\d{4}-\d{2}-\d{2}$/u.test(each.day) && each.day >= opening)
        expect(dated.rows, `the rows on ${each.day}`).toEqual(initial.rows);
    }
  };

  const days = [...buyDays, '2026-10-12', opening, '2026-10-21', '', '2026-10-0', '2026-1'];
  const texts: Record<Field, readonly string[]> = {
    amount: ['', '120.00', '0'],
    units: ['', '0.003', '0'],
    price: ['', '58500', '0'],
  };
  const step: fc.Arbitrary<Step> = fc.oneof(
    fc.record({ day: fc.constantFrom(...days) }),
    fc
      .record({ row: fc.integer({ min: 0, max: 1 }), field: fc.constantFrom<Field>('amount', 'units', 'price') })
      .chain(({ row, field }) => fc.constantFrom(...texts[field]).map((text) => ({ row, field, text: typed(text) }))),
  );
  const units = (row: number, text: string): Step => ({ row, field: 'units', text: typed(text) });
  // The mutants each example kills: the opening not moved to the buy day (the first), the buy day applied again after
  // each change (the returns to today), and the buy day taken as the opening day (the buy day typed again, which
  // would read as the opening day and keep today's price instead of the day's close).
  const examples: [Kind, CalendarDate, Step[]][] = [
    ['dca', date('2026-10-05'), []],
    ['dca', date('2026-10-05'), [{ day: '2026-10-05' }]],
    ['lump', date('2026-10-05'), [{ day: '2026-10-12' }, { day: '2026-10-05' }]],
    ['dca', date('2026-10-05'), [{ day: opening }]],
    ['lump', date('2026-10-01'), [{ day: opening }]],
    ['dca', date('2026-10-05'), [{ day: '' }, { day: '2026-10-12' }, { day: '2026-10-0' }, { day: opening }]],
    ['dca', date('2026-10-05'), [units(0, '0.003'), { day: '2026-10-21' }]],
  ];

  it('is the form opened today with the buy day typed, after each step', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<Kind>('dca', 'lump'),
        fc.constantFrom(...buyDays).map(date),
        fc.array(step, { maxLength: 12 }),
        run,
      ),
      { numRuns: 100, examples },
    );
  });
});
