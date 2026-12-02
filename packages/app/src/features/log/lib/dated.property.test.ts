import { CalendarDateSchema, type Price, type PriceSnapshot } from '@proofofcalm/core';
import { aPlan, date, instant } from '@proofofcalm/core/testing';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { createNumberInput } from '../../../lib/format';
import { type CloseOn, closeFills, editBesideClose, filledAt, withDate } from './dated';
import { withoutCloses } from './draft';
import { type FormState, initialState } from './form';

// The close fill of a new purchase on an earlier date (docs/DOMAIN.md §6, Fill a form row), over any sequence of
// date changes, cleared and partly typed dates included, and edits to the amount, the units and the price. Each
// review round of feat/entry-price-by-date found one more path through a cleared or partial date; the sequences they
// found are this property's explicit examples.

const opening = '2026-10-20';
/** BTC's 22 Sep close and ETH's 21 Sep close read as the live price does, as a stablecoin's would. */
const closes: CloseOn = (coin, day) => {
  const table: Record<string, Record<string, string>> = {
    '2026-09-20': { BTC: '60000', ETH: '2400' },
    '2026-09-21': { BTC: '50000', ETH: '2500.5' },
    '2026-09-22': { BTC: '60000.12' },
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

type Kind = 'dca' | 'lump' | 'extra';
type Field = 'amount' | 'units' | 'price';
type Step = { readonly day: string } | { readonly row: number; readonly field: Field; readonly text: string };

/** Whether the rows show an earlier full date's fill: the date they were filled for (`filledAt`) is before opening. */
const earlierShown = (state: FormState) => {
  const shown = filledAt(state).date;
  return CalendarDateSchema.safeParse(shown).success && shown < opening;
};

describe.each(locales)('the close fill over any edit sequence in $name (DOMAIN §6)', ({ input, point }) => {
  const opened = (kind: Kind) =>
    initialState(kind, [], undefined, {
      plan: aPlan(),
      entries: [],
      today: date(opening),
      prices: live,
      numberInput: input,
    });
  const typed = (text: string) => text.replace('.', point);
  // Typed prices are never a close's or the live price's text, so a price that reads as one is a fill.
  const texts: Record<Field, readonly string[]> = {
    amount: ['', '120.00', '75', '0'],
    units: ['', '0.003', '0.5', '0'],
    price: ['', '58000', '2450.75', '0'],
  };
  const days = [
    '2026-09-19',
    '2026-09-20',
    '2026-09-21',
    '2026-09-22',
    opening,
    '2026-10-21',
    '',
    '2026-09-2',
    '2026-1',
  ];
  const field = fc.constantFrom<Field>('amount', 'units', 'price');
  const step: fc.Arbitrary<Step> = fc.oneof(
    fc.record({ day: fc.constantFrom(...days) }),
    fc
      .record({ row: fc.integer({ min: 0, max: 1 }), field })
      .chain(({ row, field: name }) =>
        fc.constantFrom(...texts[name]).map((text) => ({ row, field: name, text: typed(text) })),
      ),
  );
  const fills = (state: FormState, initial: FormState) => closeFills(state, initial, input, 'EUR', closes);

  /** Runs `steps` from the opened form, asserting DOMAIN §6's rules after each one. */
  const run = (kind: Kind, steps: readonly Step[]) => {
    const initial = opened(kind);
    // Per row, whether its price is the person's: typed, or derived from the amount and units they typed.
    let own = initial.rows.map(() => false);
    steps.reduce((state, each) => {
      const next =
        'day' in each
          ? withDate(state, each.day, initial, input, 'EUR', closes)
          : editBesideClose(state, each.row, each.field, each.text, initial, input, 'EUR', closes);
      if ('day' in each) {
        // (c) A price the person typed or derived is never touched by a fill.
        state.rows.forEach((row, at) => {
          if (own[at]) expect(next.rows[at]?.price, `row ${at}'s own price`).toBe(row.price);
        });
      } else {
        own = own.map((was, at) => {
          const row = next.rows[at];
          if (at !== each.row || row === undefined) return was;
          if (each.field === 'price') return each.text !== '';
          return row.derived === 'price' || (was && row.price === state.rows[at]?.price);
        });
      }
      const shownEarlier = earlierShown(next);
      const full = CalendarDateSchema.safeParse(next.date).success;
      const filled = fills(next, initial);
      const draft = withoutCloses(next, fills(filledAt(next), initial));
      expect(draft.filledOn).toBeUndefined();
      next.rows.forEach((row, at) => {
        if (own[at]) return;
        // (a) A close never fills an amount: beside a fill of an earlier date no amount is derived.
        if (shownEarlier && row.derived === 'amount') expect(row.amount, `row ${at}'s amount`).toBe('');
        // (b) A filled price on a full date is that day's close, which shows its line and credit, or the live price.
        if (full && row.price !== '') {
          const expected = shownEarlier ? filled[at] : initial.rows[at]?.price;
          expect(row.price, `row ${at}'s filled price`).toBe(expected);
        }
        // (d) The draft holds no close.
        if (shownEarlier) expect(draft.rows[at]?.price, `row ${at}'s draft price`).toBe('');
      });
      return next;
    }, initial);
  };

  const kinds = fc.constantFrom<Kind>('dca', 'lump', 'extra');
  const units = (row: number, text: string): Step => ({ row, field: 'units', text: typed(text) });
  const amount = (row: number, text: string): Step => ({ row, field: 'amount', text: typed(text) });
  const examples: [Kind, Step[]][] = ['', '2026-09-2'].flatMap((gap): [Kind, Step[]][] => [
    // Round 1: the date cleared or partly typed, then another earlier date typed.
    ['extra', [amount(0, '120.00'), { day: '2026-09-20' }, { day: gap }, { day: '2026-09-21' }]],
    // Round 2: the amount cleared and units typed beside a close the cleared date left in place.
    ['extra', [{ day: '2026-09-20' }, { day: gap }, amount(0, ''), units(0, '0.003'), { day: '2026-09-20' }]],
  ]);
  // Found by this property: units typed on the opening day derive the amount from the live price, and an earlier
  // day whose close reads as that price kept the amount beside the close line.
  examples.push(
    ['extra', [units(0, '0.5'), { day: '2026-09-22' }]],
    ['extra', [units(1, '0.003'), { day: '2026-09-21' }]],
    // And the price cleared after it, which pauses the amount, then an earlier day without a close kept that amount.
    ['extra', [units(0, '0.5'), { row: 0, field: 'price', text: '' }, { day: '2026-09-19' }]],
  );

  it('keeps every rule of the close fill after each step', () => {
    fc.assert(
      fc.property(kinds, fc.array(step, { maxLength: 14 }), (kind, steps) => run(kind, steps)),
      { numRuns: 200, examples },
    );
  });
});
