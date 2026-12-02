import type { ExchangeFile } from '../../src/import/exchange/kraken';
import type { CoinId } from '../../src/schema/ids';
import { anEntry, aPlan, date, money, month, units } from '../builders';
import { fileOf, type World } from './plan-arbitraries';
import { testId, trade } from './plan-fixture';
import type { LumpCut } from './plan-late';

// The import properties' `examples`: reduced worlds of the fast-check seeds that failed them on main a9ca28db, built
// from the builders so a change to the generators never moves them (docs/DOMAIN.md §3.13 steps 2 and 5).

const bought = (refid: string, coin: string, day: string, figures: [string, string], line: number) =>
  trade(refid, 'purchase', coin, day, { units: figures[0], amount: figures[1], fee: '0' }, line);
const kraken = (plan: World['plan'], entries: World['entries'], file: ExchangeFile): World => ({
  plan,
  entries,
  file,
  addHeld: false,
  venue: 'Kraken',
});
type Window = { shape: 'prefix' | 'suffix' | 'middle'; byDay: boolean; from: number; to: number };

/**
 * Seed 93 (run 203): a window from 13 Dec 2025 has no F before another import's Coins added entry of 11 Dec, so it
 * counts that entry and stores the 6 Mar sale the whole file, buying ETH on 10 Dec, leaves out (`coverCut`).
 */
export const WINDOW_93: [World, Window] = [
  kraken(
    aPlan({ firstBuy: date('2026-03-15'), startingAmount: money('500') }),
    [
      anEntry({
        id: testId('other|held'),
        kind: 'held',
        slot: null,
        coin: 'ETH' as CoinId,
        date: date('2025-12-11'),
        units: units('0.50046'),
        amount: null,
        venue: 'Ledger',
        source: 'import-csv',
      }),
    ],
    fileOf([
      bought('S93-1', 'ETH', '2025-12-10', ['0.35874', '940.50'], 2),
      bought('S93-2', 'ETH', '2025-12-13', ['0.19969', '882.50'], 4),
      trade('S93-3', 'sale', 'ETH', '2026-03-06T23:30:00Z', { units: '0.50046', amount: '136.50', fee: '0' }, 6),
    ]),
  ),
  { shape: 'suffix', byDay: true, from: 1, to: 1 },
];

// The base lumps keep id()'s ids: they sort before `testId('cut-lump|…')`, the cut's lump, and a `testId` id would
// reorder the claims so the example no longer fails.

/**
 * Seed 46 (run 305): two live one-tap lumps of ETH on 1 Oct 2026; the export from 1 Oct's second fill leaves the cut
 * date's part to the second lump, so a date past the cut date is doubled above the part.
 */
export const CUT_46: [World, LumpCut] = [
  kraken(
    aPlan({ firstBuy: date('2026-03-01'), startingAmount: money('500') }),
    [
      anEntry({
        kind: 'lump',
        slot: null,
        coin: 'ETH' as CoinId,
        date: date('2026-10-01'),
        units: units('0.001'),
        amount: money('173.50'),
        source: 'one-tap',
      }),
    ],
    fileOf([]),
  ),
  {
    slot: 2130706428,
    coin: 'ETH' as CoinId,
    dayOff: 0,
    tapOff: 0,
    size: 'above',
    times: 3,
    fills: [
      { of: 'lump', tenths: 1 },
      { of: 'lump', tenths: 8 },
    ],
    others: [{ off: 1, share: { of: 'lump', tenths: 6 } }],
    side: 'begins',
    from: 0,
    to: 0,
    source: 'one-tap',
  },
];

/**
 * Seed 212 (run 113): a hand lump of 1,000 and a one-tap lump of BTC on 2 Jun 2026; the export from 31 May's second
 * fill stores 31 May's 252, which stops the second lump's walk before 4 Jun, so 4 Jun is doubled above the part.
 */
