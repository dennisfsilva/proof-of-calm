import {
  ageLine,
  ageOn,
  type EntityId,
  type Money,
  purchaseStrip,
  STRIPE_CROWD,
  type StripeSource,
} from '@proofofcalm/core';
import { BTC, date, ETH, id, instant, money, units } from '@proofofcalm/core/testing';
import { describe, expect, it } from 'vitest';
import { ageLineText, ageText, keyText, stripeText } from '.';
import { LANGUAGES, plain, WORDS } from './words.testing';

const TODAY = date('2026-12-31');

/** `paid` is null when nobody knows it; `left` is the cost of what a sale left of it, all of it unless given. */
type Bought = {
  readonly on: string;
  readonly coin?: typeof BTC.id;
  readonly paid?: Money | null;
  readonly left?: Money;
};
const bought = ({ on, coin = BTC.id, paid = money('100'), left }: Bought): StripeSource => ({
  id: id() as EntityId,
  coin,
  date: date(on),
  createdAt: instant('2026-12-31T12:00:00+00:00'),
  heldUnits: units('0.01'),
  paid,
  invested: left ?? paid,
});

/** The first stripe of a strip. */
const stripeOf = (purchases: readonly StripeSource[]) => {
  const [stripe] = purchaseStrip(purchases, TODAY).stripes;
  if (!stripe) throw new Error('No stripe');
  return stripe;
};
/** A month's stripe: older purchases than the crowd's make each stripe a month. */
const monthOf = (first: string, purchases: readonly Omit<Bought, 'on'>[] = [{}, {}, {}]) =>
  stripeOf([
    ...purchases.map((each, at) => bought({ on: `${first}-0${at + 5}`, ...each })),
    ...Array.from({ length: STRIPE_CROWD }, () => bought({ on: '2026-11-20' })),
  ]);
/** The stripe of December, the last of a strip by months. */
const decemberOf = (...purchases: readonly Bought[]) => {
  const crowd = Array.from({ length: STRIPE_CROWD }, () => bought({ on: '2026-11-20' }));
  const stripe = purchaseStrip([...crowd, ...purchases.map(bought)], TODAY).stripes.at(-1);
  if (!stripe) throw new Error('No stripe');
  return stripe;
};

const said = (lang: (typeof LANGUAGES)[number], stripe: ReturnType<typeof stripeOf>) => {
  const { t, format } = WORDS[lang];
  const { name, age, bought, aloud } = stripeText(t, format, stripe, TODAY);
  return [name, age, bought, aloud].map(plain);
};

describe('ageText', () => {
  it.each([
    ['2026-12-31', 'today', 'hoje'],
    ['2026-12-30', '1 day', '1 dia'],
    ['2026-12-29', '2 days', '2 dias'],
    ['2026-12-08', '23 days', '23 dias'],
    ['2026-11-30', '1 month', '1 mês'],
    ['2026-10-31', '2 months', '2 meses'],
    ['2026-01-20', '11 months', '11 meses'],
    ['2025-12-31', '1 year', '1 ano'],
    ['2025-11-20', '1 year, 1 month', '1 ano e 1 mês'],
    ['2025-10-20', '1 year, 2 months', '1 ano e 2 meses'],
    ['2024-12-31', '2 years', '2 anos'],
    ['2024-11-20', '2 years, 1 month', '2 anos e 1 mês'],
    ['2024-02-20', '2 years, 10 months', '2 anos e 10 meses'],
    ['2015-12-31', '11 years', '11 anos'],
  ])('says the age of a purchase of %s', (on, en, pt) => {
    const age = ageOn(date(on), TODAY);
    expect(LANGUAGES.map((lang) => ageText(WORDS[lang].t, age))).toEqual([en, pt]);
  });
});

