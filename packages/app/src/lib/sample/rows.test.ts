import { type CalendarDate, EntrySchema } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { type SampleName, type SampleRow, sampleEntries, sampleRows } from '.';
import { parseRows } from './rows';

const NAMES: readonly SampleName[] = ['weeks', 'threeYears', 'elevenYears'];
const LATER = '2026-12-31' as CalendarDate;
const count = (name: SampleName, kind: SampleRow['kind']) => sampleRows(name).filter((row) => row.kind === kind).length;

describe('sampleRows', () => {
  it('holds 3, 29 and 210 rows', () => {
    expect(NAMES.map((name) => sampleRows(name).length)).toEqual([3, 29, 210]);
  });

  it('has 205 purchases, 2 sales and 3 moves in the longest record', () => {
    expect((['buy', 'sell', 'move'] as const).map((kind) => count('elevenYears', kind))).toEqual([205, 2, 3]);
  });

  it('has 11 rows of 2025 in the three years', () => {
    expect(sampleRows('threeYears').filter(({ date }) => date.startsWith('2025-'))).toHaveLength(11);
  });

  it.each(NAMES)('gives the dates of %s in ascending order', (name) => {
    const dates = sampleRows(name).map(({ date }) => date);
    expect(dates).toEqual([...dates].sort());
  });

  it.each(NAMES)('has an amount on every row of %s but a move, which says where to and what arrived', (name) => {
    for (const row of sampleRows(name)) {
      const move = row.kind === 'move';
      expect([row.amount === null, 'to' in row, 'received' in row]).toEqual([move, move, move]);
    }
  });

  it('reads the files once', () => {
    expect(sampleRows('weeks')).toBe(sampleRows('weeks'));
  });
});

describe('parseRows', () => {
  const GOOD = ['buy', '2026-01-14', 'BTC', '50.00', '0.00060054', 'Kraken'];
  const MOVE = ['move', '2026-01-15', 'BTC', '0.0006', 'Kraken', 'Hardware wallet', '0.0005'];

  it('reads a purchase and a move', () => {
    expect(parseRows('weeks', [GOOD, MOVE])).toEqual([
      { kind: 'buy', date: '2026-01-14', coin: 'BTC', amount: '50.00', units: '0.00060054', place: 'Kraken' },
      {
        kind: 'move',
        date: '2026-01-15',
        coin: 'BTC',
        amount: null,
        units: '0.0006',
        place: 'Kraken',
        to: 'Hardware wallet',
        received: '0.0005',
      },
    ]);
  });

  it.each([
    ['a day that does not exist', ['buy', '2026-02-30', 'BTC', '50.00', '0.0006', 'Kraken']],
    ['an amount that is a number', ['buy', '2026-01-14', 'BTC', 50, '0.0006', 'Kraken']],
    ['another coin', ['buy', '2026-01-14', 'SOL', '50.00', '0.0006', 'Kraken']],
    ['a purchase without its place', ['buy', '2026-01-14', 'BTC', '50.00', '0.0006']],
    ['a move without what arrived', ['move', '2026-01-15', 'BTC', '0.0006', 'Kraken', 'Hardware wallet']],
  ])('refuses %s and names the record and the row', (_, broken) => {
    expect(() => parseRows('weeks', [GOOD, MOVE, broken])).toThrow(/^Sample weeks, row 3: /);
  });

  it('refuses a file that is no list', () => {
    expect(() => parseRows('weeks', {})).toThrow(/^Sample weeks: /);
  });
});

describe('sampleEntries', () => {
  it.each(NAMES)('gives entries of %s that the store accepts, a purchase as one outside a plan', (name) => {
    const entries = sampleEntries(name, LATER);
    expect(entries).toHaveLength(sampleRows(name).length);
    for (const entry of entries) expect(EntrySchema.parse(entry)).toEqual(entry);
    expect(entries.map(({ kind }) => kind)).toEqual(
      sampleRows(name).map(({ kind }) => (kind === 'buy' ? 'extra' : kind)),
    );
  });

  it('counts the ids, so they are the same in every build and for every day', () => {
    const ids = sampleEntries('threeYears', LATER).map(({ id }) => id);
    expect(ids[0]).toBe('00000000-0000-4000-8000-000000000001');
    expect(ids[28]).toBe('00000000-0000-4000-8000-000000000029');
    expect(sampleEntries('threeYears', '2025-01-01' as CalendarDate).map(({ id }) => id)).toEqual(ids.slice(0, 7));
  });

  it('leaves out what is dated after the day and keeps the day itself', () => {
    const dates = (until: string) => sampleEntries('weeks', until as CalendarDate).map(({ date }) => date);
    expect(dates('2026-01-13')).toEqual([]);
    expect(dates('2026-01-20')).toEqual(['2026-01-14', '2026-01-20']);
  });
});
