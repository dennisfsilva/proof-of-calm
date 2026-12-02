import { CalendarDateSchema, type CoinId, type CurrencyCode, type Price, type PriceSnapshot } from '@proofofcalm/core';
import { aPlan, date, instant } from '@proofofcalm/core/testing';
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadDayCloses } from '../../../lib/closes/file-closes';
import { closesPath, ratesPath } from '../../../lib/closes/reference-closes';
import { createNumberInput } from '../../../lib/format';
import { type CloseOn, closeFills, editBesideClose, filledAt, withDate } from './dated';
import { withoutCloses } from './draft';
import { type FormState, initialState } from './form';
import { fillFrom } from './row';

// The close fill of a new purchase on an earlier date (docs/DOMAIN.md §6, Fill a form row), over any sequence of
// date changes, cleared and partly typed dates included, and edits to the amount, the units and the price. Each
// review round of feat/entry-price-by-date found one more path through a cleared or partial date; the sequences they
// found are this property's explicit examples.

const opening = '2026-10-20';
type Table = Record<string, Record<string, string>>;
const closeOn =
  (table: Table): CloseOn =>
  (coin, day) => {
    const close = table[day]?.[coin];
    return close === undefined ? null : (close as Price);
  };
/** The euro closes: BTC's 22 Sep close and ETH's 21 Sep close read as the live price does, as a stablecoin's would. */
const EUR: Table = {
  '2026-09-20': { BTC: '60000', ETH: '2400' },
  '2026-09-21': { BTC: '50000', ETH: '2500.5' },
  '2026-09-22': { BTC: '60000.12' },
  '2026-09-23': { BTC: '61000' },
};
/**
 * (h) A dollar plan's closes, worked by hand: the euro close of that day times Friday 18 September's rate of 1.5, the
 * ECB's only one, carried at most 4 days, so the 23rd's close has none (docs/DOMAIN.md §6).
 */
const USD: Table = {
  '2026-09-20': { BTC: '90000', ETH: '3600' },
  '2026-09-21': { BTC: '75000', ETH: '3750.75' },
  '2026-09-22': { BTC: '90000.18' },
};
/** The site's files for the loader: each coin's euro closes and the dollar rates. */
const served: Record<string, unknown> = {
  [ratesPath('USD')]: { base: 'EUR', currency: 'USD', days: [{ date: '2026-09-18', rate: '1.5' }] },
};
for (const coin of ['BTC', 'ETH'] as CoinId[]) {
  const days = Object.entries(EUR).flatMap(([day, row]) =>
    row[coin] ? [{ date: day, close: row[coin], sources: 2 }] : [],
  );
  served[closesPath(coin)] = { coin, currency: 'EUR', days };
}
const live: PriceSnapshot = {
  at: instant('2026-10-20T09:59:30.000Z'),
  prices: {
    BTC: { EUR: '60000.12', USD: '90000.18' },
    ETH: { EUR: '2500.5', USD: '3750.75' },
  } as PriceSnapshot['prices'],
};
const locales = [
  { name: 'en-GB', input: createNumberInput('en-GB'), point: '.' },
  { name: 'pt-PT', input: createNumberInput('pt-PT'), point: ',' },
] as const;
// A euro plan fills the table as read; a dollar plan through the loader, its closes converted as the site's are.
const cases = locales.flatMap((locale) =>
  (['EUR', 'USD'] as const satisfies readonly CurrencyCode[]).map((currency) => ({ ...locale, currency })),
);

type Kind = 'dca' | 'lump' | 'extra';
type Field = 'amount' | 'units' | 'price';
type Step = { readonly day: string } | { readonly row: number; readonly field: Field; readonly text: string };
type Owners = { readonly price: readonly boolean[]; readonly amount: readonly boolean[] };

/** Whether the rows show an earlier full date's fill: the date they were filled for (`filledAt`) is before opening. */
const earlierShown = (state: FormState) => {
  const shown = filledAt(state).date;
  return CalendarDateSchema.safeParse(shown).success && shown < opening;
};

