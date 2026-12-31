import { readFileSync } from 'node:fs';
import type { CalendarDate } from '@proofofcalm/core';
import { DatasetSchema, type ReferenceDay } from '@proofofcalm/data';
import { describe, expect, it } from 'vitest';
import {
  HARD_DAY,
  HARD_DAYS,
  SAMPLE_DAY,
  type SampleCloses,
  type SampleFigures,
  type SampleName,
  sampleFigures,
  samplePurchases,
} from '.';

// The figures of the samples from the closes this repository publishes. The pages say them in words ("a third under"), so
// a corrected close turns this file red before it can move a sentence. Turbo runs it again when packages/data changes.

const published = (coin: string): readonly ReferenceDay[] =>
  DatasetSchema.parse(
    JSON.parse(readFileSync(new URL(`../../../../data/prices/${coin}-EUR.json`, import.meta.url), 'utf8')),
  ).days;
const CLOSES: SampleCloses = { BTC: published('BTC'), ETH: published('ETH') };

const said = ({ bought, invested, worth, line, credit, closeOf }: SampleFigures) => ({
  closeOf,
  bought,
  held: line.kind === 'none' ? 0 : line.count,
  oldest: line.kind === 'aged' ? [line.oldest.years, line.oldest.months, line.oldest.days] : null,
  aYearOld: line.kind === 'aged' ? line.aYearOld : null,
  invested,
  value: worth.value,
  difference: worth.difference,
  percent: worth.percent,
  credit,
});
const highestOf = ({ ranges }: SampleFigures) =>
  Object.fromEntries(ranges.map(({ range, view }) => [range, view.highest?.date]));

const { approved, standIn } = HARD_DAYS;
const figures = {
  weeks: sampleFigures('weeks', SAMPLE_DAY.weeks, CLOSES),
  threeApproved: sampleFigures('threeYears', approved, CLOSES),
  threeStandIn: sampleFigures('threeYears', standIn, CLOSES),
  elevenApproved: sampleFigures('elevenYears', approved, CLOSES),
  elevenStandIn: sampleFigures('elevenYears', standIn, CLOSES),
};
const EVERY = Object.entries(figures);

describe('the days', () => {
  it('shows the weeks on their own day and the two others on the hard day', () => {
    expect(HARD_DAYS).toEqual({ approved: '2026-12-06', standIn: '2026-11-21' });
    expect(Object.values(HARD_DAYS)).toContain(HARD_DAY);
    expect(SAMPLE_DAY).toEqual({ weeks: '2026-02-06', threeYears: HARD_DAY, elevenYears: HARD_DAY });
  });
});

