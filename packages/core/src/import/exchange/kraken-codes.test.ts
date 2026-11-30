import { describe, expect, it } from 'vitest';
import { aMove, anEntry, aPlan, BTC, date, split, units } from '../../../test/builders';
import { CHOICES, LISBON, testId } from '../../../test/exchange/plan-fixture';
import type { Coin } from '../../schema/coin';
import type { CoinId } from '../../schema/ids';
import type { Plan } from '../../schema/plan';
import type { Movement } from './kraken';
import { KRAKEN_HELD_CODES } from './kraken-types';
import { leftOutBefore, planExchangeImport } from './plan';
import { readExchangeFile } from './read';
import { readTradeRepublic, TR_READ } from './trade-republic';

// Kraken's asset codes that name a catalogue coin under another code (docs/DOMAIN.md §3.13, the exchange import):
// CoinGecko's Kraken tickers of 2026-11-30 map LIGHTER to Lighter (LIT), LUNA to Terra Luna Classic (LUNC) and
// APENFT to APENFT (NFT), and Kraken's own LIT to another coin, which never counts as the list's LIT.
const header = '"txid","refid","time","type","subtype","asset","amount","fee"';
const trade = (n: number, asset: string) => [
  `"LSYN${n}A-AAAAA-AAAAAA","TSYN${n}-AAAAA-AAAAAA","2026-11-30 09:00:00","trade","","ZEUR","-10","0"`,
  `"LSYN${n}B-AAAAA-AAAAAA","TSYN${n}-AAAAA-AAAAAA","2026-11-30 09:00:00","trade","","${asset}","2","0"`,
];
const movementsOf = (...assets: string[]): readonly Movement[] => {
  const result = readExchangeFile([header, ...assets.flatMap((asset, n) => trade(n, asset))].join('\n'));
  return result.ok ? result.value.movements : [];
};

describe('the Kraken codes of catalogue coins', () => {
  it('reads LIGHTER, LUNA and APENFT as LIT, LUNC and NFT', () => {
    expect(movementsOf('LIGHTER', 'LUNA', 'APENFT').map((movement) => movement.coin)).toEqual(['LIT', 'LUNC', 'NFT']);
  });

  it('names the codes a plan holding the code itself still takes rows under, for the catalogue review', () => {
    expect(KRAKEN_HELD_CODES).toEqual(['LIGHTER', 'LUNA', 'APENFT']);
  });

  it("reads Kraken's own LIT under its exchange's name, never as the list's LIT", () => {
    expect(movementsOf('LIT').map((movement) => movement.coin)).toEqual(['Kraken LIT']);
  });

  it('imports LIGHTER rows into a plan that holds LIT and leaves Kraken LIT rows out of it', () => {
    const plan = aPlan({ coins: [{ id: 'LIT' as CoinId, name: 'Lighter', geckoId: 'lighter', decimals: 8 }] });
    const [lighter, lit] = movementsOf('LIGHTER', 'LIT');
    expect([lighter, lit].map((movement) => movement && leftOutBefore(plan, movement))).toEqual([null, 'not-in-plan']);
  });

  it('keys each movement by Kraken’s own code, so the code map changes no stored id', () => {
    expect(movementsOf('LIGHTER', 'LUNA', 'APENFT', 'LIT', 'XXBT').map((movement) => movement.key)).toEqual(
      ['LIGHTER', 'LUNA', 'APENFT', 'LIT', 'BTC'].map((code, n) => `poc-csv-1|kraken|TSYN${n}-AAAAA-AAAAAA|${code}|in`),
    );
  });

  it("leaves Trade Republic's symbols as they are", () => {
    const row: Record<(typeof TR_READ)[number], string> = {
      datetime: '2026-11-30T09:00:00.000Z',
      category: 'TRADING',
      type: 'BUY',
      asset_class: 'CRYPTO',
      symbol: 'LIGHTER',
      shares: '2',
      amount: '-10.00',
      fee: '',
      tax: '',
      currency: 'EUR',
      transaction_id: 'T1',
    };
    const file = readTradeRepublic(TR_READ, [TR_READ.map((column) => row[column])]);
    expect(file.movements.map((movement) => movement.coin)).toEqual(['LIGHTER']);
  });
});