describe.each(cases)(
  'the close fill over any edit sequence in $name, $currency (DOMAIN §6)',
  ({ input, point, currency }) => {
    const plan = aPlan({ payCurrency: currency });
    const expected = closeOn(currency === 'EUR' ? EUR : USD);
    let closes: CloseOn = expected;
    beforeAll(async () => {
      if (currency === 'EUR') return;
      const fetcher: typeof fetch = async (path) => Response.json(served[String(path)]);
      const read = await loadDayCloses(plan, ['BTC', 'ETH'] as CoinId[], currency, {
        publish: { display: true, csv: true },
        fetcher,
      });
      if (typeof read !== 'function') throw new Error(read);
      closes = (coin, day) => read(coin, day)?.close ?? null;
    });
    const opened = (kind: Kind) =>
      initialState(kind, [], undefined, {
        plan,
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
      '2026-09-23',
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
    const fills = (state: FormState, initial: FormState, on = closes) =>
      closeFills(state, initial, input, currency, on);

    /**
     * Per row, whose price and amount the form shows after `each`: the person's (typed, or derived from what they typed)
     * or a fill's. A derived amount the step recomputed is the person's only beside their own price; one the step left
     * as it was (a pause, ADR-0034) keeps its source.
     */
    const owners = (each: Step, state: FormState, next: FormState, before: Owners): Owners => {
      const price = before.price.map((was, at) => {
        const row = next.rows[at];
        if ('day' in each || at !== each.row || row === undefined) return was;
        if (each.field === 'price') return each.text !== '';
        return row.derived === 'price' || (was && row.price === state.rows[at]?.price);
      });
      const amount = before.amount.map((was, at) => {
        const [row, last] = [next.rows[at], state.rows[at]];
        if (row?.derived !== 'amount') return true;
        // A price the person types takes the row out of every fill, the amount it paused included.
        if (!('day' in each) && at === each.row && each.field === 'price' && each.text !== '') return true;
        if (last?.derived === 'amount' && row.amount === last.amount) return was;
        return !('day' in each) && (price[at] ?? false);
      });
      return { price, amount };
    };

    /** DOMAIN §6's rules on the form after a step. */
    const holds = (next: FormState, initial: FormState, own: Owners) => {
      const shownEarlier = earlierShown(next);
      const full = CalendarDateSchema.safeParse(next.date).success;
      const filled = fills(next, initial);
      const draft = withoutCloses(next, fills(filledAt(next), initial));
      expect(draft.filledOn).toBeUndefined();
      // (h) Each close the rows show is the one worked by hand for that day: converted at that day's rate, never a
      // neighbouring day's, and none past the carry.
      expect(filled, 'the closes shown').toEqual(fills(next, initial, expected));
      next.rows.forEach((row, at) => {
        // (a) A close never fills an amount: beside an earlier date's fill no amount is derived from a fill.
        if (shownEarlier && row.derived === 'amount' && !own.amount[at])
          expect(row.amount, `row ${at}'s amount`).toBe('');
        if (own.price[at]) return;
        // (b) A filled price on a full date is that day's close, which shows its line and credit, or the live price.
        if (full && row.price !== '') {
          const expected = shownEarlier ? filled[at] : initial.rows[at]?.price;
          expect(row.price, `row ${at}'s filled price`).toBe(expected);
        }
        // (d) The draft holds no close.
        if (shownEarlier) expect(draft.rows[at]?.price, `row ${at}'s draft price`).toBe('');
      });
    };

    /**
     * (e) After a full date on the opening day or later, a row whose price is the opened one and not the person's, with
     * exactly one of the amount and the units the person's, shows the other derived from that price: the fill ran.
     */
    const reopened = (next: FormState, initial: FormState, own: Owners) => {
      if (!CalendarDateSchema.safeParse(next.date).success || next.date < opening) return;
      next.rows.forEach((row, at) => {
        const price = initial.rows[at]?.price;
        if (own.price[at] || price === undefined || price === '' || row.price !== price) return;
        const typed = (['amount', 'units'] as const).filter((f) => row.derived !== f && row[f] !== '');
        const other = typed.length === 1 ? (typed[0] === 'amount' ? 'units' : 'amount') : null;
        if (other === null) return;
        const expected = fillFrom({ ...row, [other]: '', derived: null }, 'price', price, input, currency)[other];
        expect(row[other], `row ${at}'s ${other} from the opened price`).toBe(expected);
      });
    };

    /** What a date step leaves as it was: the person's prices and typed fields, and the rows at the day they show. */
    const untouched = (state: FormState, next: FormState, initial: FormState, day: string, own: Owners) => {
      // (g) The earlier day the rows already show leaves a row showing its close as it was.
      const again = day === filledAt(state).date && earlierShown(state);
      const shown = fills(filledAt(state), initial);
      state.rows.forEach((row, at) => {
        if (again && shown[at] !== null) expect(next.rows[at], `row ${at} beside its close`).toEqual(row);
        // (c) A price the person typed or derived is never touched by a fill.
        if (own.price[at]) expect(next.rows[at]?.price, `row ${at}'s own price`).toBe(row.price);
        // (f) Nor is an amount or units the person typed: a fill changes only the field derived from it.
        for (const f of ['amount', 'units'] as const)
          if (row.derived !== f && row[f] !== '') expect(next.rows[at]?.[f], `row ${at}'s typed ${f}`).toBe(row[f]);
      });
    };

    /** Runs `steps` from the opened form, asserting DOMAIN §6's rules after each one. */
    const run = (kind: Kind, steps: readonly Step[]) => {
      const initial = opened(kind);
      let own: Owners = { price: initial.rows.map(() => false), amount: initial.rows.map(() => true) };
      steps.reduce((state, each) => {
        const next =
          'day' in each
            ? withDate(state, each.day, initial, input, currency, closes)
            : editBesideClose(state, each.row, each.field, each.text, initial, input, currency, closes);
        if ('day' in each) untouched(state, next, initial, each.day, own);
        own = owners(each, state, next, own);
        holds(next, initial, own);
        if ('day' in each) reopened(next, initial, own);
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
    // Mutants this property must kill every run: a fill that changes typed units of none beside a typed amount (f), the
    // same earlier day typed again emptying the units a cleared amount paused beside its close (g), and an amount derived
    // from a close that reads differently from the live price (a).
    examples.push(
      ['extra', [units(0, '0.5'), { day: '2026-09-21' }]],
      ['extra', [amount(0, '120.00'), units(0, '0'), { day: '2026-09-21' }]],
      ['extra', [{ day: '2026-09-20' }, amount(0, '120.00'), amount(0, ''), { day: '2026-09-20' }]],
    );
    // The dollar plan's conversion (h): Sunday takes Friday's rate, the 22nd the rate carried 4 days, the 23rd none; each
    // kills a mutant every run: the rate dropped, a neighbouring day's close, a rate carried 5 days.
    examples.push(
      ['extra', [amount(0, '120.00'), { day: '2026-09-20' }]],
      ['extra', [{ day: '2026-09-21' }, { day: '2026-09-22' }]],
      ['extra', [{ day: '2026-09-20' }, { day: '2026-09-23' }]],
    );
    // Round 3: back on the opening day from that close, the fill runs from the opened price though its text is the same,
    // with the units typed on the opening day or the earlier one, and a cleared or partly typed date before the return.
    for (const gap of [[], [{ day: '' }], [{ day: '2026-09-2' }]]) {
      examples.push(
        ['extra', [units(0, '0.5'), { day: '2026-09-22' }, ...gap, { day: opening }]],
        ['extra', [{ day: '2026-09-22' }, units(0, '0.5'), ...gap, { day: opening }]],
        ['extra', [{ day: '2026-09-22' }, ...gap, units(0, '0.5'), { day: opening }]],
      );
    }

    it('keeps every rule of the close fill after each step', () => {
      fc.assert(
        fc.property(kinds, fc.array(step, { maxLength: 14 }), (kind, steps) => run(kind, steps)),
        // With rules (e) to (g), 150 runs took up to 91 ms per locale alone and 301 ms under the full suite, over a third
        // of the timeout at 6 times; 100 keep it inside, and the examples, not the random runs, kill the known mutants.
        { numRuns: 100, examples },
      );
    });
  },
);