describe('sampleFigures', () => {
  it('gives the weeks: 23 days in and a third under', () => {
    expect(said(figures.weeks)).toEqual({
      closeOf: '2026-02-05',
      bought: 3,
      held: 3,
      oldest: [0, 0, 23],
      aYearOld: null,
      invested: '125',
      value: '83.37',
      difference: '-41.63',
      percent: '-33.304',
      credit: 'kraken',
    });
  });

  it('gives the three years on 6 December 2026: a third under', () => {
    expect(said(figures.threeApproved)).toEqual({
      closeOf: '2026-12-05',
      bought: 27,
      held: 27,
      oldest: [2, 11, 3],
      aYearOld: 15,
      invested: '6195.14',
      value: '4131.74',
      difference: '-2063.4',
      percent: '-33.3068',
      credit: 'mixed',
    });
  });

  it('gives the three years on 21 November 2026: 11 % under', () => {
    expect(said(figures.threeStandIn)).toEqual({
      closeOf: '2026-11-20',
      bought: 27,
      held: 27,
      oldest: [2, 10, 18],
      aYearOld: 15,
      invested: '6195.14',
      value: '5508.21',
      difference: '-686.93',
      percent: '-11.0882',
      credit: 'kraken',
    });
  });

  it('gives the eleven years on 6 December 2026: 182 held of 205', () => {
    expect(said(figures.elevenApproved)).toEqual({
      closeOf: '2026-12-05',
      bought: 205,
      held: 182,
      oldest: [11, 0, 13],
      aYearOld: 170,
      invested: '16522.92',
      value: '137485.49',
      difference: '120962.57',
      percent: '732.0895',
      credit: 'mixed',
    });
  });

  it('gives the eleven years on 21 November 2026: almost eleven years in', () => {
    expect(said(figures.elevenStandIn)).toEqual({
      closeOf: '2026-11-20',
      bought: 205,
      held: 182,
      oldest: [10, 11, 29],
      aYearOld: 170,
      invested: '16522.92',
      value: '180655.84',
      difference: '164132.92',
      percent: '993.3651',
      credit: 'kraken',
    });
  });

  it.each(EVERY)('draws a stripe for each purchase held, and leaves no coin without a price: %s', (_, sample) => {
    expect(sample.strip.monthly).toBe(false);
    expect(sample.strip.stripes).toHaveLength(said(sample).held);
    expect(sample.worth.missing).toEqual([]);
  });

  it('says what was paid for the three purchases sold in part, beside the cost of what is left', () => {
    const differ = ({ strip }: SampleFigures) =>
      strip.stripes
        .filter(({ paid, cost }) => paid !== cost)
        .map(({ date, coin, paid, cost }) => [date, coin, paid, cost]);
    const three = [['2024-01-03', 'ETH', '500', '195.14']];
    const eleven = [
      ['2017-12-08', 'BTC', '1500', '1237.5'],
      ['2018-12-01', 'ETH', '25', '10.42'],
    ];
    expect(Object.fromEntries(EVERY.map(([key, sample]) => [key, differ(sample)]))).toEqual({
      weeks: [],
      threeApproved: three,
      threeStandIn: three,
      elevenApproved: eleven,
      elevenStandIn: eleven,
    });
  });

  it('has the calendar of the first weeks for the weeks alone, and no range beside it', () => {
    expect(EVERY.filter(([, { weeks }]) => weeks !== null).map(([key]) => key)).toEqual(['weeks']);
    expect(figures.weeks.weeks?.until).toBe('2026-02-14');
    expect(figures.weeks.weeks?.weeks).toHaveLength(4);
    expect(figures.weeks.ranges).toEqual([]);
  });

  it('offers All, 1Y, 6M and 1M for three years, and 5Y and 3Y as well for eleven, with the highest day of each', () => {
    const three = { all: '2025-08-13', '1y': '2026-10-04', '6m': '2026-10-04' };
    expect(highestOf(figures.threeApproved)).toEqual({ ...three, '1m': '2026-11-07' });
    expect(highestOf(figures.threeStandIn)).toEqual({ ...three, '1m': '2026-10-21' });
    const top = '2025-10-06';
    const eleven = { all: top, '5y': top, '3y': top, '1y': '2026-01-14', '6m': '2026-10-04' };
    expect(highestOf(figures.elevenApproved)).toEqual({ ...eleven, '1m': '2026-11-07' });
    expect(highestOf(figures.elevenStandIn)).toEqual({ ...eleven, '1m': '2026-10-21' });
  });

  it.each(EVERY)('ends every range at the figures beside it: %s', (_, { day, worth, invested, ranges }) => {
    for (const { view, drawing } of ranges) {
      expect(view.points.at(-1)).toMatchObject({ date: day, value: worth.value, against: invested });
      expect(drawing.shape.points).toHaveLength(view.points.length);
      expect(drawing.lines.length).toBeLessThanOrEqual(2);
    }
  });

  it('credits the two exchanges when no close is of one alone', () => {
    const both = (days: readonly ReferenceDay[]) =>
      days.map(({ date, close }) => ({ date, close, sources: 2 }) as const);
    const closes = { BTC: both(CLOSES.BTC), ETH: both(CLOSES.ETH) };
    expect(sampleFigures('weeks', SAMPLE_DAY.weeks, closes).credit).toBe('both');
  });

  it('refuses a day whose close is missing, and names the coin and the day', () => {
    const without = { ...CLOSES, ETH: CLOSES.ETH.filter(({ date }) => date !== '2026-11-20') };
    expect(() => sampleFigures('threeYears', standIn, without)).toThrow('No ETH close of 2026-11-20');
    expect(() => sampleFigures('threeYears', standIn, { ...CLOSES, BTC: [] })).toThrow('No BTC close of 2026-11-20');
  });
});

describe('samplePurchases', () => {
  it.each<[SampleName, CalendarDate, SampleFigures]>([
    ['weeks', SAMPLE_DAY.weeks, figures.weeks],
    ['threeYears', approved, figures.threeApproved],
    ['elevenYears', approved, figures.elevenApproved],
  ])('gives the strip and the line of %s without a price', (name, today, { strip, line }) => {
    expect(samplePurchases(name, today)).toEqual({ strip, line });
  });

  it('ages with the day of the build', () => {
    const { line } = samplePurchases('elevenYears', '2027-11-23' as CalendarDate);
    expect(line).toMatchObject({ count: 182, oldest: { years: 12, months: 0, days: 0 } });
  });
});
