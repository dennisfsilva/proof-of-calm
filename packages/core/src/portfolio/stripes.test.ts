import { describe, expect, it } from 'vitest';
import { aMove, anEntry, BTC, date, ETH, id, instant, money, units } from '../../test/builders';
import { STRIPE_CROWD } from '../constants';
import { addDays } from '../dates/calendar';
import { heldRecord } from './held';
import { ageLine, purchaseStrip, type StripeSource } from './stripes';

const TODAY = date('2026-12-10');

/** A purchase nothing has left yet, unless `overrides` say otherwise; `cost` null is one nobody knows. */
const bought = (day: string, cost: string | null = '50', overrides: Partial<StripeSource> = {}): StripeSource => ({
  id: id(),
  coin: BTC.id,
  date: date(day),
  createdAt: instant('2026-01-01T09:00:00+00:00'),
  heldUnits: units('1'),
  paid: cost === null ? null : money(cost),
  invested: cost === null ? null : money(cost),
  ...overrides,
});
/** A purchase with nothing left; `invested` null is a cost nobody knows. */
const sold = (day: string, invested: string | null = '0') =>
  bought(day, invested, { heldUnits: units('0'), paid: invested === null ? null : money('70') });
/** A purchase sold in part. */
const soldInPart = (day: string, paid: string, invested: string) => bought(day, invested, { paid: money(paid) });
/** One purchase a day from 1 January 2023, so none of them falls in March 2025. */
const daily = (count: number) =>
  Array.from({ length: count }, (_, index) => bought(addDays(date('2023-01-01'), index), '10'));

