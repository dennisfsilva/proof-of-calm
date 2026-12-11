import type { CalendarDate, CoinId } from '@proofofcalm/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  comboboxKey,
  creditSentence,
  dateBounds,
  firstEnding,
  gapYields,
  matchCoins,
  NOT_LISTED,
  type PageCoin,
  pageCoins,
  publishedEnd,
  readCoinNames,
  readCoinOption,
  recordableCoins,
} from './coins.ts';

// The record page's one search field over the coins with reference closes (no native select: WebKit refuses one under
// the hashed CSP), and the dates a purchase of the chosen coin can take.

const day = (value: string) => value as CalendarDate;
const coin = (id: string, name: string, first = '2015-01-01', last = '2026-12-07'): PageCoin => ({
  id: id as CoinId,
  name,
  first: day(first),
  last: day(last),
  decimals: 8,
});

const COINS = [
  coin('XRP', 'XRP'),
  coin('SOL', 'Solana'),
  coin('BTC', 'Bitcoin'),
  coin('ETH', 'Ethereum'),
  coin('BCH', 'Bitcoin Cash'),
  coin('XYZ', 'Ëxémplo'),
  coin('BGB', 'Bitget Token'),
  coin('TAO', 'Bittensor'),
  coin('BTT', 'BitTorrent'),
  coin('ARB', 'Arbitrum'),
];
const ids = (coins: readonly PageCoin[]) => coins.map((each) => each.id);

describe('matchCoins', () => {
  it('gives nothing for an empty or blank query', () => {
    expect(matchCoins('', COINS)).toEqual([]);
    expect(matchCoins('   ', COINS)).toEqual([]);
  });

  it('matches the start of the ticker or of a word of the name, ignoring case, in alphabetical order by name', () => {
    expect(ids(matchCoins('bitcoin', COINS))).toEqual(['BTC', 'BCH']);
    expect(ids(matchCoins('BT', COINS))).toEqual(['BTC', 'BTT']);
    expect(ids(matchCoins('cash', COINS))).toEqual(['BCH']);
    expect(ids(matchCoins(' Bitcoin  ca', COINS))).toEqual(['BCH']);
    expect(ids(matchCoins('token', COINS))).toEqual(['BGB']);
    expect(ids(matchCoins('eth', COINS))).toEqual(['ETH']);
    expect(ids(matchCoins('sol', COINS))).toEqual(['SOL']);
    expect(ids(matchCoins('dogecoin', COINS))).toEqual([]);
  });

  it('ignores accents on either side', () => {
    expect(ids(matchCoins('exemplo', COINS))).toEqual(['XYZ']);
    expect(ids(matchCoins('Etheréum', COINS))).toEqual(['ETH']);
  });

  it('never matches inside a word or a ticker', () => {
    expect(ids(matchCoins('rum', COINS))).toEqual([]);
    expect(ids(matchCoins('tc', COINS))).toEqual([]);
    expect(ids(matchCoins('o', COINS))).toEqual([]);
  });

  it('finds every coin a word starts with, by name, and not Arbitrum for bit', () => {
    expect(matchCoins('bit', COINS).map((each) => each.name)).toEqual([
      'Bitcoin',
      'Bitcoin Cash',
      'Bitget Token',
      'Bittensor',
      'BitTorrent',
    ]);
  });
});

describe('dateBounds', () => {
  it('runs from the first day of Bitcoin, 2009-01-03, to today, whatever the coin’s file holds', () => {
    expect(dateBounds(day('2026-12-08'))).toEqual({ min: '2009-01-03', max: '2026-12-08' });
  });
});

describe('publishedEnd', () => {
  const listed = new Map(
    [coin('BTC', 'Bitcoin', '2014-01-07', '2026-12-03'), coin('SOL', 'Solana', '2020-08-11', '2026-11-28')].map(
      (each) => [each.id, each],
    ),
  );
  const of = (...coins: string[]) => publishedEnd(coins as CoinId[], (id) => listed.get(id)?.last);

  it('is the last close the record’s coins share, as the dataset’s index gives it', () => {
    const shared = new Map([
      ['BTC', day('2026-12-03')],
      ['ETH', day('2026-12-03')],
    ]);
    expect(of('BTC')).toBe('2026-12-03');
    expect(publishedEnd(['BTC', 'ETH', 'BTC'] as CoinId[], (id) => shared.get(id))).toBe('2026-12-03');
  });

  // A line of the coin whose file runs longer could show an estimate from a close after the earliest end, so no one
  // day is named for them all (LEGAL §6 Q6).
  it('is null when the record’s coins end on different days', () => {
    expect(of('BTC', 'SOL', 'BTC')).toBeNull();
    expect(of('SOL', 'BTC')).toBeNull();
  });

  it('is null for no coin, or for a coin the page does not list', () => {
    expect(of()).toBeNull();
    expect(of('BTC', 'XRP')).toBeNull();
    expect(of('GONE')).toBeNull();
  });
});

