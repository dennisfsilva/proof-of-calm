// @vitest-environment jsdom
import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { SAMPLE_DAY, sampleFigures } from '@proofofcalm/app/lib/sample';
import { chartWords, dayStandingText, dayText } from '@proofofcalm/app/lib/worth';
import { defined, epochDay, heldOnDay, type Money, minus, percentage } from '@proofofcalm/core';
import { DatasetSchema } from '@proofofcalm/data';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import { sampleCloses } from '../../../scripts/sample-closes';
import { dayStanding } from '../islands/day-standing';
import { readChartData } from '../islands/landing-charts';
import { ChartData, chartDays, samplePurchasesOf } from './chart-data';

// What the page gives its script about a chart (docs/UX.md §3). Every figure the script says, and every place it draws,
// is compared with the app's own functions, point by point, and for the ranges that the page does not offer yet too.

// Not `loadSiteData`, whose guides do not load in a document.
const files = sampleCloses();
const closes = { BTC: DatasetSchema.parse(files.BTC).days, ETH: DatasetSchema.parse(files.ETH).days };

const SAMPLES = (['threeYears', 'elevenYears'] as const).map((name) => {
  const { day, ranges } = sampleFigures(name, SAMPLE_DAY[name], closes);
  return { name, day, ranges, purchases: samplePurchasesOf(name) };
});
const html = (sample: (typeof SAMPLES)[number], language: PageLanguage, ranges = sample.ranges) =>
  renderToStaticMarkup(
    createElement(ChartData, {
      days: chartDays(ranges, sample.purchases),
      ranges,
      today: sample.day,
      language,
    }),
  );
function read(markup: string) {
  document.body.innerHTML = markup;
  const data = document.querySelector<HTMLTemplateElement>('template[data-chart]');
  if (!data) throw new Error('no data');
  return readChartData(data);
}
/** The drawn height of the chart on a wide page, in px. */
const HEIGHT = 252;

describe.each(SAMPLES)('the data of the chart of $name', (sample) => {
  const { ranges, purchases, day: today } = sample;

  it.each(['en', 'pt-PT'] as const)('says every point as the app does, in %s', (language) => {
    const locales = localesFor(language, null);
    const [t, format] = [appTranslator('worth', language), createFormatters(locales.numbers, locales.ui)];
    const charts = read(html(sample, language));
    expect(charts).toHaveLength(ranges.length);
    for (const [place, { view, drawing, range }] of ranges.entries()) {
      const chart = charts[place];
      expect(chart?.words).toEqual(chartWords(t, format, drawing, range === 'all' ? view.from : null));
      for (const [index, point] of view.points.entries()) {
        const { date, against } = point;
        const difference = minus(point.value, against);
        const counts = heldOnDay(purchases, date);
        const text = dayStandingText(t, format, {
          ...{ ...point, ...counts, difference },
          percent: percentage(difference, against),
        });
        const said = chart?.said(index);
        const line = (name: string) => said?.sentence.querySelector(`[data-line="${name}"]`);
        // A date here breaks at its spaces where a line cannot hold it, and only there (`sentence`).
        expect(line('above')?.textContent).toBe(text?.above.replaceAll('\u00a0', ' '));
        expect(line('worth')?.textContent).toBe(text?.worth);
        expect(line('below')?.textContent).toBe(Object.values(text?.below ?? {}).join(''));
        expect(line('below')?.querySelector('b')?.textContent).toBe(text?.below.bold);
        const aloud = [chart?.say(index), dayText(t, format, point).spoken];
        expect(new Set(aloud.map((words) => words?.replaceAll('\u00a0', ' '))).size).toBe(1);
        expect(chart?.day(index)).toBe(String(epochDay(date)));
      }
    }
  });

  it('draws what the core draws', () => {
    const charts = read(html(sample, 'en'));
    for (const [place, { drawing }] of ranges.entries()) {
      const { points, bands, steps, ...axis } = drawing.shape;
      const shape = charts[place]?.shape;
      expect(shape).toMatchObject(axis);
      expect(shape?.points.map(({ day }) => day)).toEqual(points.map(({ day }) => day));
      expect(shape?.steps.map(({ day }) => day)).toEqual(steps.map(({ day }) => day));
      expect(shape?.bands.map(({ years }) => years)).toEqual(bands.map(({ years }) => years));
      const far = (ours: number | undefined, core: number) => Math.abs((ours ?? Number.NaN) - core) * HEIGHT;
      const most = (distances: readonly number[]) => Math.max(...distances);
      expect(most(points.map(({ value }, at) => far(shape?.points[at]?.value, value)))).toBeLessThan(0.001);
      expect(most(steps.map(({ against }, at) => far(shape?.steps[at]?.against, against)))).toBeLessThan(0.001);
      // The bands stand on each other, so what counts is where each ends.
      const [under, underCore] = [points.map(() => 0), points.map(() => 0)];
      for (const [band, { values }] of bands.entries())
        for (const [at, value] of values.entries()) {
          under[at] = (under[at] ?? 0) + (shape?.bands[band]?.values[at] ?? Number.NaN);
          underCore[at] = (underCore[at] ?? 0) + value;
          expect(far(under[at], underCore[at] ?? 0)).toBeLessThan(0.25);
        }
    }
  });

  it('holds each to the core’s own comparison', () => {
    const cents = (amount: Money) => Math.round(Number(amount) * 100);
    for (const { value, against } of ranges.flatMap(({ view }) => view.points)) {
      const difference = minus(value, against);
      const ours = dayStanding(cents(value), cents(against));
      expect(ours.percent).toBe(Number(percentage(difference, against)));
      expect(ours.difference).toBe(Math.abs(cents(difference)));
    }
  });

  it('is in a template, which shows nothing, with no script and no style', () => {
    const markup = html(sample, 'en');
    expect(markup).toMatch(/^<template data-chart="\[.*<\/template>$/s);
    expect(markup).not.toMatch(/<script|\sstyle=/);
  });

  it('is not built for a day on which nothing was invested, or none of several purchases is left', () => {
    const all = defined(ranges[0], 'range');
    const first = { ...all.view.points[0], against: '0' } as (typeof all.view.points)[number];
    const empty = { ...all, view: { ...all.view, points: [first] } };
    expect(() => chartDays([empty], purchases)).toThrow(/nothing was invested/);
    expect(() => chartDays([all], [])).toThrow(/no words/);
  });

  it('is counted to one day', () => {
    expect(read(html(sample, 'en'))[0]?.shape.to).toBe(epochDay(today));
  });
});