// A plan made before the code map may hold Kraken's own code (the prototype import takes any ticker) and a stored
// Kraken import under it: the plan takes a movement under the mapped coin, else under Kraken's code when the plan
// holds that code and the code is no other catalogue coin's ticker (Kraken's LIT is not the list's LIT).
const fileOf = (...lines: string[]) => {
  const result = readExchangeFile([header, ...lines].join('\n'));
  if (!result.ok) throw new Error('unreadable ledger');
  return result.value;
};
const coin = (code: string): Coin => ({ id: code as CoinId, name: code, geckoId: code.toLowerCase(), decimals: 8 });
const planOf = (code: string) => aPlan({ coins: [BTC, coin(code)], split: split({ BTC: '100', [code]: '0' }) });
const keyOf = (n: number, code: string) => `poc-csv-1|kraken|TSYN${n}-AAAAA-AAAAAA|${code}|in`;
const storedOf = (code: string) =>
  anEntry({ id: testId(keyOf(0, code)), coin: code as CoinId, source: 'import-csv', venue: 'Kraken' });
const imported = (code: string, plan: Plan, ...lines: string[]) =>
  planExchangeImport(fileOf(...lines), { plan, entries: [storedOf(code)] }, CHOICES, LISBON);

describe('a plan that holds a Kraken code the list maps', () => {
  it.each(['LUNA', 'LIGHTER', 'APENFT', 'LIT'])('counts a stored %s import as imported earlier', (code) => {
    const plan = imported(code, planOf(code), ...trade(0, code));
    expect([plan.imported, plan.entries, plan.leftOut]).toEqual([1, [], []]);
  });

  it.each(['LUNA', 'LIGHTER', 'APENFT'])('takes later Kraken %s purchases under its own code', (code) => {
    const plan = imported(code, planOf(code), ...trade(0, code), ...trade(1, code));
    expect(plan.entries.map((entry) => [entry.id, entry.coin])).toEqual([[testId(keyOf(1, code)), code]]);
    expect(plan.leftOut).toEqual([]);
  });

  it("never takes Kraken's LIT into a plan's LIT, which is the list's Lighter, and takes LIGHTER there", () => {
    const plan = imported('LIT', planOf('LIT'), ...trade(1, 'LIT'), ...trade(2, 'LIGHTER'));
    expect(plan.entries.map((entry) => [entry.id, entry.coin])).toEqual([[testId(keyOf(2, 'LIGHTER')), 'LIT']]);
    expect(plan.leftOut.map((group) => [group.reason, group.by])).toEqual([
      ['not-in-plan', [{ key: 'Kraken LIT', count: 1, units: '2' }]],
    ]);
  });

  it('takes Kraken LUNA rows into a plan that holds LUNC, under the key Kraken’s code gives', () => {
    const plan = imported('BTC', planOf('LUNC'), ...trade(1, 'LUNA'));
    expect(plan.entries.map((entry) => [entry.id, entry.coin])).toEqual([[testId(keyOf(1, 'LUNA')), 'LUNC']]);
  });

  it('matches a LUNA withdrawal with a move the Log holds under LUNA', () => {
    const plan = planExchangeImport(
      fileOf(`"LSYN9-AAAAA-AAAAAA","WSYN9-AAAAA-AAAAAA","2026-11-30 09:00:00","withdrawal","","LUNA","-2","0"`),
      {
        plan: planOf('LUNA'),
        entries: [aMove({ coin: 'LUNA' as CoinId, date: date('2026-11-30'), units: units('2') })],
      },
      CHOICES,
      LISBON,
    );
    expect(plan.withdrawals).toEqual({ logged: [{ coin: 'LUNA', units: '2', count: 1 }], notLogged: [] });
  });

  it("never matches Kraken's LIT withdrawal with a move of the plan's LIT", () => {
    const plan = planExchangeImport(
      fileOf(`"LSYN9-AAAAA-AAAAAA","WSYN9-AAAAA-AAAAAA","2026-11-30 09:00:00","withdrawal","","LIT","-2","0"`),
      { plan: planOf('LIT'), entries: [aMove({ coin: 'LIT' as CoinId, date: date('2026-11-30'), units: units('2') })] },
      CHOICES,
      LISBON,
    );
    expect(plan.withdrawals).toEqual({ logged: [], notLogged: [{ coin: 'Kraken LIT', units: '2', count: 1 }] });
  });
});
