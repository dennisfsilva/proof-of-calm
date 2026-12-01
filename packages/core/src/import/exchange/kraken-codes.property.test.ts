import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { aMove, aPlan, BTC, date, split, units } from '../../../test/builders';
import { CHOICES, LISBON } from '../../../test/exchange/plan-fixture';
import type { Coin } from '../../schema/coin';
import type { Entry } from '../../schema/entry';
import type { CoinId } from '../../schema/ids';
import { planExchangeImport } from './plan';
import { readExchangeFile } from './read';

// Kraken's LUNA is Terra Luna Classic (LUNC, `terra-luna`); a plan takes its rows under Kraken's own code only when
// the plan's LUNA is that coin or holds the code in lower case (docs/DOMAIN.md §3.13). A plan LUNA held as CoinGecko's
// Terra (`terra-luna-2`) beside no LUNC stores no LUNA row and logs no LUNA withdrawal, and a shorter export imported
// before the whole file stores what the whole file alone does.

const HEADER = '"txid","refid","time","type","subtype","asset","amount","fee"';
const LIST = [
  { id: 'BTC' as CoinId, geckoId: 'bitcoin' },
  { id: 'LUNC' as CoinId, geckoId: 'terra-luna' },
];
const CONTEXT = { ...LISBON, list: LIST };
const LUNC: Coin = { id: 'LUNC' as CoinId, name: 'Terra Luna Classic', geckoId: 'terra-luna', decimals: 0 };
// Measured on 2026-12-01 at 300 runs: 0.13 s at worst alone over seeds 1 to 25, and 0.50 s under the whole core suite
// with coverage. Six times the latter, 3 s, stays under a third of the 15 s timeout (the core's default is 5 s).
const RUNS = { numRuns: 300 };
const TIMEOUT = 15_000;

const line = fc.record({
  asset: fc.constantFrom('LUNA', 'LUNA', 'XXBT'),
  day: fc.integer({ min: 1, max: 28 }),
  withdrawal: fc.boolean(),
});
const world = fc.record({
  luna: fc.constantFrom(null, 'terra-luna', 'luna', 'terra-luna-2'),
  lunc: fc.boolean(),
  lines: fc.array(line, { minLength: 1, maxLength: 6 }),
  cut: fc.nat(),
  moved: fc.boolean(),
});
type Line = { readonly asset: string; readonly day: number; readonly withdrawal: boolean };

const ledger = (lines: readonly Line[]) =>
  lines.flatMap(({ asset, day, withdrawal }, n) => {
    const at = `2026-11-${String(day).padStart(2, '0')} 09:00:00`;
    return withdrawal
      ? [`"LW${n}-AAAAA-AAAAAA","WSYN${n}-AAAAA-AAAAAA","${at}","withdrawal","","${asset}","-2","0"`]
      : [
          `"L${n}A-AAAAA-AAAAAA","TSYN${n}-AAAAA-AAAAAA","${at}","trade","","ZEUR","-10","0"`,
          `"L${n}B-AAAAA-AAAAAA","TSYN${n}-AAAAA-AAAAAA","${at}","trade","","${asset}","2","0"`,
        ];
  });
const fileOf = (lines: readonly Line[]) => {
  const result = readExchangeFile([HEADER, ...ledger(lines)].join('\n'));
  if (!result.ok) throw new Error('unreadable ledger');
  return result.value;
};
const shape = (entries: readonly Entry[]) => entries.map((entry) => `${entry.id}:${entry.coin}`).sort();

describe("Kraken's LUNA by the plan LUNA's CoinGecko id", () => {
  it(
    'stores no LUNA row and logs no LUNA withdrawal under a Terra LUNA, and two imports equal one',
    () => {
      fc.assert(
        fc.property(world, (w) => {
          const coins: Coin[] = [BTC, ...(w.lunc ? [LUNC] : [])];
          if (w.luna !== null) coins.push({ id: 'LUNA' as CoinId, name: 'Luna', geckoId: w.luna, decimals: 8 });
          const plan = aPlan({
            coins,
            split: split(Object.fromEntries(coins.map((c, n) => [c.id, n === 0 ? '100' : '0']))),
          });
          const moves = w.moved ? [aMove({ coin: 'LUNA' as CoinId, date: date('2026-11-05'), units: units('2') })] : [];
          const cut = 1 + (w.cut % w.lines.length);
          const once = planExchangeImport(fileOf(w.lines), { plan, entries: moves }, CHOICES, CONTEXT);
          const first = planExchangeImport(fileOf(w.lines.slice(0, cut)), { plan, entries: moves }, CHOICES, CONTEXT);
          const stored = { plan, entries: [...moves, ...first.entries] };
          const second = planExchangeImport(fileOf(w.lines), stored, CHOICES, CONTEXT);
          if (w.luna === 'terra-luna-2' && !w.lunc) {
            for (const result of [once, first, second]) {
              expect(result.entries.filter((entry) => entry.coin === 'LUNA')).toEqual([]);
              expect(result.withdrawals.logged.filter((each) => each.coin === 'LUNA')).toEqual([]);
            }
          }
          expect(shape([...first.entries, ...second.entries])).toEqual(shape(once.entries));
        }),
        RUNS,
      );
    },
    TIMEOUT,
  );
});
