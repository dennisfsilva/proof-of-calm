import type { Price, PriceSnapshot } from '@proofofcalm/core';
import { anEntry, aPlan, date, instant, month } from '@proofofcalm/core/testing';
import { describe, expect, it } from 'vitest';
import { createNumberInput } from '../../../lib/format';
import {
  type CloseOn,
  closeFills,
  editBesideClose,
  emptiedFills,
  isFilledPrice,
  withDate,
  withoutCloseCost,
} from './dated';
import { editRow, type FormContext, type FormState, initialState, toDraft } from './form';

// The price the form fills belongs to the day it opened (ADR-0034 Readings, DOMAIN §6 "Fill a form row").

const en = createNumberInput('en-GB');
const prices: PriceSnapshot = {
  at: instant('2026-10-20T09:59:30.000Z'),
  prices: { BTC: { EUR: '60000.12' as Price } } as PriceSnapshot['prices'],
};
const september = anEntry({ date: date('2026-09-01'), slot: month('2026-09') });
const context = (overrides: Partial<FormContext> = {}): FormContext => ({
  plan: aPlan(),
  entries: [september],
  today: date('2026-10-20'),
  prices,
  numberInput: en,
  ...overrides,
});
const extra = initialState('extra', [], undefined, context());
const monthly = initialState('dca', [], undefined, context());
const dated = (state: FormState, day: string, initial = extra) => withDate(state, day, initial, en, 'EUR');
const typed = (state: FormState, field: 'amount' | 'units' | 'price', text: string) =>
  editRow(state, 0, field, text, en, 'EUR');
const btc = (state: FormState) => state.rows[0];

describe('withDate', () => {
  it('fills no amount from units typed alone on an earlier date', () => {
    const earlier = dated(extra, '2026-10-18');
    expect(btc(earlier)).toMatchObject({ amount: '', units: '', price: '', derived: null });
    expect(btc(typed(earlier, 'units', '0.002'))).toMatchObject({ amount: '', units: '0.002', price: '' });
  });

  it('derives no units from an amount typed alone on an earlier date', () => {
    expect(btc(typed(dated(extra, '2026-10-18'), 'amount', '120.00'))).toMatchObject({ units: '', price: '' });
    const earlier = dated(typed(extra, 'amount', '120.00'), '2026-10-18');
    expect(btc(earlier)).toMatchObject({ amount: '120.00', units: '', price: '', derived: 'units' });
    // A monthly buy keeps its planned amount; the units the filled price gave go with it.
    expect(btc(dated(monthly, '2026-10-01', monthly))).toMatchObject({ amount: '70.00', units: '', price: '' });
  });

  it('fills the opened price again on the opening day or later, and derives the units from it again', () => {
    const earlier = dated(typed(extra, 'amount', '120.00'), '2026-10-18');
    for (const day of ['2026-10-20', '2026-10-21']) {
      expect(btc(dated(earlier, day))).toMatchObject({ amount: '120.00', units: '0.00199999', price: '60,000.12' });
    }
    expect(dated(dated(monthly, '2026-10-01', monthly), '2026-10-20', monthly)).toEqual(monthly);
    // Typed units that read as none beside a typed amount stay as typed: the price comes back without the fill.
    const zero = { ...earlier, rows: [{ ...earlier.rows[0], units: '0', derived: null }, ...earlier.rows.slice(1)] };
    expect(btc(dated(zero as FormState, '2026-10-20'))).toMatchObject({ units: '0', price: '60,000.12' });
  });

  it('leaves a typed price, a derived price, a sale and an edit as they are', () => {
    const price = typed(extra, 'price', '50000');
    expect(dated(price, '2026-10-18').rows).toEqual(price.rows);
    const derived = typed(typed(extra, 'amount', '120.00'), 'units', '0.002');
    expect(btc(derived)?.derived).toBe('price');
    expect(dated(derived, '2026-10-18').rows).toEqual(derived.rows);
    const sell = initialState('sell', [], undefined, context());
    const priced = { ...sell, rows: sell.rows.map((row) => ({ ...row, price: '60,000.12' })) };
    expect(dated(priced, '2026-10-18', priced)).toEqual({ ...priced, date: '2026-10-18' });
    const edit = initialState('dca', [september], undefined, context());
    expect(dated(edit, '2026-08-01', edit)).toEqual({ ...edit, date: '2026-08-01' });
  });

  it('changes no price while the date is cleared, partly typed or no calendar day', () => {
    for (const day of ['', '2026-10', '2026-02-30']) expect(dated(extra, day)).toEqual({ ...extra, date: day });
  });
});

