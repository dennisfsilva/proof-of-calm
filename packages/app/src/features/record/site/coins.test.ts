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
