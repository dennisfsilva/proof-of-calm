import { describe, expect, it } from 'vitest';
import { date, money } from '../../test/builders';
import type { AgeBand } from './worth-bands';
import type { WorthDay } from './worth-days';
import { worthDrawing } from './worth-drawing';
import type { WorthView } from './worth-view';

const TODAY = date('2026-01-08');

const day = (on: string, value: string, against: string): WorthDay => ({
  date: date(on),
  value: money(value),
  against: money(against),
  difference: null,
  moved: false,
});
const step = (on: string, against: string) => ({ date: date(on), against: money(against) });
const viewOf = (points: readonly WorthDay[], changes: Partial<WorthView> = {}): WorthView => ({
  from: points[0]?.date ?? TODAY,
  pace: 'day',
  points,
  highest: null,
  steps: [],
  ...changes,
});

describe('worthDrawing (docs/DOMAIN.md §3.20)', () => {
  const top = day('2026-01-05', '80', '40');
  const points = [day('2026-01-01', '50', '40'), top, day('2026-01-08', '60', '70')];
  const view = viewOf(points, { highest: top, steps: [step('2026-01-01', '40'), step('2026-01-08', '70')] });

  it('gives every amount as a part of the axis and every date as a day', () => {
    const bands: AgeBand[] = [
      { years: 1, values: [money('50'), money('33.33'), money('0')] },
      { years: 0, values: [money('0'), money('46.67'), money('60')] },
    ];
    expect(worthDrawing(view, bands, TODAY, 2)).toEqual({
      shape: {
        from: 20454,
        to: 20461,
        top: 1,
        points: [
          { day: 20454, value: 0.5 },
          { day: 20458, value: 0.8 },
          { day: 20461, value: 0.6 },
        ],
        bands: [
          { years: 1, values: [0.5, 0.3333, 0] },
          { years: 0, values: [0, 0.4667, 0.6] },
        ],
        steps: [
          { day: 20454, against: 0.4 },
          { day: 20461, against: 0.7 },
        ],
      },
      lines: [
        { at: 0.5, amount: '50' },
        { at: 1, amount: '100' },
      ],
      highest: { at: 1, date: '2026-01-05' },
      dates: {
        kind: 'day',
        all: [7, 6, 5, 4, 3, 2, 1, 0].map((place) => ({ date: `2026-01-0${8 - place}`, place, day: 20461 - place })),
        steps: [1, 2, 3, 4, 5, 6, 7, 8],
      },
    });
  });

  it('has room for what had been paid when that is above every value', () => {
    const paid = { ...view, steps: [step('2026-01-01', '40'), step('2026-01-03', '100.01'), step('2026-01-08', '70')] };
    expect(worthDrawing(paid, [], TODAY, 2)?.lines).toEqual([
      { at: 0.5, amount: '100' },
      { at: 1, amount: '200' },
    ]);
  });

  it('rounds a part to six places, a tie to the even one', () => {
    const parts = (value: string) => {
      const only = day('2026-01-05', value, '0');
      const drawing = worthDrawing(
        viewOf([only], { highest: only, steps: [step('2026-01-05', '20000')] }),
        [],
        TODAY,
        1,
      );
      return drawing?.shape.points.map((point) => point.value);
    };
    expect([parts('0.01'), parts('0.03'), parts('6666.67')]).toEqual([[0], [0.000002], [0.333334]]);
  });

  it('puts a record that begins today at the right edge', () => {
    const only = day('2026-01-08', '50', '50');
    const drawing = worthDrawing(viewOf([only], { highest: only, steps: [step('2026-01-08', '50')] }), [], TODAY, 2);
    expect(drawing?.shape).toMatchObject({ from: 20460, to: 20461, points: [{ day: 20461, value: 1 }] });
    expect(drawing?.dates.all).toEqual([{ date: '2026-01-08', place: 0, day: 20461 }]);
  });

  it('keeps an axis when nothing was worth anything', () => {
    const drawing = worthDrawing(
      viewOf([day('2026-01-01', '0', '0')], { steps: [step('2026-01-01', '0')] }),
      [],
      TODAY,
      4,
    );
    expect(drawing).toMatchObject({ lines: [{ at: 1, amount: '1' }], highest: null });
    expect(drawing?.shape.points).toEqual([{ day: 20454, value: 0 }]);
  });

  it('is null without a point', () => {
    expect(worthDrawing(viewOf([], { steps: [step('2026-01-01', '40')] }), [], TODAY, 2)).toBeNull();
  });
});
