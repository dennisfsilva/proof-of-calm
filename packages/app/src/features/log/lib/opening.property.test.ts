import type { CalendarDate, Price, PriceSnapshot } from '@proofofcalm/core';
import { aPlan, date, instant } from '@proofofcalm/core/testing';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createNumberInput } from '../../../lib/format';
import { type CloseOn, editBesideClose, withDate } from './dated';
import { keptForm, restoredState, sameForm } from './draft';
import { type FormState, initialState } from './form';

// A form Today's "Bought on <buy day>" opens dated the buy day (docs/DOMAIN.md §3.4, §6 Fill a form row), as
// EntryForm builds it: today's form moved to the buy day once, without closes, then the day's closes once read, with
// today kept as the opening day. Over any sequence of date changes, cleared and partly typed dates included, and
// edits, it is the form opened today with the buy day typed first, so every rule of dated.property.test.ts holds for
// it; and back on the opening day or later, with nothing typed, it is today's form again, the live price included.
// Left and opened again from its draft after the live price may have moved, it still is, and shows no price the
// form filled before it was left.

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

/** The live price after the person leaves the form and comes back: unchanged, or moved. */
const moves: readonly PriceSnapshot[] = [
  live,
  { ...live, prices: { BTC: { EUR: '61000' }, ETH: { EUR: '2450' } } as PriceSnapshot['prices'] },
];

type Kind = 'dca' | 'lump';
type Field = 'amount' | 'units' | 'price';
type Step =
  | { readonly day: string }
  | { readonly row: number; readonly field: Field; readonly text: string }
  | { readonly leave: number };

