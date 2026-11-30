import { describe, expect, it } from 'vitest';
import { clamp, labelLines, nearestIndex, percent } from './chart-geometry';

describe('clamp', () => {
  it('keeps a value inside the plot and leaves one inside alone', () => {
    expect(clamp(-30, 0, 100)).toBe(0);
    expect(clamp(130, 0, 100)).toBe(100);
    expect(clamp(42.5, 0, 100)).toBe(42.5);
  });
});

describe('nearestIndex', () => {
  const xs = [0, 10, 20, 30];

  it('finds the point nearest to the pointer, whichever side it is on', () => {
    expect(nearestIndex(xs, 14)).toBe(1);
    expect(nearestIndex(xs, 16)).toBe(2);
    expect(nearestIndex(xs, 20)).toBe(2);
  });

  it('gives a tie to the earlier point', () => {
    expect(nearestIndex(xs, 15)).toBe(1);
  });

  it('snaps to the ends beyond them', () => {
    expect(nearestIndex(xs, -5)).toBe(0);
    expect(nearestIndex(xs, 45)).toBe(3);
  });

  it('handles one point and none', () => {
    expect(nearestIndex([7], 100)).toBe(0);
    expect(nearestIndex([], 3)).toBe(-1);
  });

  it('agrees with a linear search on any ascending series', () => {
    const series = Array.from({ length: 41 }, (_, index) => index * 2.5 + (index % 3) * 0.4);
    for (let target = -3; target <= 105; target += 0.7) {
      const distances = series.map((x) => Math.abs(x - target));
      expect(nearestIndex(series, target)).toBe(distances.indexOf(Math.min(...distances)));
    }
  });
});

describe('percent', () => {
  it('writes a fraction as an SVG percentage at two decimals', () => {
    expect(percent(0.425)).toBe('42.5%');
    expect(percent(0.1)).toBe('10%');
    expect(percent(1 / 3)).toBe('33.33%');
    expect(percent(0)).toBe('0%');
  });
});

describe('labelLines', () => {
  // Ten pixels a character, the way a browser would measure the substring from `start` to `end`.
  const measure = (start: number, end: number) => (end - start) * 10;
  const nbsp = String.fromCharCode(0xa0);

  it('keeps a label that fits on one line, as written', () => {
    expect(labelLines('Average 59 266 €', 160, measure)).toEqual([{ text: 'Average 59 266 €', squeeze: false }]);
    expect(labelLines('Average 59 266 €', 159.6, measure)).toEqual([{ text: 'Average 59 266 €', squeeze: false }]);
  });

  it('breaks a wider label at its spaces, filling each line before the next', () => {
    const label = `Average cost 0,0000003123${nbsp}€`;
    expect(labelLines(label, 200, measure)).toEqual([
      { text: 'Average cost', squeeze: false },
      { text: `0,0000003123${nbsp}€`, squeeze: false },
    ]);
    expect(labelLines('Durchschnittliche Kosten 0,0000003123 €', 150, measure)).toEqual([
      { text: 'Durchschnittliche', squeeze: true },
      { text: 'Kosten', squeeze: false },
      { text: '0,0000003123 €', squeeze: false },
    ]);
  });

  it('never breaks at a no-break space and squeezes a word wider than the box', () => {
    expect(labelLines(`0,0000003123${nbsp}€`, 100, measure)).toEqual([{ text: `0,0000003123${nbsp}€`, squeeze: true }]);
  });

  it('measures every line as the substring of the label it is', () => {
    const seen: string[] = [];
    const label = 'Average cost 12 €';
    labelLines(label, 90, (start, end) => {
      seen.push(label.slice(start, end));
      return (end - start) * 10;
    });
    expect(seen.every((part) => label.includes(part) && part.trim() === part)).toBe(true);
  });
});