describe('purchaseStrip (docs/DOMAIN.md §3.16)', () => {
  it('is empty without purchases', () => {
    expect(purchaseStrip([], TODAY)).toEqual({ stripes: [], monthly: false, withoutWidth: 0 });
  });

  it('gives each purchase a stripe, the oldest first, as wide as its share of the costs', () => {
    const newest = bought('2026-12-10');
    const oldest = bought('2024-12-10', '100.00', { coin: ETH.id });
    const middle = bought('2024-12-11');
    expect(purchaseStrip([newest, oldest, middle], TODAY)).toEqual({
      stripes: [
        {
          id: oldest.id,
          purchases: [oldest.id],
          coin: 'ETH',
          date: '2024-12-10',
          year: 2024,
          years: 2,
          paid: '100',
          cost: '100',
          unknown: 0,
          share: '0.5',
        },
        expect.objectContaining({ id: middle.id, coin: 'BTC', year: 2024, years: 1, cost: '50', share: '0.25' }),
        expect.objectContaining({ id: newest.id, coin: 'BTC', year: 2026, years: 0, cost: '50', share: '0.25' }),
      ],
      monthly: false,
      withoutWidth: 0,
    });
  });

  it('orders the purchases of one day by the moment they were recorded, then by id', () => {
    const later = bought('2026-01-01', '50', { createdAt: instant('2026-01-01T09:30:00+00:00') });
    const earlier = bought('2026-01-01', '50', { createdAt: instant('2026-01-01T10:00:00+01:00') });
    const tied = bought('2026-01-01', '50', { createdAt: earlier.createdAt });
    const strip = purchaseStrip([later, tied, earlier], TODAY);
    expect(strip.stripes.map((stripe) => stripe.id)).toEqual([earlier.id, tied.id, later.id]);
  });

  it('rounds a share half to even at 12 places', () => {
    const strip = purchaseStrip([bought('2026-01-01', '1'), bought('2026-01-02', '2')], TODAY);
    expect(strip.stripes.map((stripe) => stripe.share)).toEqual(['0.333333333333', '0.666666666667']);
  });

  it.each([
    ['nobody knows', null, 1],
    ['is 0', '0', 0],
  ])('keeps a purchase whose cost %s, without a width', (_what, invested, unknown) => {
    const held = [bought('2026-01-01', '50'), bought('2026-01-02', invested), bought('2026-01-03', '150')];
    const { stripes } = purchaseStrip(held, TODAY);
    expect(stripes.map((stripe) => stripe.share)).toEqual(['0.25', '0', '0.75']);
    expect(stripes[1]).toMatchObject({ cost: '0', unknown });
    expect(ageLine(held, TODAY)).toMatchObject({ count: 3 });
  });

  it('shares the width equally when no purchase has a cost above 0', () => {
    const shares = (held: StripeSource[]) => purchaseStrip(held, TODAY).stripes.map((stripe) => stripe.share);
    expect(shares([bought('2026-01-01', '0')])).toEqual(['1']);
    expect(shares([bought('2026-01-01', null), bought('2026-01-02', null)])).toEqual(['0.5', '0.5']);
  });

  it('counts the purchases that have no width beside others that do', () => {
    const first = bought('2026-01-01', '100');
    const others = [bought('2026-01-02', null), bought('2026-01-03', '0')];
    const last = bought('2026-01-04', '300');
    const all = purchaseStrip([first, ...others, last], TODAY);
    expect(all.stripes.map((stripe) => stripe.share)).toEqual(['0.25', '0', '0', '0.75']);
    expect(all.withoutWidth).toBe(2);
    expect(ageLine([first, ...others, last], TODAY)).toMatchObject({ count: 4 });
    expect(purchaseStrip([...others, last], TODAY).withoutWidth).toBe(2);
    expect(purchaseStrip(others, TODAY).withoutWidth).toBe(0);
  });

  it('counts a purchase whose cost is too small a part for a share of 12 places', () => {
    const strip = purchaseStrip([bought('2026-01-01', '0.01'), bought('2026-01-02', '20000000001')], TODAY);
    expect(strip.stripes).toMatchObject([
      { cost: '0.01', share: '0' },
      { cost: '20000000001', share: '1' },
    ]);
    expect(strip.withoutWidth).toBe(1);
  });

  it('keeps what was paid for a purchase sold in part, beside the cost of what is left', () => {
    const { stripes } = purchaseStrip([soldInPart('2017-12-08', '1500.00', '1237.50'), bought('2026-01-01')], TODAY);
    expect(stripes).toMatchObject([
      { paid: '1500', cost: '1237.5' },
      { paid: '50', cost: '50' },
    ]);
  });

  it('knows what was paid when it was 0, and not when nobody knows it', () => {
    const { stripes } = purchaseStrip([bought('2026-01-01', '0'), bought('2026-01-02', null)], TODAY);
    expect(stripes).toMatchObject([
      { paid: '0', cost: '0', unknown: 0 },
      { paid: null, cost: '0', unknown: 1 },
    ]);
  });

  it('counts a purchase dated after today as one from today', () => {
    const [older, later] = [bought('2024-01-03', '100'), bought('2027-05-01', '300')];
    const { stripes } = purchaseStrip([later, older], TODAY);
    expect(stripes).toMatchObject([
      { id: older.id, years: 2, share: '0.25' },
      { id: later.id, years: 0, cost: '300', share: '0.75' },
    ]);
    expect(ageLine([later, older], TODAY)).toMatchObject({ kind: 'aged', count: 2, oldest: { years: 2, months: 11 } });
    expect(ageLine([later], TODAY)).toEqual({ kind: 'today', count: 1 });
  });

  it('shows a strip after a sale and a transfer that paid a fee', () => {
    const other = { slot: null, venue: 'K' };
    const entries = [
      anEntry({ ...other, kind: 'extra', amount: money('100'), units: units('1') }),
      anEntry({ ...other, kind: 'sell', date: date('2026-01-02'), units: units('0.5') }),
      aMove({ date: date('2026-01-03'), units: units('0.5'), received: units('0.4'), venue: 'K', to: 'W' }),
      anEntry({ ...other, kind: 'extra', date: date('2026-01-04'), amount: money('150'), units: units('1') }),
    ];
    const { coins } = heldRecord(entries, { lotScope: 'per-venue', lotRule: 'fifo' }, 'EUR');
    const { stripes } = purchaseStrip(
      coins.flatMap((coin) => coin.purchases),
      TODAY,
    );
    expect(stripes.map((stripe) => [stripe.paid, stripe.cost, stripe.share])).toEqual([
      ['100', '50', '0.25'],
      ['150', '150', '0.75'],
    ]);
  });

  it(`keeps a stripe for each of ${STRIPE_CROWD} purchases`, () => {
    const strip = purchaseStrip(daily(STRIPE_CROWD), TODAY);
    expect(strip.monthly).toBe(false);
    expect(strip.stripes).toHaveLength(400);
  });

  it('above that makes a stripe a month, parted where the full years differ', () => {
    const march = [bought('2025-03-03'), bought('2025-03-10'), bought('2025-03-20')];
    const [third, tenth, twentieth] = march.map((purchase) => purchase.id);
    const strip = purchaseStrip([...march, ...daily(STRIPE_CROWD - 2)], date('2026-03-10'));
    expect(strip.monthly).toBe(true);
    // 398 days from 1 January 2023 reach 2 February 2024: 14 months, March 2023 in two as well.
    expect(strip.stripes).toHaveLength(17);
    expect(strip.stripes.slice(-2)).toEqual([
      expect.objectContaining({ id: third, purchases: [third, tenth], date: '2025-03-03', years: 1, cost: '100' }),
      expect.objectContaining({ id: twentieth, purchases: [twentieth], date: '2025-03-20', years: 0, cost: '50' }),
    ]);
  });

  it("adds up what was paid for a month's purchases, those sold in part too", () => {
    const march = [bought('2025-03-03', '100'), soldInPart('2025-03-04', '100', '50'), bought('2025-03-05', '100')];
    const { stripes } = purchaseStrip([...march, sold('2025-03-06'), ...daily(STRIPE_CROWD)], TODAY);
    expect(stripes.at(-1)).toMatchObject({ paid: '300', cost: '250', unknown: 0 });
  });

  it('does not say what was paid for a month when nobody knows it of one purchase', () => {
    const march = [bought('2025-03-03', '100'), bought('2025-03-04', null), bought('2025-03-05', '100')];
    const { stripes } = purchaseStrip([...march, ...daily(STRIPE_CROWD)], TODAY);
    expect(stripes.at(-1)).toMatchObject({ paid: null, cost: '200', unknown: 1 });
  });

  it("names a month's coin only when it holds one, and counts its unknown costs", () => {
    const mixed = [bought('2025-03-03'), bought('2025-03-04', null, { coin: ETH.id }), bought('2025-03-05', null)];
    const { stripes } = purchaseStrip([...mixed, ...daily(STRIPE_CROWD)], TODAY);
    expect(stripes.at(-1)).toMatchObject({ coin: null, cost: '50', unknown: 2 });
    expect(stripes.at(-2)).toMatchObject({ coin: 'BTC', unknown: 0 });
  });

  it('counts every purchase of a month without a width, and none of a month that has one', () => {
    const mixed = [bought('2025-03-03'), bought('2025-03-04', null)];
    const hidden = [bought('2025-05-03', null), bought('2025-05-04', '0')];
    const { stripes, withoutWidth } = purchaseStrip([...mixed, ...hidden, ...daily(STRIPE_CROWD)], TODAY);
    expect(stripes.slice(-2)).toMatchObject([
      { cost: '50', unknown: 1 },
      { cost: '0', unknown: 1 },
    ]);
    expect(withoutWidth).toBe(2);
  });
});