describe.each(locales)('a form opened dated the buy day in $name (DOMAIN §3.4, §6)', ({ input, point }) => {
  const today = (kind: Kind, prices = live) =>
    initialState(kind, [], undefined, {
      plan: aPlan(),
      entries: [],
      today: date(opening),
      prices,
      numberInput: input,
    });
  const typed = (text: string) => text.replace('.', point);
  const apply = (state: FormState, each: Exclude<Step, { leave: number }>, initial: FormState) =>
    'day' in each
      ? withDate(state, each.day, initial, input, 'EUR', closes)
      : editBesideClose(state, each.row, each.field, each.text, initial, input, 'EUR', closes);

  /** EntryForm's dated opening: `moved` once, then the closes' arrival, the opening day still today's. */
  const opened = (initial: FormState, buyDay: CalendarDate) => {
    const moved = withDate(initial, buyDay, initial, input, 'EUR');
    return withDate(moved, moved.date, initial, input, 'EUR', closes);
  };

  /** A form as EntryForm holds it: what it shows, the form as it opened today, and the draft's baseline. */
  type Open = { readonly state: FormState; readonly initial: FormState; readonly moved: FormState };
  /**
   * EntryForm left and opened again over `fresh`: the draft it kept (`keptForm`, none while it reads as its baseline)
   * restored over the form as it opens then (moved to `buyDay` for the dated opening), then the closes' arrival.
   */
  const reopen = ({ state, initial, moved }: Open, fresh: FormState, buyDay: CalendarDate | null): Open => {
    const kept = keptForm(state, initial, moved, input, 'EUR', closes);
    const draft = sameForm(kept, moved) ? null : { numberLocale: 'n', base: '', opened: moved, state: kept };
    const now = buyDay === null ? fresh : withDate(fresh, buyDay, fresh, input, 'EUR');
    const fit = {
      numberLocale: 'n',
      base: '',
      initial: fresh,
      moved: now,
      numberInput: input,
      currency: 'EUR',
    } as const;
    const restored = restoredState(draft, fit) ?? now;
    return { state: withDate(restored, restored.date, fresh, input, 'EUR', closes), initial: fresh, moved: now };
  };

  /**
   * Runs `steps` from the dated opening beside the form opened today with the buy day typed first, each left and
   * opened again at a `leave` with the live price of then.
   */
  const run = (kind: Kind, buyDay: CalendarDate, steps: readonly Step[]) => {
    const initial = today(kind);
    let dated: Open = {
      state: opened(initial, buyDay),
      initial,
      moved: withDate(initial, buyDay, initial, input, 'EUR'),
    };
    let undated: Open = { state: apply(initial, { day: buyDay }, initial), initial, moved: initial };
    expect(dated.state, 'the opened form').toEqual(undated.state);
    let touched = false;
    for (const each of steps) {
      if ('leave' in each) {
        const fresh = today(kind, moves[each.leave]);
        const full = /^\d{4}-\d{2}-\d{2}$/u.test(dated.state.date);
        [dated, undated] = [reopen(dated, fresh, buyDay), reopen(undated, fresh, null)];
        // Both show the same text in every field. Left while the date is cleared or partly typed, the undated form
        // shows the live price of then as its own opening's, and the dated one, whose baseline shows none, no filled
        // price until a full date fills it, nor the amount or units derived from one; neither shows the price it was
        // left with. A field derived from nothing may carry its marker on one side only (the baselines differ since
        // #712), so from here the undated form goes on from the dated one's state.
        const texts = (state: FormState, filled: boolean) =>
          state.rows.map((row, at) =>
            filled && row.price === fresh.rows[at]?.price && row.derived !== 'price'
              ? [row.derived === 'amount' ? '' : row.amount, row.derived === 'units' ? '' : row.units, '']
              : [row.amount, row.units, row.price],
          );
        const left = `after ${JSON.stringify(each)}`;
        expect(texts(dated.state, false), left).toEqual(texts(undated.state, !full));
        expect({ ...dated.state, rows: [] }, left).toEqual({ ...undated.state, rows: [] });
        undated = { ...undated, state: dated.state };
      } else {
        dated = { ...dated, state: apply(dated.state, each, dated.initial) };
        undated = { ...undated, state: apply(undated.state, each, undated.initial) };
      }
      touched ||= 'row' in each;
      expect(dated.state, `after ${JSON.stringify(each)}`).toEqual(undated.state);
      // On the opening day or later with nothing typed: today's rows, the live price of then and its units.
      const { date: shown } = dated.state;
      if (!touched && /^\d{4}-\d{2}-\d{2}$/u.test(shown) && shown >= opening)
        expect(dated.state.rows, `the rows on ${shown}`).toEqual(dated.initial.rows);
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
    fc.record({ leave: fc.integer({ min: 0, max: moves.length - 1 }) }),
  );
  const units = (row: number, text: string): Step => ({ row, field: 'units', text: typed(text) });
  const price = (row: number, text: string): Step => ({ row, field: 'price', text: typed(text) });
  const cleared = (row: number): Step => ({ row, field: 'amount', text: '' });
  // The mutants each example kills. The first three: a draft that keeps the live price the date brought back as typed
  // (session 20u: reopened after the price moved, it shows the old one, then saves it for the buy day), one that drops
  // it only at a full date (the second), and one that drops every price its baseline does not show, typed ones too
  // (the third). Then: the opening not moved to the buy day (the empty one), the buy day applied again after each
  // change (the returns to today), and the buy day taken as the opening day (the buy day typed again, which would
  // read as the opening day and keep today's price instead of the day's close).
  const examples: [Kind, CalendarDate, Step[]][] = [
    ['dca', date('2026-10-05'), [{ day: opening }, { leave: 1 }, { day: '2026-10-05' }]],
    ['lump', date('2026-10-01'), [{ day: '2026-10-21' }, { day: '' }, { leave: 1 }]],
    ['dca', date('2026-10-05'), [{ day: opening }, price(0, '58500'), { leave: 1 }, { day: '2026-10-12' }]],
    ['dca', date('2026-10-05'), []],
    ['dca', date('2026-10-05'), [{ day: '2026-10-05' }]],
    ['lump', date('2026-10-05'), [{ day: '2026-10-12' }, { day: '2026-10-05' }]],
    ['dca', date('2026-10-05'), [{ day: opening }]],
    ['lump', date('2026-10-01'), [{ day: opening }]],
    ['dca', date('2026-10-05'), [{ day: '' }, { day: '2026-10-12' }, { day: '2026-10-0' }, { day: opening }]],
    ['dca', date('2026-10-05'), [units(0, '0.003'), { day: '2026-10-21' }]],
    // Random seeds -944481551 and 958088115 (session 20o): an amount derived from typed units and the live price a
    // later date brought back, left with the date cleared, comes back empty on the dated side, with its price.
    ['lump', date('2026-10-05'), [units(1, '0.003'), cleared(1), { day: '2026-10-21' }, { day: '' }, { leave: 0 }]],
    ['dca', date('2026-10-05'), [cleared(0), units(0, '0.003'), { day: opening }, { day: '' }, { leave: 0 }]],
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