describe('firstEnding', () => {
  const listed = new Map([
    ['BTC', day('2026-12-03')],
    ['ETH', day('2026-12-03')],
    ['SOL', day('2026-11-28')],
    ['ADA', day('2026-11-28')],
  ]);
  const of = (...coins: string[]) => firstEnding(coins as CoinId[], (id) => listed.get(id));

  // Where the worth line stops: a longer-running coin's purchase line can show an estimate from a later close, so the
  // no-closes line names the coins whose closes end first, not one day for them all.
  it('names the coins whose closes end first when the record’s coins end on different days', () => {
    expect(of('BTC', 'SOL', 'BTC')).toEqual({ last: '2026-11-28', coins: ['SOL'] });
    expect(of('SOL', 'BTC')).toEqual({ last: '2026-11-28', coins: ['SOL'] });
  });

  it('names every coin that shares the earliest end', () => {
    expect(of('ADA', 'BTC', 'SOL', 'ADA')).toEqual({ last: '2026-11-28', coins: ['ADA', 'SOL'] });
  });

  it('names no coin while every coin shares one end', () => {
    const ending = of('BTC', 'ETH', 'BTC');
    expect(ending).toEqual({ last: '2026-12-03', coins: ['BTC', 'ETH'] });
    expect(ending?.last).toBe(publishedEnd(['BTC', 'ETH'] as CoinId[], (id) => listed.get(id)));
  });

  it('passes over a coin the page does not list, and is null when none is listed', () => {
    expect(of('BTC', 'GONE')).toEqual({ last: '2026-12-03', coins: ['BTC'] });
    expect(of('GONE')).toBeNull();
    expect(of()).toBeNull();
  });
});

describe('creditSentence', () => {
  it('names the shared last close when the credit shows and a day is given', () => {
    expect(creditSentence(true, day('2026-12-03'))).toEqual({ kind: 'dated', last: '2026-12-03' });
  });

  it('is the credit words alone, with their full stop, when no day is given', () => {
    expect(creditSentence(true, null)).toEqual({ kind: 'only' });
  });

  it('is nothing when no credit shows', () => {
    expect(creditSentence(false, day('2026-12-03'))).toBeNull();
    expect(creditSentence(false, null)).toBeNull();
  });
});

describe('gapYields', () => {
  const dated = creditSentence(true, day('2026-12-03'));

  it('yields the no-closes line when the credit line names the very day it would name', () => {
    expect(gapYields(dated, day('2026-12-03'))).toBe(true);
  });

  it('keeps the no-closes line when the credit line names no day, so the chart’s end is still said', () => {
    expect(gapYields(creditSentence(true, null), day('2026-12-03'))).toBe(false);
    expect(gapYields(null, day('2026-12-03'))).toBe(false);
  });

  it('keeps the no-closes line when the credit line names another day, or the chart has none', () => {
    expect(gapYields(dated, day('2026-11-28'))).toBe(false);
    expect(gapYields(dated, null)).toBe(false);
  });
});

describe('pageCoins', () => {
  const entry = (coin: string, first: string, last: string) => ({
    coin: coin as CoinId,
    first: day(first),
    last: day(last),
  });
  const known = (id: string, name: string, decimals: number) => ({ id: id as CoinId, name, decimals });

  it('joins the index with the catalogue, alphabetical by name, and drops a coin missing from either', () => {
    const index = {
      currency: 'EUR' as const,
      coins: [
        entry('BTC', '2014-01-07', '2026-12-03'),
        entry('ETH', '2015-08-07', '2026-12-03'),
        entry('NEW', '2026-01-01', '2026-12-03'),
      ],
    };
    const catalogue = [known('XRP', 'XRP', 6), known('ETH', 'Ethereum', 6), known('BTC', 'Bitcoin', 8)];
    expect(pageCoins(index, catalogue)).toEqual([
      { id: 'BTC', name: 'Bitcoin', first: '2014-01-07', last: '2026-12-03', decimals: 8 },
      { id: 'ETH', name: 'Ethereum', first: '2015-08-07', last: '2026-12-03', decimals: 6 },
    ]);
  });

  // ADR-0036, the Reading of 2026-12-10: the eight coins whose closes are Kraken's US dollar closes converted leave the
  // page; the dataset keeps their files and the app keeps the coins.
  it('leaves out the eight coins Kraken lists in US dollars only, even when the index and the catalogue hold them', () => {
    const eight = ['DCR', 'FF', 'LIT', 'NEXO', 'OKB', 'PEARL', 'PIEVERSE', 'STABLE'];
    expect([...NOT_LISTED].toSorted()).toEqual(eight);
    const index = {
      currency: 'EUR' as const,
      coins: [entry('BTC', '2014-01-07', '2026-12-03'), entry('NEXO', '2026-10-22', '2026-12-03')],
    };
    const catalogue = [known('BTC', 'Bitcoin', 8), known('NEXO', 'NEXO', 2)];
    expect(ids(pageCoins(index, catalogue))).toEqual(['BTC']);
    const all = {
      currency: 'EUR' as const,
      coins: eight.map((id) => entry(id, '2026-01-01', '2026-12-03')),
    };
    const named = eight.map((id) => known(id, id, 2));
    expect(pageCoins(all, named)).toEqual([]);
    // The keep page still writes them: a tab's record can hold one, and the record file restores in the app.
    expect(ids(recordableCoins(index, catalogue))).toEqual(['BTC', 'NEXO']);
    expect(ids(recordableCoins(all, named)).toSorted()).toEqual(eight);
  });
});

