import { type EntityId, type Money, purchaseStrip, STRIPE_CROWD, type StripeSource } from '@proofofcalm/core';
import { BTC, date, ETH, id, instant, money, units } from '@proofofcalm/core/testing';
import { describe, expect, it } from 'vitest';
import { SAMPLE_DAY, samplePurchases } from '../sample';
import { stripeWords } from '.';
import { LANGUAGES, WORDS } from './words.testing';

const TODAY = date('2026-12-31');

const bought = (on: string, paid: Money | null, { coin = BTC.id, left = paid } = {}): StripeSource => ({
  id: id() as EntityId,
  coin,
  date: date(on),
  createdAt: instant('2026-12-31T12:00:00+00:00'),
  heldUnits: units('0.01'),
  paid,
  invested: left,
});
const said = (purchases: readonly StripeSource[]) => {
  const { stripes } = purchaseStrip(purchases, TODAY);
  return LANGUAGES.map((lang) => stripeWords(WORDS[lang].t, WORDS[lang].format, stripes, TODAY));
};

describe('stripeWords', () => {
  it('says what was paid, the day and the coin of the three weeks, without their year', () => {
    const today = SAMPLE_DAY.weeks;
    const { stripes } = samplePurchases('weeks', today).strip;
    expect(LANGUAGES.map((lang) => stripeWords(WORDS[lang].t, WORDS[lang].format, stripes, today))).toEqual([
      [
        { sum: '€50', day: '14\u00a0Jan', coin: 'Bitcoin' },
        { sum: '€25', day: '20\u00a0Jan', coin: 'Ether' },
        { sum: '€50', day: '28\u00a0Jan', coin: 'Bitcoin' },
      ],
      [
        { sum: '50\u00a0€', day: '14\u00a0jan.', coin: 'Bitcoin' },
        { sum: '25\u00a0€', day: '20\u00a0jan.', coin: 'Ether' },
        { sum: '50\u00a0€', day: '28\u00a0jan.', coin: 'Bitcoin' },
      ],
    ]);
  });

  it('gives every day its year once one is of another year', () => {
    const days = said([bought('2025-12-20', money('100')), bought('2026-01-14', money('100'))]).map((words) =>
      words.map((each) => each?.day),
    );
    expect(days).toEqual([
      ['20\u00a0Dec\u00a02025', '14\u00a0Jan\u00a02026'],
      ['20\u00a0dez.\u00a02025', '14\u00a0jan.\u00a02026'],
    ]);
  });
  it('gives the days their year when all are of last year', () => {
    expect(said([bought('2025-12-20', money('100'))])[0]?.[0]?.day).toBe('20\u00a0Dec\u00a02025');
  });

  it('says the cents where there are any, and what was paid however much of it was sold', () => {
    const sums = said([
      bought('2026-01-14', money('1500'), { left: money('195.14') }),
      bought('2026-01-15', money('49.5')),
    ]).map((words) => words.map((each) => each?.sum));
    expect(sums).toEqual([
      ['€1,500', '€49.50'],
      ['1500\u00a0€', '49,50\u00a0€'],
    ]);
  });

  it('has none for a purchase whose amount nobody knows', () => {
    const [words] = said([bought('2026-01-14', null), bought('2026-01-15', money('50'), { coin: ETH.id })]);
    expect(words).toEqual([undefined, { sum: '€50', day: '15\u00a0Jan', coin: 'Ether' }]);
  });
  it('has none for a month, of one coin or of several', () => {
    const crowd = Array.from({ length: STRIPE_CROWD }, () => bought('2026-11-20', money('10')));
    const [words] = said([
      bought('2026-10-01', money('10'), { coin: ETH.id }),
      bought('2026-10-02', money('10')),
      ...crowd,
    ]);
    expect(words).toEqual([undefined, undefined]);
  });
});
