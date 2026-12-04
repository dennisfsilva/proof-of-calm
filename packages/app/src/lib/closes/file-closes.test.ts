import { COINS } from '@proofofcalm/content';
import { type CalendarDate, type CoinId, RATE_CARRY_DAYS } from '@proofofcalm/core';
import type { Dataset } from '@proofofcalm/data';
import { describe, expect, it } from 'vitest';
import { listedForPlan } from '../services/catalogue';
import { creditOn, loadDayCloses, loadFileCloses, usdCoinsOn } from './file-closes';
import { closesPath, ratesPath } from './reference-closes';

// The closes the French and Dutch tax-year files value holdings at (docs/DOMAIN.md §3.13): the log's coins read from
// the site's dataset files and, for a plan in another currency, converted at the ECB's rates. Synthetic figures
// only: round invented values, no exchange's close (ADR-0036, Reading of 2026-11-27).

const BTC = 'BTC' as CoinId;
const ETH = 'ETH' as CoinId;
const SOL = 'SOL' as CoinId;
const day = (date: string) => date as CalendarDate;

const BTC_FILE = {
  coin: 'BTC',
  currency: 'EUR',
  days: [
    { date: '2026-01-02', close: '100', sources: 2 },
    { date: '2026-01-06', close: '110', sources: 2 },
    { date: '2026-01-07', close: '120', sources: 1, only: 'kraken' },
  ],
};
const ETH_FILE = { coin: 'ETH', currency: 'EUR', days: [{ date: '2026-01-02', close: '10', sources: 2 }] };
// A coin Kraken lists in US dollars only: its day is Kraken's close converted to euros at the ECB's rate.
const DCR = 'DCR' as CoinId;
const CONVERTED_DAY = (date: string) => ({ date, close: '20', sources: 1, only: 'kraken', from: 'USD' });
// One rate on Friday 2 January: the close of Tuesday 6 January is RATE_CARRY_DAYS later, Wednesday's one more.
const USD_FILE = { base: 'EUR', currency: 'USD', days: [{ date: '2026-01-02', rate: '2' }] };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Answers each path from the table, 404 for any other, and records what was asked. */
function serving(files: Record<string, () => Response>) {
  const asked: string[] = [];
  const fetcher: typeof fetch = async (input) => {
    const path = String(input);
    asked.push(path);
    return files[path]?.() ?? json({}, 404);
  };
  return { asked, fetcher };
}