describe('ageLineText', () => {
  const lineOf = (...days: readonly string[]) => {
    const line = ageLine(
      days.map((on) => bought({ on })),
      TODAY,
    );
    return LANGUAGES.map((lang) => ageLineText(WORDS[lang].t, WORDS[lang].format, line).map(plain));
  };

  it('says nothing of an empty strip', () => {
    expect(lineOf()).toEqual([[], []]);
  });
  it('speaks of one purchase as yours', () => {
    expect(lineOf('2024-02-20')).toEqual([
      ['Your purchase is 2 years, 10 months old.'],
      ['A tua compra tem 2 anos e 10 meses.'],
    ]);
    expect(lineOf('2026-12-31')).toEqual([['Your purchase is from today.'], ['A tua compra é de hoje.']]);
  });
  it('speaks of the oldest of several', () => {
    expect(lineOf('2026-12-08', '2026-12-31')).toEqual([
      ['The oldest purchase is 23 days old.'],
      ['A compra mais antiga tem 23 dias.'],
    ]);
    expect(lineOf('2026-12-31', '2026-12-31')).toEqual([
      ['All your purchases are from today.'],
      ['As tuas compras são todas de hoje.'],
    ]);
  });
  it('counts those of a year and more in a second sentence', () => {
    const [old, young] = [Array(15).fill('2024-02-20'), Array(12).fill('2026-12-08')];
    expect(lineOf(...old, ...young)).toEqual([
      ['The oldest purchase is 2 years, 10 months old.', '15 of the 27 are at least a year old.'],
      ['A compra mais antiga tem 2 anos e 10 meses.', '15 das 27 já fizeram um ano.'],
    ]);
  });
  it('groups a large count as every other number', () => {
    const grownOf = (grown: number, all: number) =>
      lineOf(...Array(grown).fill('2024-02-20'), ...Array(all - grown).fill('2026-12-08')).map(([, second]) => second);
    expect(grownOf(1200, 2300)).toEqual([
      '1,200 of the 2,300 are at least a year old.',
      '1200 das 2300 já fizeram um ano.',
    ]);
    expect(grownOf(6000, 10_000)).toEqual([
      '6,000 of the 10,000 are at least a year old.',
      '6000 das 10 000 já fizeram um ano.',
    ]);
  });
});

describe('keyText', () => {
  it('says what a stripe is', () => {
    expect(LANGUAGES.map((lang) => [false, true].map((monthly) => keyText(WORDS[lang].t, monthly)))).toEqual([
      [
        'A stripe for each purchase: wider for more money, deeper for longer held.',
        'A stripe for each month: wider for more money, deeper for longer held.',
      ],
      [
        'Uma risca por compra: mais dinheiro, mais larga; mais tempo, mais escura.',
        'Uma risca por mês: mais dinheiro, mais larga; mais tempo, mais escura.',
      ],
    ]);
  });
});

