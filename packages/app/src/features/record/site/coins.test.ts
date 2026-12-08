import type { CalendarDate, CoinId } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { dateBounds, matchCoins, type PageCoin } from './coins.ts';

// The record page's one search field over the coins with reference closes (no native select: WebKit refuses one under
// the hashed CSP), and the dates a purchase of the chosen coin can take.

const day = (value: string) => value as CalendarDate;
const coin = (id: string, name: string, first = '2015-01-01', last = '2026-12-07'): PageCoin => ({
  id: id as CoinId,
  name,
  first: day(first),
  last: day(last),
});

const COINS = [
  coin('XRP', 'XRP'),
  coin('SOL', 'Solana'),
  coin('BTC', 'Bitcoin'),
  coin('ETH', 'Ethereum'),
  coin('BCH', 'Bitcoin Cash'),
  coin('XYZ', 'Ëxémplo'),
];
const ids = (coins: readonly PageCoin[]) => coins.map((each) => each.id);

describe('matchCoins', () => {
  it('gives nothing for an empty or blank query', () => {
    expect(matchCoins('', COINS)).toEqual([]);
    expect(matchCoins('   ', COINS)).toEqual([]);
  });

  it('matches the name or the ticker, ignoring case, in alphabetical order by name', () => {
    expect(ids(matchCoins('bitcoin', COINS))).toEqual(['BTC', 'BCH']);
    expect(ids(matchCoins('B', COINS))).toEqual(['BTC', 'BCH']);
    expect(ids(matchCoins('eth', COINS))).toEqual(['ETH']);
    expect(ids(matchCoins('sol', COINS))).toEqual(['SOL']);
    expect(ids(matchCoins('dogecoin', COINS))).toEqual([]);
  });

  it('ignores accents on either side', () => {
    expect(ids(matchCoins('exemplo', COINS))).toEqual(['XYZ']);
    expect(ids(matchCoins('Etheréum', COINS))).toEqual(['ETH']);
  });

  it('orders every match by name', () => {
    expect(matchCoins('o', COINS).map((each) => each.name)).toEqual(['Bitcoin', 'Bitcoin Cash', 'Ëxémplo', 'Solana']);
  });
});

describe('dateBounds', () => {
  it('runs from the coin’s first close to today', () => {
    expect(dateBounds(coin('BTC', 'Bitcoin', '2014-09-17', '2026-12-08'), day('2026-12-08'))).toEqual({
      min: '2014-09-17',
      max: '2026-12-08',
    });
  });

  it('clamps the max to the last close when the dataset ends before today', () => {
    expect(dateBounds(coin('BTC', 'Bitcoin', '2014-09-17', '2026-12-05'), day('2026-12-08'))).toEqual({
      min: '2014-09-17',
      max: '2026-12-05',
    });
  });
});