export const CUT_212: [World, LumpCut] = [
  kraken(
    aPlan({ firstBuy: date('2026-03-01') }),
    [
      anEntry({
        kind: 'lump',
        slot: null,
        coin: 'BTC' as CoinId,
        date: date('2026-06-02'),
        units: units('0.001'),
        amount: money('1000'),
        source: 'manual',
      }),
    ],
    fileOf([
      bought('S212-1', 'BTC', '2026-06-01', ['0.78788', '314'], 2),
      bought('S212-2', 'BTC', '2026-06-02', ['0.95066', '162.50'], 4),
      bought('S212-3', 'BTC', '2026-06-04', ['0.83575', '175.50'], 6),
    ]),
  ),
  {
    slot: 1107276977,
    coin: 'BTC' as CoinId,
    dayOff: -1,
    tapOff: 2,
    size: 'above',
    times: 4,
    fills: [
      { of: 'lump', tenths: 1 },
      { of: 'lump', tenths: 5 },
    ],
    others: [{ off: 0, share: { of: 'lump', tenths: 4 } }],
    side: 'begins',
    from: 0,
    to: 0,
    source: 'one-tap',
  },
];

const hand = (kind: 'dca' | 'held', day: string, figures: { units: string; amount: string | null }) =>
  anEntry({
    kind,
    slot: kind === 'dca' ? month('2026-03') : null,
    coin: 'BTC' as CoinId,
    date: date(day),
    units: units(figures.units),
    amount: figures.amount === null ? null : money(figures.amount),
    venue: kind === 'held' ? 'Ledger' : null,
  });

/** CI's seed -215811343's world: BTC's hand buys and a hand `held` entry of 15 Aug that reaches the file's sale. */
const saleWorld: World = {
  ...kraken(
    aPlan({ firstBuy: date('2026-03-01'), startingAmount: money('500') }),
    [
      hand('dca', '2026-05-17', { units: '0.004', amount: '280' }),
      hand('held', '2026-08-15', { units: '0.00001', amount: null }),
    ],
    fileOf([
      {
        ...trade('S319-1', 'purchase', 'BTC', '2026-07-03', { units: '0.42031', amount: '0', fee: '0' }, 2),
        role: 'receipt',
        currency: null,
        amount: null,
        fee: null,
      },
      trade('S319-2', 'sale', 'BTC', '2026-08-10T23:30:00Z', { units: '0.44328', amount: '638.50', fee: '0' }, 4),
    ]),
  ),
  addHeld: true,
};
const saleCut = (times: number, fills: [number, number], other: { off: number; tenths: number }): LumpCut => ({
  slot: 0,
  coin: 'BTC' as CoinId,
  dayOff: 0,
  tapOff: 0,
  size: 'above',
  times,
  fills: fills.map((tenths) => ({ of: 'lump', tenths })),
  others: [{ off: other.off, share: { of: 'lump', tenths: other.tenths } }],
  side: 'begins',
  from: 0,
  to: 0,
  source: 'one-tap',
});

/**
 * CI's seed -215811343 (run 319, 2026-12-02): a one-tap lump of 140 EUR of BTC on 1 Apr 2026, BTC's part 70, and 84,
 * 14 and 14 bought on 1 Apr; the hand `held` entry reaches a sale of 0.44328 on 11 Aug. One import claims 1 Apr for
 * the lump, so the sale's cover is 0.43651 and it stays out; the export from 1 Apr's second fill leaves 1 Apr's 0.007
 * to the cover, so it stores the sale, and the whole file then keeps it.
 */
export const CUT_SALE: [World, LumpCut] = [saleWorld, saleCut(2, [6, 1], { off: 0, tenths: 1 })];

/**
 * The same seed's run 320: a one-tap lump of 280 EUR of BTC on 1 Apr, 196 and 28 bought on 1 Apr and 140 on 2 Apr. One
 * import claims 1 Apr, so the sale's cover is 0.44151 and it stays out; the export from 1 Apr's 28 stores it and lets
 * the lump claim 2 Apr, and the whole file then claims 1 Apr and stores the sale, which 1 Apr's stored 0.002 covers.
 */
export const CUT_SALE_LATER: [World, LumpCut] = [saleWorld, saleCut(4, [7, 1], { off: 1, tenths: 5 })];
