import { describe, expect, it } from 'vitest';
import { aPlan } from '../../../test/builders';
import type { CoinId } from '../../schema/ids';
import type { Movement } from './kraken';
import { leftOutBefore } from './plan';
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

  it("reads Kraken's own LIT under its exchange's name, never as the list's LIT", () => {
    expect(movementsOf('LIT').map((movement) => movement.coin)).toEqual(['Kraken LIT']);
  });

  it('imports LIGHTER rows into a plan that holds LIT and leaves Kraken LIT rows out of it', () => {
    const plan = aPlan({ coins: [{ id: 'LIT' as CoinId, name: 'Lighter', geckoId: 'lighter', decimals: 8 }] });
    const [lighter, lit] = movementsOf('LIGHTER', 'LIT');
    expect([lighter, lit].map((movement) => movement && leftOutBefore(plan, movement))).toEqual([null, 'not-in-plan']);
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