describe('isFilledPrice and emptiedFills', () => {
  it('count a price typed as the opened text as the fill, and a cleared one as emptied', () => {
    const [opened] = extra.rows;
    expect(isFilledPrice({ ...opened!, price: '60,000.12' }, opened)).toBe(true);
    expect(isFilledPrice({ ...opened!, price: '' }, opened)).toBe(true);
    expect(isFilledPrice({ ...opened!, price: '50,000' }, opened)).toBe(false);
    expect(isFilledPrice(opened!, undefined)).toBe(false);
    // A row opened without a live price follows the date too, so a close can fill it (DOMAIN §6).
    expect(isFilledPrice(extra.rows[1]!, extra.rows[1])).toBe(true);
    expect(isFilledPrice({ ...extra.rows[1]!, price: '2,500.50' }, extra.rows[1], '2,500.50')).toBe(true);
    expect(isFilledPrice({ ...extra.rows[1]!, price: '2,400' }, extra.rows[1], '2,500.50')).toBe(false);
  });

  it('tell an earlier date with an emptied fill, until a price is typed or derived', () => {
    const earlier = dated(extra, '2026-10-18');
    expect(emptiedFills(earlier, extra)).toBe(true);
    expect(emptiedFills(extra, extra)).toBe(false);
    expect(emptiedFills(dated(earlier, ''), extra)).toBe(false);
    expect(emptiedFills(typed(earlier, 'price', '58000'), extra)).toBe(false);
    expect(emptiedFills(typed(typed(earlier, 'amount', '120'), 'units', '0.002'), extra)).toBe(false);
  });
});

describe('withDate with the reference closes (DOMAIN §6, Fill a form row)', () => {
  const closes: CloseOn = (coin, day) => {
    if (day !== '2026-09-20') return null;
    return coin === 'BTC' ? ('60000' as Price) : ('2500.5' as Price);
  };
  const closed = (state: FormState, day: string, initial = extra, on: CloseOn | null = closes) =>
    withDate(state, day, initial, en, 'EUR', on ?? undefined);
  const eth = (state: FormState) => state.rows[1];

  it("fills the exact day's close and the units from the amount, never a neighbouring day's", () => {
    const filled = closed(typed(extra, 'amount', '120.00'), '2026-09-20');
    expect(btc(filled)).toMatchObject({ amount: '120.00', units: '0.002', price: '60,000.00', derived: 'units' });
    expect(btc(closed(filled, '2026-09-19'))).toMatchObject({ amount: '120.00', units: '', price: '' });
    expect(btc(closed(extra, '2026-09-19'))).toMatchObject({ price: '' });
    const planned = closed(monthly, '2026-09-20', monthly);
    expect(btc(planned)).toMatchObject({ amount: '70.00', units: '0.00116666', price: '60,000.00' });
    expect(eth(planned)).toMatchObject({ amount: '30.00', price: '2,500.50', derived: 'units' });
  });

  it('rounds the close as the live price is rounded', () => {
    const odd: CloseOn = (coin) => (coin === 'BTC' ? ('73732.759' as Price) : null);
    expect(btc(closed(extra, '2026-09-20', extra, odd))?.price).toBe('73,732.76');
  });

  it('never fills an amount: units typed beside a close leave it empty', () => {
    const units = closed(typed(extra, 'units', '0.002'), '2026-09-20');
    expect(btc(units)).toMatchObject({ amount: '', units: '0.002', price: '60,000.00', derived: null });
    const after = typed(closed(extra, '2026-09-20'), 'units', '0.001');
    expect(withoutCloseCost(btc(after)!, '60,000.00')).toMatchObject({ amount: '', units: '0.001', derived: null });
    // A price the person typed fills the amount as before.
    const own = typed(closed(extra, '2026-09-20'), 'price', '61000');
    expect(withoutCloseCost(btc(typed(own, 'units', '0.001'))!, '60,000.00')).toMatchObject({ amount: '61.00' });
  });

  it('keeps what was typed while the closes were read, and fills the rest once they are', () => {
    const reading = closed(extra, '2026-09-20', extra, null);
    expect(btc(reading)?.price).toBe('');
    const price = closed(typed(reading, 'price', '58000'), '2026-09-20');
    expect(btc(price)?.price).toBe('58000');
    expect(eth(price)?.price).toBe('2,500.50');
    const amount = closed(typed(reading, 'amount', '120.00'), '2026-09-20');
    expect(btc(amount)).toMatchObject({ amount: '120.00', units: '0.002', price: '60,000.00' });
  });

  it('fills a row opened without a live price, and empties it again on the opening day', () => {
    const filled = closed(extra, '2026-09-20');
    expect(eth(filled)?.price).toBe('2,500.50');
    expect(eth(closed(filled, '2026-10-20'))?.price).toBe('');
    expect(btc(closed(closed(typed(extra, 'amount', '120.00'), '2026-09-20'), '2026-10-20'))).toMatchObject({
      units: '0.00199999',
      price: '60,000.12',
    });
  });

  it('never fills coins added, a sale or an edit', () => {
    const held = initialState('held', [], undefined, context());
    expect(closed(held, '2026-09-20', held)).toEqual({ ...held, date: '2026-09-20' });
    const sell = initialState('sell', [], undefined, context());
    expect(closed(sell, '2026-09-20', sell)).toEqual({ ...sell, date: '2026-09-20' });
    const edit = initialState('dca', [september], undefined, context());
    expect(closed(edit, '2026-09-20', edit)).toEqual({ ...edit, date: '2026-09-20' });
  });
});