describe('stripeText', () => {
  it('says what was paid, and not what a sale left of it', () => {
    const stripe = stripeOf([bought({ on: '2024-02-13', paid: money('1500'), left: money('500') })]);
    expect(stripe.cost).toBe('500');
    expect(said('en', stripe)).toEqual([
      'Bitcoin, held for',
      '2 years, 10 months',
      'Bought 13 February 2024 for €1,500.00.',
      'Bitcoin, held for 2 years, 10 months. Bought 13 February 2024 for €1,500.00.',
    ]);
    expect(said('pt', stripe)).toEqual([
      'Bitcoin, contigo há',
      '2 anos e 10 meses',
      'Compra de 13 de fevereiro de 2024, por 1500,00 €.',
      'Bitcoin, contigo há 2 anos e 10 meses. Compra de 13 de fevereiro de 2024, por 1500,00 €.',
    ]);
  });
  it('ends after the day when nobody knows the amount', () => {
    const stripe = stripeOf([bought({ on: '2020-03-13', coin: ETH.id, paid: null })]);
    expect(said('en', stripe)).toEqual([
      'Ether, held for',
      '6 years, 9 months',
      'Bought 13 March 2020.',
      'Ether, held for 6 years, 9 months. Bought 13 March 2020.',
    ]);
    expect(said('pt', stripe)).toEqual([
      'Ether, contigo há',
      '6 anos e 9 meses',
      'Compra de 13 de março de 2020.',
      'Ether, contigo há 6 anos e 9 meses. Compra de 13 de março de 2020.',
    ]);
  });
  it('names a coin without a word of its own by its ticker', () => {
    const stripe = stripeOf([bought({ on: '2020-03-13', coin: 'LINK' as typeof BTC.id })]);
    expect(LANGUAGES.map((lang) => said(lang, stripe)[0])).toEqual(['LINK, held for', 'LINK, contigo há']);
  });
  it('says a purchase of today without an age', () => {
    const stripe = stripeOf([bought({ on: '2026-12-31', paid: money('1000') })]);
    const unknown = stripeOf([bought({ on: '2026-12-31', paid: null })]);
    expect(said('en', stripe)).toEqual([
      'Bitcoin, bought',
      'today',
      '31 December 2026, for €1,000.00.',
      'Bitcoin, bought today. 31 December 2026, for €1,000.00.',
    ]);
    expect(said('pt', stripe)).toEqual([
      'Bitcoin, contigo desde',
      'hoje',
      'Compra de 31 de dezembro de 2026, por 1000,00 €.',
      'Bitcoin, contigo desde hoje. Compra de 31 de dezembro de 2026, por 1000,00 €.',
    ]);
    expect(LANGUAGES.map((lang) => said(lang, unknown).slice(2))).toEqual([
      ['31 December 2026.', 'Bitcoin, bought today. 31 December 2026.'],
      ['Compra de 31 de dezembro de 2026.', 'Bitcoin, contigo desde hoje. Compra de 31 de dezembro de 2026.'],
    ]);
  });
  it('says a month whose purchases are all from today without a first one', () => {
    const stripe = decemberOf({ on: '2026-12-31' }, { on: '2026-12-31' }, { on: '2026-12-31' });
    const unknown = decemberOf({ on: '2026-12-31' }, { on: '2026-12-31', paid: null }, { on: '2026-12-31' });
    expect(said('en', stripe)).toEqual([
      'December 2026, all from',
      'today',
      '3 purchases, €300.00 in all.',
      'December 2026, all from today. 3 purchases, €300.00 in all.',
    ]);
    expect(said('pt', stripe)).toEqual([
      'Dezembro de 2026, todas de',
      'hoje',
      '3 compras, 300,00 € ao todo.',
      'Dezembro de 2026, todas de hoje. 3 compras, 300,00 € ao todo.',
    ]);
    expect(LANGUAGES.map((lang) => said(lang, unknown).slice(2))).toEqual([
      ['3 purchases.', 'December 2026, all from today. 3 purchases.'],
      ['3 compras.', 'Dezembro de 2026, todas de hoje. 3 compras.'],
    ]);
  });
  it('says a month by its first purchase when only the others are from today', () => {
    const stripe = decemberOf({ on: '2026-12-30' }, { on: '2026-12-31' }, { on: '2026-12-31' });
    expect(LANGUAGES.map((lang) => said(lang, stripe).slice(0, 2))).toEqual([
      ['December 2026, the first held for', '1 day'],
      ['Dezembro de 2026, a primeira contigo há', '1 dia'],
    ]);
  });
  it('says a month by its first purchase, and what was paid for all of them', () => {
    const stripe = monthOf('2024-03', [{}, { left: money('50') }, {}]);
    expect(stripe.cost).toBe('250');
    expect(said('en', stripe)).toEqual([
      'March 2024, the first held for',
      '2 years, 9 months',
      '3 purchases, €300.00 in all.',
      'March 2024, the first held for 2 years, 9 months. 3 purchases, €300.00 in all.',
    ]);
    expect(said('pt', stripe)).toEqual([
      'Março de 2024, a primeira contigo há',
      '2 anos e 9 meses',
      '3 compras, 300,00 € ao todo.',
      'Março de 2024, a primeira contigo há 2 anos e 9 meses. 3 compras, 300,00 € ao todo.',
    ]);
  });
  it('says a month without an amount when one is not known', () => {
    const stripe = monthOf('2024-03', [{}, { paid: null }]);
    expect(said('en', stripe).slice(2)).toEqual([
      '2 purchases.',
      'March 2024, the first held for 2 years, 9 months. 2 purchases.',
    ]);
    expect(said('pt', stripe).slice(2)).toEqual([
      '2 compras.',
      'Março de 2024, a primeira contigo há 2 anos e 9 meses. 2 compras.',
    ]);
  });
  it('says a month of several coins, and a month of one purchase as that purchase', () => {
    expect(said('en', monthOf('2024-03', [{}, { coin: ETH.id }]))[0]).toBe('March 2024, the first held for');
    expect(said('en', monthOf('2024-03', [{ coin: ETH.id }]))[0]).toBe('Ether, held for');
  });
  it('keeps a day and an amount on one line', () => {
    const stripe = stripeOf([bought({ on: '2024-02-13', paid: money('1500') })]);
    const lines = LANGUAGES.map((lang) => stripeText(WORDS[lang].t, WORDS[lang].format, stripe, TODAY).bought);
    expect(lines).toEqual([
      'Bought 13\u00a0February\u00a02024 for €1,500.00.',
      'Compra de 13\u00a0de\u00a0fevereiro\u00a0de\u00a02024, por 1500,00\u00a0€.',
    ]);
  });
});