describe('loadFileCloses', () => {
  it('gives a euro plan the closes as stored, reading each coin once and no rates', async () => {
    const { asked, fetcher } = serving({
      [closesPath(BTC)]: () => json(BTC_FILE),
      [closesPath(ETH)]: () => json(ETH_FILE),
    });
    const closes = await loadFileCloses([BTC, ETH], 'EUR', fetcher);
    expect(closes.histories).toEqual({
      currency: 'EUR',
      coins: {
        BTC: [
          ['2026-01-02', '100'],
          ['2026-01-06', '110'],
          ['2026-01-07', '120'],
        ],
        ETH: [['2026-01-02', '10']],
      },
    });
    expect(closes.datasets.map((dataset) => dataset.coin)).toEqual(['BTC', 'ETH']);
    expect(closes.converted).toBe(false);
    expect(closes.unavailable).toBe(false);
    expect(asked.toSorted()).toEqual([closesPath(BTC), closesPath(ETH)]);
  });

  it('leaves out a coin whose file is not published and keeps the closes available', async () => {
    const { fetcher } = serving({ [closesPath(BTC)]: () => json(BTC_FILE) });
    const closes = await loadFileCloses([BTC, SOL], 'EUR', fetcher);
    expect(Object.keys(closes.histories.coins)).toEqual(['BTC']);
    expect(closes.datasets).toHaveLength(1);
    expect(closes.unavailable).toBe(false);
  });

  it.each([
    [
      'offline',
      () => {
        throw new TypeError('Failed to fetch');
      },
    ],
    ['invalid', () => json({ coin: 'ETH', currency: 'EUR', days: [{ date: 'soon', close: '1', sources: 2 }] })],
  ])('marks the closes unavailable when a file is %s, keeping the coins that read', async (_, answer) => {
    const { fetcher } = serving({ [closesPath(BTC)]: () => json(BTC_FILE), [closesPath(ETH)]: answer });
    const closes = await loadFileCloses([BTC, ETH], 'EUR', fetcher);
    expect(Object.keys(closes.histories.coins)).toEqual(['BTC']);
    expect(closes.unavailable).toBe(true);
  });

  it('converts a dollar plan at the rates, a rate carried at most RATE_CARRY_DAYS, reading the rates once', async () => {
    expect(RATE_CARRY_DAYS).toBe(4);
    const { asked, fetcher } = serving({
      [closesPath(BTC)]: () => json(BTC_FILE),
      [closesPath(ETH)]: () => json(ETH_FILE),
      [ratesPath('USD')]: () => json(USD_FILE),
    });
    const closes = await loadFileCloses([BTC, ETH], 'USD', fetcher);
    expect(closes.histories.currency).toBe('USD');
    expect(closes.histories.coins[BTC]?.map(([date]) => date)).toEqual(['2026-01-02', '2026-01-06']);
    expect(Number(closes.histories.coins[BTC]?.[1]?.[1])).toBe(220);
    expect(Number(closes.histories.coins[ETH]?.[0]?.[1])).toBe(20);
    expect(closes.converted).toBe(true);
    expect(closes.unavailable).toBe(false);
    expect(asked.filter((path) => path === ratesPath('USD'))).toHaveLength(1);
  });

  it.each([
    ['missing', undefined],
    ['of another currency', () => json({ ...USD_FILE, currency: 'GBP' })],
  ])('gives no closes and marks them unavailable when the rates are %s', async (_, answer) => {
    const files: Record<string, () => Response> = { [closesPath(BTC)]: () => json(BTC_FILE) };
    if (answer) files[ratesPath('USD')] = answer;
    const closes = await loadFileCloses([BTC], 'USD', serving(files).fetcher);
    expect(closes.histories).toEqual({ currency: 'USD', coins: {} });
    expect(closes.converted).toBe(false);
    expect(closes.unavailable).toBe(true);
  });

  it('reads nothing for a log with no coins', async () => {
    const { asked, fetcher } = serving({});
    const closes = await loadFileCloses([], 'USD', fetcher);
    expect(closes).toEqual({
      histories: { currency: 'USD', coins: {} },
      datasets: [],
      converted: false,
      unavailable: false,
    });
    expect(asked).toEqual([]);
  });
});

describe('creditOn', () => {
  const datasets = [BTC_FILE, ETH_FILE] as Dataset[];
  const used = (...pairs: [CoinId, string][]) => {
    const map = new Map<CoinId, Set<CalendarDate>>();
    for (const [coin, date] of pairs) map.set(coin, (map.get(coin) ?? new Set()).add(day(date)));
    return map;
  };

  it('credits the mean when no used day is Kraken’s close alone', () => {
    expect(creditOn(datasets, used([BTC, '2026-01-06'], [ETH, '2026-01-02']))).toBe('mean');
  });

  it('credits Kraken when every used day is its close alone', () => {
    expect(creditOn(datasets, used([BTC, '2026-01-07']))).toBe('kraken');
  });

  it('credits both when some used days are Kraken’s alone', () => {
    expect(creditOn(datasets, used([BTC, '2026-01-07'], [ETH, '2026-01-02']))).toBe('mixed');
  });

  it('never counts a day the file holds but no value uses, nor a coin’s day from another coin', () => {
    // BTC's 7 January is Kraken's alone, but only ETH's 7 January is "used", and ETH has no close that day.
    expect(creditOn(datasets, used([BTC, '2026-01-02'], [ETH, '2026-01-07']))).toBe('mean');
  });

  it('gives no credit when no value uses a close', () => {
    expect(creditOn(datasets, used())).toBeNull();
    expect(creditOn(datasets, used([SOL, '2026-01-02'], [ETH, '2026-01-07']))).toBeNull();
  });

  it('names the coins whose used days include one converted from US dollars, in the files’ order', () => {
    const dcr = { coin: 'DCR', currency: 'EUR', days: [CONVERTED_DAY('2026-01-02'), CONVERTED_DAY('2026-01-07')] };
    const files = [dcr, BTC_FILE, ETH_FILE] as Dataset[];
    expect(usdCoinsOn(files, used([DCR, '2026-01-07'], [BTC, '2026-01-07']))).toEqual([DCR]);
    expect(usdCoinsOn(files, used([DCR, '2026-01-06'], [BTC, '2026-01-07']))).toEqual([]);
    expect(usdCoinsOn(files, used())).toEqual([]);
  });
});