// A cleared or partly typed date changes no price, and the next full date still knows a close it left in place.
describe('withDate across a cleared or partly typed date', () => {
  const closes: CloseOn = (coin, day) => {
    if (coin !== 'BTC') return null;
    if (day === '2026-09-20') return '60000' as Price;
    return day === '2026-09-21' ? ('50000' as Price) : null;
  };
  const closed = (state: FormState, day: string) => withDate(state, day, extra, en, 'EUR', closes);
  const first = closed(typed(extra, 'amount', '120.00'), '2026-09-20');

  it.each(['', '2026-09-2'])("refills a close left in place by the date '%s' from the next full date", (gap) => {
    expect(btc(first)).toMatchObject({ amount: '120.00', units: '0.002', price: '60,000.00' });
    const between = closed(first, gap);
    expect(between.rows).toEqual(first.rows);
    expect(btc(closed(between, '2026-09-21'))).toMatchObject({ amount: '120.00', units: '0.0024', price: '50,000.00' });
    expect(btc(closed(closed(between, '2026-09-2'), '2026-09-21'))?.price).toBe('50,000.00');
    expect(closed(between, '2026-09-20')).toEqual(first);
    expect(btc(closed(between, '2026-10-20'))).toMatchObject({ units: '0.00199999', price: '60,000.12' });
  });

  it('keeps a price typed while the date was cleared', () => {
    const own = typed(closed(first, ''), 'price', '58000');
    expect(btc(closed(own, '2026-09-21'))).toMatchObject({ price: '58000' });
  });

  // Round 2 of feat/entry-price-by-date: units typed while the date is cleared or partly typed sit beside the close
  // the rows still show, so they fill no amount from it, and back on its date the close line has no cost beside it.
  it.each(['', '2026-09-2'])("fills no amount from a close left in place by the date '%s'", (gap) => {
    const edit = (state: FormState, field: 'amount' | 'units', text: string) =>
      editBesideClose(state, 0, field, text, extra, en, 'EUR', closes);
    const set = closed(extra, '2026-09-20');
    expect(btc(set)?.price).toBe('60,000.00');
    const between = edit(edit(closed(set, gap), 'amount', ''), 'units', '0.003');
    expect(btc(between)).toMatchObject({ amount: '', units: '0.003', price: '60,000.00', derived: null });
    const back = closed(between, '2026-09-20');
    expect(btc(back)).toMatchObject({ amount: '', units: '0.003', price: '60,000.00', derived: null });
    expect(closeFills(back, extra, en, 'EUR', closes)[0]).toBe('60,000.00');
    const draft = toDraft(back, en);
    expect(draft.ok && draft.value.rows[0]).toMatchObject({ amount: null, units: '0.003' });
  });
});

// Round 3 of feat/entry-price-by-date: an earlier day whose close reads as the live price (a stablecoin's would) took
// the amount, and back on the opening day the fill must run from the opened price again, though its text is the same.
describe('withDate back on the opening day from a close that reads as the live price', () => {
  const closes: CloseOn = (coin, day) => {
    if (coin !== 'BTC') return null;
    if (day === '2026-09-22') return '60000.12' as Price;
    return day === '2026-09-21' ? ('50000' as Price) : null;
  };
  const closed = (state: FormState, day: string) => withDate(state, day, extra, en, 'EUR', closes);
  const units = (state: FormState) => editBesideClose(state, 0, 'units', '0.5', extra, en, 'EUR', closes);
  const derived = { amount: '30,000.06', units: '0.5', price: '60,000.12', derived: 'amount' };
  const gaps: { gap: string[] }[] = [{ gap: [] }, { gap: [''] }, { gap: ['2026-09-2'] }];

  it.each(gaps)('derives the amount again from units typed on the opening day, through $gap', ({ gap }) => {
    for (const earlier of ['2026-09-22', '2026-09-21']) {
      const away = closed(units(extra), earlier);
      expect(btc(away)).toMatchObject({ amount: '', units: '0.5', derived: null });
      const back = closed(gap.reduce(closed, away), '2026-10-20');
      expect(btc(back)).toMatchObject(derived);
      const draft = toDraft(back, en);
      expect(draft.ok && draft.value.rows[0]).toMatchObject({ amount: '30000.06', units: '0.5' });
    }
  });

  it.each(gaps)('derives the amount from units typed on the earlier day, through $gap', ({ gap }) => {
    for (const earlier of ['2026-09-22', '2026-09-21']) {
      const typedThere = units(closed(extra, earlier));
      expect(btc(typedThere)).toMatchObject({ amount: '', units: '0.5', derived: null });
      expect(btc(closed(gap.reduce(closed, typedThere), '2026-10-20'))).toMatchObject(derived);
      // Typed while the date is cleared or partly typed, beside the close the rows still show.
      const typedBetween = units(gap.reduce(closed, closed(extra, earlier)));
      expect(btc(typedBetween)).toMatchObject({ amount: '', units: '0.5', derived: null });
      expect(btc(closed(typedBetween, '2026-10-20'))).toMatchObject(derived);
    }
  });
});
