import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { date } from '../../test/builders';
import { ageOn, fullYears, leapYearBefore } from './age';
import { addDays, addMonthsClamped, addYearsClamped, dateParts, daysBetween, epochDay, fromEpochDay } from './calendar';

const anyDate = fc
  .integer({ min: epochDay(date('1990-01-01')), max: epochDay(date('2110-12-31')) })
  .map((day) => fromEpochDay(day));
const pair = fc
  .tuple(anyDate, fc.integer({ min: 0, max: 15_000 }))
  .map(([from, held]) => ({ from, on: addDays(from, held) }));

describe('ages (docs/DOMAIN.md §8)', () => {
  it('the full years are the most that fit, and months and days make up the rest', () => {
    fc.assert(
      fc.property(pair, ({ from, on }) => {
        const age = ageOn(from, on);
        expect(addYearsClamped(from, age.years) <= on).toBe(true);
        expect(on < addYearsClamped(from, age.years + 1)).toBe(true);
        expect(age.months).toBeGreaterThanOrEqual(0);
        expect(age.months).toBeLessThanOrEqual(11);
        expect(age.days).toBeGreaterThanOrEqual(0);
        expect(age.days).toBeLessThanOrEqual(30);
        expect(addDays(addMonthsClamped(from, age.years * 12 + age.months), age.days)).toBe(on);
        expect(addDays(addYearsClamped(from, age.years), age.sinceYear)).toBe(on);
        expect(age.total).toBe(daysBetween(from, on));
      }),
    );
  });

  it('an age never falls from one day to the next', () => {
    const order = ({ years, months, days }: ReturnType<typeof ageOn>) => (years * 12 + months) * 31 + days;
    fc.assert(
      fc.property(pair, ({ from, on }) => {
        expect(order(ageOn(from, addDays(on, 1)))).toBeGreaterThan(order(ageOn(from, on)));
      }),
    );
  });

  it('there are as many full years as the age has, each the first day of its age', () => {
    fc.assert(
      fc.property(pair, ({ from, on }) => {
        const years = fullYears(from, on);
        expect(years.map((each) => each.years)).toEqual(years.map((_, index) => index + 1));
        expect(years).toHaveLength(ageOn(from, on).years);
        for (const each of years) {
          expect(ageOn(from, each.date)).toMatchObject({ years: each.years, sinceYear: 0 });
          expect(ageOn(from, addDays(each.date, -1)).years).toBe(each.years - 1);
        }
      }),
    );
  });

  it('365 days end the day before a full year exactly when the leap year named has its 29 February between them', () => {
    fc.assert(
      fc.property(anyDate, (acquired) => {
        const year = leapYearBefore(acquired, 365);
        const { year: bought } = dateParts(acquired);
        const between = [bought, bought + 1].filter((each) => {
          const last = addDays(date(`${each}-03-01`), -1);
          return dateParts(last).day === 29 && acquired < last && last < addYearsClamped(acquired, 1);
        });
        expect(year === null ? [] : [year]).toEqual(between);
        expect(daysBetween(addDays(acquired, 365), addYearsClamped(acquired, 1))).toBe(between.length);
      }),
    );
  });
});