describe('readCoinOption', () => {
  const option = { coin: 'BTC', name: 'Bitcoin', first: '2014-01-07', last: '2026-12-03', decimals: '8' };

  it('reads an option’s data attributes back into the coin the page offers', () => {
    expect(readCoinOption(option)).toEqual({
      id: 'BTC',
      name: 'Bitcoin',
      first: '2014-01-07',
      last: '2026-12-03',
      decimals: 8,
    });
    expect(readCoinOption({ ...option, decimals: '0' })).toMatchObject({ decimals: 0 });
  });

  it.each([
    ['a missing data-decimals', { ...option, decimals: undefined }],
    ['decimals that are not a whole count', { ...option, decimals: '8.5' }],
    ['more decimals than units carry', { ...option, decimals: '11' }],
    ['a bad first date', { ...option, first: '2014-02-30' }],
    ['a missing last date', { ...option, last: undefined }],
    ['a missing name', { ...option, name: undefined }],
    ['a ticker the core refuses', { ...option, coin: 'btc' }],
  ])('refuses %s', (_, data) => {
    expect(readCoinOption(data)).toBeNull();
  });
});

describe('readCoinNames', () => {
  const nexo = { id: 'NEXO', name: 'NEXO', decimals: 2 };

  it('reads the coins the page names for its lines but does not list', () => {
    const named = [{ id: 'DCR', name: 'Decred', decimals: 4 }, nexo];
    expect(readCoinNames(JSON.stringify(named))).toEqual(named);
    expect(readCoinNames('[]')).toEqual([]);
  });

  it.each([
    ['no attribute', undefined],
    ['text that is not JSON', '[{'],
    ['an object for the list', JSON.stringify(nexo)],
    ['more decimals than units carry', JSON.stringify([{ ...nexo, decimals: 11 }])],
    ['decimals that are not a whole count', JSON.stringify([{ ...nexo, decimals: 1.5 }])],
    ['an empty name', JSON.stringify([{ ...nexo, name: '' }])],
    ['a ticker the core refuses', JSON.stringify([{ ...nexo, id: 'nexo' }])],
  ])('reads %s as no coin', (_, text) => {
    expect(readCoinNames(text)).toEqual([]);
  });
});

describe('comboboxKey', () => {
  // The APG combobox with a listbox popup: the field keeps the focus and `active` is the option its
  // aria-activedescendant names, -1 for none.
  it.each([
    ['ArrowDown', -1, 3, 0, 'move'],
    ['ArrowDown', 0, 3, 1, 'move'],
    ['ArrowDown', 2, 3, 0, 'move'],
    ['ArrowUp', -1, 3, 2, 'move'],
    ['ArrowUp', 1, 3, 0, 'move'],
    ['ArrowUp', 0, 3, 2, 'move'],
    ['Home', 2, 3, 0, 'move'],
    ['End', 0, 3, 2, 'move'],
    ['ArrowDown', -1, 0, -1, 'none'],
    ['ArrowUp', -1, 0, -1, 'none'],
    ['Home', -1, 0, -1, 'none'],
    ['End', -1, 0, -1, 'none'],
    ['Enter', 1, 3, 1, 'choose'],
    ['Enter', -1, 3, -1, 'none'],
    ['Enter', 3, 3, -1, 'none'],
    ['Escape', 1, 3, -1, 'close'],
    ['Escape', -1, 0, -1, 'close'],
    ['a', 1, 3, 1, 'none'],
    ['Tab', 1, 3, 1, 'none'],
    // The list narrowed from 6 to 3 options after option 5 became active: an index outside the list is no option.
    ['ArrowUp', 5, 3, 2, 'move'],
    ['ArrowDown', 5, 3, 0, 'move'],
    ['ArrowUp', -2, 3, 2, 'move'],
    ['Enter', 5, 3, -1, 'none'],
    ['Escape', 5, 3, -1, 'close'],
    ['a', 5, 3, -1, 'none'],
    ['a', -3, 3, -1, 'none'],
  ] as const)('%s from %i of %i gives %i and %s', (key, active, count, next, action) => {
    expect(comboboxKey(key, active, count)).toEqual({ active: next, action });
  });

  it('names no option outside the list, whatever index and count come in', () => {
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', 'Escape', 'a'];
    fc.assert(
      fc.property(
        fc.constantFrom(...keys),
        fc.integer({ min: -3, max: 12 }),
        fc.integer({ min: 0, max: 10 }),
        (key, active, count) => {
          const step = comboboxKey(key, active, count);
          const inList = step.active >= 0 && step.active < count;
          expect(step.active === -1 || inList).toBe(true);
          if (step.action === 'choose') expect(inList).toBe(true);
        },
      ),
    );
  });
});
