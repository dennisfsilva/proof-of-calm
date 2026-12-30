import { describe, expect, it } from 'vitest';
import type { Shape } from './shape';
import { randomWorths } from './worth.testing';
import type { WorthShape } from './worth-layout';
import { WORTH_SERVER_FRAME, type WorthFrame, worthBox, worthPicture } from './worth-shapes';

const frame = (width: number, height: number, text = 1): WorthFrame => ({
  ...WORTH_SERVER_FRAME,
  width,
  height,
  text,
  measured: true,
});

/** Two bands over three points, and a step line of two steps. */
const TWO: WorthShape = {
  from: 0,
  to: 10,
  top: 100,
  points: [
    { day: 0, value: 50 },
    { day: 5, value: 80 },
    { day: 10, value: 70 },
  ],
  bands: [
    { years: 13, values: [50, 60, 40] },
    { years: 0, values: [0, 20, 30] },
  ],
  steps: [
    { day: 0, against: 50 },
    { day: 5, against: 70 },
  ],
};
const EMPTY: WorthShape = { ...TWO, points: [], bands: [], steps: [] };

const paths = (shapes: readonly Shape[]) => shapes.map(({ attrs }) => attrs.d);
const classes = (shapes: readonly Shape[]) => shapes.map(({ attrs }) => String(attrs.class));

describe('worthBox', () => {
  it('keeps 40 px above and 27 below, and both grow with the text', () => {
    expect(worthBox(frame(390, 206))).toEqual({ end: 390, height: 206, above: 40, below: 27 });
    expect(worthBox(frame(390, 412, 2))).toEqual({ end: 390, height: 412, above: 80, below: 54 });
  });
});

describe('worthPicture', () => {
  it('lays grid, bands, seams and the ground of the line on each other, then the line and the floor', () => {
    const { under, line, layout } = worthPicture(TWO, frame(100, 167), [0.5, 1]);
    expect(paths(under)).toEqual([
      'M0 90H100M0 40H100',
      ...layout.bands.map(({ path }) => path),
      layout.seams.join(''),
      layout.steps,
    ]);
    expect(paths(line)).toEqual([layout.steps, 'M0 140H100']);
    expect(under).toHaveLength(5);
  });

  it('has the axis, half of it and the floor of the server’s picture where they were worked out', () => {
    const { under, line } = worthPicture(EMPTY, WORTH_SERVER_FRAME, [0.5, 1]);
    expect(paths([...under, ...line])).toEqual(['M0 109.5H320M0 40H320', 'M0 179H320']);
  });

  it('gives each band the shade of its age, and the line a wider ground', () => {
    const { under, line } = worthPicture(TWO, frame(100, 167), [1]);
    const [grid, older, younger, seams, ground] = classes(under);
    expect(grid).toMatch(/stroke-line /);
    expect([older, younger]).toEqual(['fill-age-11', 'fill-age-0']);
    expect(seams).toMatch(/stroke-background .*stroke-1/);
    expect(ground).toMatch(/stroke-background .*stroke-\[5\.5px\]/);
    expect(classes(line)[0]).toMatch(/stroke-ink .*stroke-\[2\.2px\]/);
    expect(classes(line)[1]).toMatch(/stroke-ink .*stroke-1/);
  });

  it('leaves out what has nothing to draw', () => {
    const { under, line } = worthPicture(EMPTY, frame(100, 167), []);
    expect(under).toEqual([]);
    expect(paths(line)).toEqual(['M0 140H100']);
  });

  it('runs the line on where no day has a value', () => {
    const { under, line } = worthPicture({ ...TWO, points: [], bands: [] }, frame(100, 167), []);
    expect(paths(under)).toEqual(['M0 90H50V70H100']);
    expect(line).toHaveLength(2);
  });

  it('writes no amount and no name that React refuses into an attribute', () => {
    const shape: WorthShape = {
      ...TWO,
      top: 987_654,
      points: [{ day: 10, value: 654_321.09 }],
      bands: [{ years: 0, values: [654_321.09] }],
      steps: [{ day: 10, against: 543_219.87 }],
    };
    const { under, line } = worthPicture(shape, WORTH_SERVER_FRAME, [0.5, 1]);
    const written = [...under, ...line].map(({ attrs }) => attrs);
    expect(JSON.stringify(written)).not.toMatch(/987|654|321|543|219/);
    expect(written.flatMap(Object.keys).filter((name) => name.includes('-'))).toEqual([]);
  });

  it('writes only numbers, at any width, height and text', () => {
    randomWorths(200).forEach(({ shape, box }, index) => {
      const text = 1 + (index % 3) / 2;
      const { under, line } = worthPicture(shape, frame(box.end, 150 * text + (index % 100), text), [0.5, 1]);
      const all = paths([...under, ...line]).join('');
      expect(all).toMatch(/^[MLHVZ\d. ]+$/);
      expect(line).toHaveLength(2);
    });
  });
});