describe('purchases with nothing left (docs/DOMAIN.md §3.16)', () => {
  it('leave no stripe and nothing to say when all are sold', () => {
    const purchases = [sold('2024-01-01'), sold('2025-01-01')];
    expect(purchaseStrip(purchases, TODAY)).toEqual({ stripes: [], monthly: false, withoutWidth: 0 });
    expect(ageLine(purchases, TODAY)).toEqual({ kind: 'none' });
  });

  it.each([
    ['of a held one whose cost nobody knows', sold('2024-01-01'), null, 1],
    ['when nobody knows their own cost', sold('2024-01-01', null), '10', 0],
    ['whatever cost they are given with', sold('2024-01-01', '30'), '10', 0],
  ])('take none of the width %s', (_when, gone, invested, unknown) => {
    const held = bought('2026-01-01', invested);
    const { stripes } = purchaseStrip([gone, held], TODAY);
    expect(stripes).toEqual([expect.objectContaining({ id: held.id, share: '1', unknown })]);
    expect(ageLine([gone, held], TODAY)).toMatchObject({ count: 1 });
  });

  it(`do not count towards the ${STRIPE_CROWD} above which a stripe is a month`, () => {
    const purchases = daily(STRIPE_CROWD + 1).map((each, index) =>
      index < 5 ? { ...each, heldUnits: units('0'), invested: money('0') } : each,
    );
    const { stripes, monthly } = purchaseStrip(purchases, TODAY);
    expect(monthly).toBe(false);
    expect(stripes).toHaveLength(396);
    expect(ageLine(purchases, TODAY)).toMatchObject({ count: 396 });
  });

  it('are neither the oldest nor among those a year old', () => {
    const younger = ['2025-06-10', '2025-12-10', '2026-06-10', '2026-12-10'].map((day) => bought(day));
    expect(ageLine([sold('2023-12-10'), ...younger], TODAY)).toMatchObject({
      count: 4,
      oldest: { years: 1, months: 6 },
      aYearOld: 2,
    });
  });
});

describe('ageLine (docs/DOMAIN.md §3.16)', () => {
  const heldSince = (days: string[]) => days.map((day) => ({ date: date(day), heldUnits: units('1') }));
  const line = (...days: string[]) => ageLine(heldSince(days), TODAY);

  it('says nothing without purchases', () => {
    expect(line()).toEqual({ kind: 'none' });
  });

  it('says that all are from today when the oldest is', () => {
    expect(line('2026-12-10')).toEqual({ kind: 'today', count: 1 });
    expect(line('2026-12-10', '2026-12-10')).toEqual({ kind: 'today', count: 2 });
  });

  it("gives the oldest purchase's age, whatever the order", () => {
    expect(line('2026-12-03')).toEqual({
      kind: 'aged',
      count: 1,
      oldest: { years: 0, months: 0, days: 7, sinceYear: 7, total: 7 },
      aYearOld: null,
    });
    expect(line('2026-12-10', '2026-12-03', '2026-12-09')).toMatchObject({ count: 3, oldest: { days: 7 } });
  });

  it('counts those a year old only when they are more than one and not all', () => {
    expect(line('2024-01-01', '2025-12-10', '2025-12-11')).toMatchObject({ count: 3, aYearOld: 2 });
    expect(line('2024-01-01', '2025-12-09', '2025-12-10')).toMatchObject({ count: 3, aYearOld: null });
    expect(line('2025-12-10', '2025-12-11', '2025-12-12')).toMatchObject({ count: 3, aYearOld: null });
  });

  it('counts full years and not 365 days', () => {
    const held = heldSince(['2023-02-27', '2023-02-28', '2023-03-01']);
    expect(ageLine(held, date('2024-02-29'))).toMatchObject({ count: 3, aYearOld: 2 });
  });
});
