import { describe, expect, it } from 'vitest';
import { type BandAge, band, exactYears, type Notch, ruler } from './band-geometry';

const age = (years: number, sinceYear = 0): BandAge => ({ years, sinceYear });
const alone = (own: BandAge) => band(own, exactYears(own));
const places = (notches: readonly Notch[]) => notches.map(({ at }) => at);
const near = (...at: number[]) => at.map((place) => expect.closeTo(place, 3));

describe('band', () => {
  it('fills its place for the oldest purchase, with a notch at each full year', () => {
    const { length, notches } = alone(age(2, 334));
    expect(length).toBe(1);
    expect(notches.map(({ year }) => year)).toEqual([1, 2]);
    expect(places(notches)).toEqual(near(0.343, 0.686));
  });

  it('has no notch before the first full year', () => {
    expect(alone(age(0, 7))).toEqual({ length: 1, notches: [] });
  });

  it('is as long as its share of the oldest, and its notches stand where the others have theirs', () => {
    expect(band(age(1, 40), 4)).toEqual({
      length: (1 + 40 / 365.25) / 4,
      notches: [{ year: 1, at: 0.25, deep: 'year' }],
    });
  });

  it('leaves out a notch that would stand on its end', () => {
    expect(alone(age(1))).toEqual({ length: 1, notches: [] });
    expect(band(age(1), 4)).toEqual({ length: 0.25, notches: [] });
    // One pixel of 84 is 1.2 %: with a longest of four years, 17 days are less and 18 are more.
    expect(band(age(1, 17), 4).notches).toEqual([]);
    expect(band(age(1, 18), 4).notches).toHaveLength(1);
  });

  it('has no length while every purchase is from today', () => {
    expect(alone(age(0))).toEqual({ length: 0, notches: [] });
  });
});

describe('ruler', () => {
  it('ends today', () => {
    expect(places(ruler(age(2, 334)))).toEqual(near(0.343, 0.686));
    expect(ruler(age(0, 7))).toEqual([]);
  });

  it('keeps the newest notch off its edge', () => {
    expect(ruler(age(1))).toEqual([{ year: 1, at: 0.9375, deep: 'year' }]);
    expect(places(ruler(age(5)))).toEqual(near(0.1875, 0.375, 0.5625, 0.75, 0.9375));
  });

  it('cuts deeper at five and at ten', () => {
    const deeper = (own: BandAge) => ruler(own).filter(({ deep }) => deep !== 'year');
    expect(ruler(age(11))).toHaveLength(11);
    expect(deeper(age(11)).map(({ year, deep }) => [year, deep])).toEqual([
      [5, 'five'],
      [10, 'ten'],
    ]);
    expect(ruler(age(17))).toHaveLength(17);
    expect(deeper(age(17)).map(({ year, deep }) => [year, deep])).toEqual([
      [5, 'five'],
      [10, 'ten'],
      [15, 'five'],
    ]);
  });
});
