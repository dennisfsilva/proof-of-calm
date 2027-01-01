import { type CalendarDate, defined, firstWeeks } from '@proofofcalm/core';
import { BTC, date, ETH, money } from '@proofofcalm/core/testing';
import { describe, expect, it } from 'vitest';
import { SAMPLE_DAY, samplePurchases } from '../sample';
import { type CalendarPurchase, calendarWords, weeksText } from '.';
import { LANGUAGES, WORDS } from './words.testing';

describe('weeksText', () => {
  const said = (first: string, today: string) =>
    LANGUAGES.map((lang) => weeksText(WORDS[lang].t, WORDS[lang].format, date(first), date(today)));

  it('names two months of one year, and the year once', () => {
    expect(said('2026-01-14', '2026-02-06')).toEqual([
      'January and February\u00a02026',
      'Janeiro e fevereiro\u00a0de\u00a02026',
    ]);
  });
  it('names both years across the end of one', () => {
    expect(said('2026-12-08', '2027-01-03')).toEqual([
      'December\u00a02026 and January\u00a02027',
      'Dezembro\u00a0de\u00a02026 e janeiro\u00a0de\u00a02027',
    ]);
  });
  it('names one month', () => {
    expect(said('2026-12-08', '2026-12-31')).toEqual(['December\u00a02026', 'Dezembro\u00a0de\u00a02026']);
  });
  it('counts a first purchase after today as one of today, as the calendar does', () => {
    expect(said('2027-01-02', '2026-12-31')).toEqual(['December\u00a02026', 'Dezembro\u00a0de\u00a02026']);
  });
});

describe('calendarWords', () => {
  const calendar = (first: CalendarDate, today: CalendarDate, purchases: readonly CalendarPurchase[]) => {
    const weeks = defined(firstWeeks(first, today) ?? undefined, 'first month');
    return LANGUAGES.map((lang) => calendarWords(WORDS[lang].t, WORDS[lang].format, weeks, purchases));
  };
  type Calendar = ReturnType<typeof calendarWords>;
  const days = ({ weeks }: Calendar) => weeks.flat().flatMap((day) => day ?? []);
  /** The days that a screen reader hears. */
  const aloud = (words: Calendar) => days(words).flatMap(({ name }) => name?.(false) ?? []);

  const today = SAMPLE_DAY.weeks;
  const sample = samplePurchases('weeks', today).strip.stripes.map(
    ({ date, coin, paid }): CalendarPurchase => ({
      date,
      coin: defined(coin ?? undefined, 'coin'),
      paid: defined(paid ?? undefined, 'amount'),
    }),
  );
  const words = calendar(defined(sample[0], 'purchase').date, today, sample);

  it('names the weekdays by a letter', () => {
    expect(words.map(({ weekdays }) => weekdays.join(' '))).toEqual(['M T W T F S S', 'S T Q Q S S D']);
  });
  it('says each purchase on its day, and the day the sample stands on by name, never as today', () => {
    expect(words.map(aloud)).toEqual([
      [
        '14\u00a0January: €50.00 of Bitcoin',
        '20\u00a0January: €25.00 of Ether',
        '28\u00a0January: €50.00 of Bitcoin',
        '6\u00a0February, the day of this sample',
      ],
      [
        '14\u00a0de\u00a0janeiro: 50,00\u00a0€ de Bitcoin',
        '20\u00a0de\u00a0janeiro: 25,00\u00a0€ de Ether',
        '28\u00a0de\u00a0janeiro: 50,00\u00a0€ de Bitcoin',
        '6\u00a0de\u00a0fevereiro, o dia deste exemplo',
      ],
    ]);
  });
  it('keeps the weeks of the core, with its months, the marked day and the days after it', () => {
    const [english, portuguese] = words;
    if (!english || !portuguese) throw new Error('No words');
    expect(english.weeks.map((week) => week.length)).toEqual([7, 7, 7, 7]);
    const months = (each: Calendar) =>
      days(each).flatMap(({ date, month }) => (month === undefined ? [] : [[date, month]]));
    expect(months(english)).toEqual([
      ['2026-01-12', 'Jan'],
      ['2026-02-01', 'Feb'],
    ]);
    expect(months(portuguese).map(([, month]) => month)).toEqual(['jan.', 'fev.']);
    const dates = (key: 'today' | 'later' | 'bought') => days(english).flatMap((day) => (day[key] ? [day.date] : []));
    expect(dates('today')).toEqual(['2026-02-06']);
    expect(dates('later')).toEqual(['2026-02-07', '2026-02-08']);
    expect(dates('bought')).toEqual(['2026-01-14', '2026-01-20', '2026-01-28']);
    expect(days(english).filter(({ href }) => href !== undefined)).toEqual([]);
  });
  it('says several purchases of one day in their order, on the marked day as well', () => {
    const on = date('2026-12-08');
    const two = [
      { date: on, coin: BTC.id, paid: money('100') },
      { date: on, coin: ETH.id, paid: money('49.5') },
    ];
    expect(calendar(on, on, two).map(aloud)).toEqual([
      ['8\u00a0December, the day of this sample: €100.00 of Bitcoin, €49.50 of Ether'],
      ['8\u00a0de\u00a0dezembro, o dia deste exemplo: 100,00\u00a0€ de Bitcoin, 49,50\u00a0€ de Ether'],
    ]);
  });
  it('leaves the days of another month empty while all is one month', () => {
    const on = date('2026-12-01');
    const [english] = calendar(on, on, []);
    expect(english?.weeks[0]?.map((day) => day?.day ?? null)).toEqual([null, 1, 2, 3, 4, 5, 6]);
  });
});