describe('loadDayCloses (docs/DOMAIN.md §6, Fill a form row)', () => {
  const on = { display: true, csv: true };
  // The plan's coins as the catalogue lists them (packages/content/coins.json).
  const PLAN = {
    coins: [
      { id: BTC, geckoId: 'bitcoin' },
      { id: ETH, geckoId: 'ethereum' },
    ],
  };

  it("gives each coin's close dated exactly the day asked, and whether it is Kraken's alone", async () => {
    const { asked, fetcher } = serving({ [closesPath(BTC)]: () => json(BTC_FILE) });
    const closes = await loadDayCloses(PLAN, [BTC, ETH], 'EUR', { publish: on, fetcher });
    if (typeof closes === 'string') throw new Error(closes);
    expect(closes(BTC, day('2026-01-06'))).toEqual({
      close: '110',
      krakenOnly: false,
      converted: false,
      fromUsd: false,
    });
    expect(closes(BTC, day('2026-01-07'))).toEqual({
      close: '120',
      krakenOnly: true,
      converted: false,
      fromUsd: false,
    });
    // No neighbouring close stands in, and a coin whose file is not published (404) has none.
    expect(closes(BTC, day('2026-01-05'))).toBeNull();
    expect(closes(ETH, day('2026-01-02'))).toBeNull();
    expect(asked).toEqual([closesPath(BTC), closesPath(ETH)]);
  });

  it('marks a converted day fromUsd in a euro and a dollar plan', async () => {
    const dcrPlan = { coins: [{ id: DCR, geckoId: 'decred' }] };
    const dcr = { coin: 'DCR', currency: 'EUR', days: [CONVERTED_DAY('2026-01-02')] };
    const { fetcher } = serving({ [closesPath(DCR)]: () => json(dcr), [ratesPath('USD')]: () => json(USD_FILE) });
    const euro = await loadDayCloses(dcrPlan, [DCR], 'EUR', { publish: on, fetcher });
    if (typeof euro === 'string') throw new Error(euro);
    expect(euro(DCR, day('2026-01-02'))).toEqual({ close: '20', krakenOnly: true, converted: false, fromUsd: true });
    const dollar = await loadDayCloses(dcrPlan, [DCR], 'USD', { publish: on, fetcher });
    if (typeof dollar === 'string') throw new Error(dollar);
    expect(dollar(DCR, day('2026-01-02'))).toMatchObject({ krakenOnly: true, converted: true, fromUsd: true });
    expect(Number(dollar(DCR, day('2026-01-02'))?.close)).toBe(40);
  });

  it('sends nothing while a publish flag is off or for no coin', async () => {
    const { asked, fetcher } = serving({ [closesPath(BTC)]: () => json(BTC_FILE) });
    expect(await loadDayCloses(PLAN, [BTC], 'EUR', { publish: { display: true, csv: false }, fetcher })).toBe('off');
    expect(await loadDayCloses(PLAN, [BTC], 'EUR', { publish: { display: false, csv: true }, fetcher })).toBe('off');
    expect(await loadDayCloses(PLAN, [], 'EUR', { publish: on, fetcher })).toBe('off');
    expect(await loadDayCloses(PLAN, [], 'USD', { publish: on, fetcher })).toBe('off');
    expect(asked).toEqual([]);
  });

  // Only coins the catalogue lists for the plan (`listedForPlan`): a plan coin under another CoinGecko id is not the
  // catalogue's, and with none listed nothing is sent and the form keeps its earlier-date line.
  it('asks only for the coins the catalogue lists for the plan, and nothing with none listed', async () => {
    const { asked, fetcher } = serving({ [closesPath(BTC)]: () => json(BTC_FILE) });
    const otherEth = {
      coins: [
        { id: BTC, geckoId: 'bitcoin' },
        { id: ETH, geckoId: 'not-ethereum' },
      ],
    };
    const closes = await loadDayCloses(otherEth, [BTC, ETH], 'EUR', { publish: on, fetcher });
    if (typeof closes === 'string') throw new Error(closes);
    expect(asked).toEqual([closesPath(BTC)]);
    asked.length = 0;
    const none = {
      coins: [
        { id: BTC, geckoId: 'not-bitcoin' },
        { id: ETH, geckoId: 'not-ethereum' },
      ],
    };
    expect(await loadDayCloses(none, [BTC, ETH], 'EUR', { publish: on, fetcher })).toBe('off');
    expect(await loadDayCloses(PLAN, ['NOTACOIN' as CoinId], 'EUR', { publish: on, fetcher })).toBe('off');
    expect(asked).toEqual([]);
  });

  // The filter reads the catalogue itself, so the catalogue's module stays in its chunk (docs/ENGINEERING.md §4):
  // it must ask exactly the coins `listedForPlan` passes, for every listed coin, in or out of the plan.
  it('asks exactly the coins listedForPlan passes', async () => {
    const coins = [...COINS.map((coin) => coin.id), 'NOTACOIN' as CoinId];
    const plan = { coins: COINS.map((coin, index) => ({ ...coin, geckoId: index % 3 ? coin.geckoId : 'other' })) };
    for (const holding of [plan, { coins: [] }]) {
      const { asked, fetcher } = serving({});
      await loadDayCloses(holding, coins, 'EUR', { publish: on, fetcher });
      const expected = coins.filter((coin) => listedForPlan(holding, coin));
      expect(expected.length).toBeGreaterThan(0);
      expect(asked).toEqual(expected.map(closesPath));
    }
  });

  it('fails when a file cannot be read now', async () => {
    const fetcher: typeof fetch = async () => {
      throw new TypeError('network');
    };
    expect(await loadDayCloses(PLAN, [BTC], 'EUR', { publish: on, fetcher })).toBe('failed');
    const { fetcher: broken } = serving({ [closesPath(BTC)]: () => json({ coin: 'ETH' }) });
    expect(await loadDayCloses(PLAN, [BTC], 'EUR', { publish: on, fetcher: broken })).toBe('failed');
  });
  // A plan in dollars, pounds or francs: the euro close of that exact day times the ECB's rate of that day, a weekend
  // or holiday taking the last rate before it, at most RATE_CARRY_DAYS (convertCloses, as the tax-year files convert).
  describe('in another currency than EUR', () => {
    const SEPT = {
      coin: 'BTC',
      currency: 'EUR',
      days: ['2026-09-18', '2026-09-20', '2026-09-22', '2026-09-23'].map((date) => ({
        date,
        close: '60000',
        sources: 2,
      })),
    };
    // Friday 18 September's rate alone: Tuesday 22nd is RATE_CARRY_DAYS later, Wednesday 23rd one more.
    const rates = (currency: string, rate: string) => ({ base: 'EUR', currency, days: [{ date: '2026-09-18', rate }] });

    it("takes Friday's rate for Sunday's close, carries it 4 days and no further, reading the rates once", async () => {
      const { asked, fetcher } = serving({
        [closesPath(BTC)]: () => json(SEPT),
        [ratesPath('USD')]: () => json(rates('USD', '1.5')),
      });
      const closes = await loadDayCloses(PLAN, [BTC], 'USD', { publish: on, fetcher });
      if (typeof closes === 'string') throw new Error(closes);
      expect(Number(closes(BTC, day('2026-09-20'))?.close)).toBe(90000);
      expect(closes(BTC, day('2026-09-20'))?.converted).toBe(true);
      expect(Number(closes(BTC, day('2026-09-22'))?.close)).toBe(90000);
      // A close with no rate in reach has no converted value, unlike a day with no close at all.
      expect(closes(BTC, day('2026-09-23'))).toEqual({
        close: null,
        krakenOnly: false,
        converted: true,
        fromUsd: false,
      });
      expect(closes(BTC, day('2026-09-21'))).toBeNull();
      expect(asked.toSorted()).toEqual([closesPath(BTC), ratesPath('USD')]);
    });

    it.each([
      ['GBP', '0.8', 48000],
      ['CHF', '0.9', 54000],
    ] as const)('converts a %s plan at its own rate', async (currency, rate, value) => {
      const { asked, fetcher } = serving({
        [closesPath(BTC)]: () => json(SEPT),
        [ratesPath(currency)]: () => json(rates(currency, rate)),
      });
      const closes = await loadDayCloses(PLAN, [BTC], currency, { publish: on, fetcher });
      if (typeof closes === 'string') throw new Error(closes);
      expect(Number(closes(BTC, day('2026-09-20'))?.close)).toBe(value);
      expect(asked).toContain(ratesPath(currency));
    });

    it('fails when the rates cannot be read now, as for a close file', async () => {
      const { fetcher } = serving({ [closesPath(BTC)]: () => json(SEPT) });
      expect(await loadDayCloses(PLAN, [BTC], 'USD', { publish: on, fetcher })).toBe('failed');
    });
  });
});
