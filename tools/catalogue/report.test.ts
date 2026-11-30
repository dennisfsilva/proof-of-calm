import { describe, expect, it } from 'vitest';

import type { Proposal } from './propose.ts';
import { report } from './report.ts';

const empty: Proposal = { enter: [], retire: [], restore: [], drift: [], needsHuman: [], pairs: {}, decimals: {} };

describe('report: the review’s lines for the operator', () => {
  it('prints each change with its position, and 1 decimal in the singular', () => {
    const proposal: Proposal = {
      ...empty,
      enter: [
        { position: 3, coin: { id: 'AAA', name: 'Aaa', geckoId: 'aaa', decimals: 1 } },
        { position: 4, coin: { id: 'BBB', name: 'Bbb', geckoId: 'bbb', decimals: 0 }, bitstamp: 'Bbb' },
        { position: 5, coin: { id: 'CCC', name: 'Ccc', geckoId: 'ccc', decimals: 3 } },
      ],
      restore: [{ id: 'DDD', position: 9 }],
      retire: [{ id: 'EEE', date: '2026-11-30', why: 'position 130' }],
      drift: ['FFF: CoinGecko now gives GGG, “Ggg”'],
      needsHuman: ['position 7, hhh: another listed coin also has the symbol HHH'],
    };
    expect(report(proposal)).toEqual([
      'enter 3 AAA "Aaa" aaa, 1 decimal',
      'enter 4 BBB "Bbb" bbb, 0 decimals, Bitstamp "Bbb"',
      'enter 5 CCC "Ccc" ccc, 3 decimals',
      'restore 9 DDD',
      'retire EEE 2026-11-30: position 130',
      'drift FFF: CoinGecko now gives GGG, “Ggg”',
      'needs a human: position 7, hhh: another listed coin also has the symbol HHH',
    ]);
  });

  it('prints nothing for an empty proposal', () => {
    expect(report(empty)).toEqual([]);
  });
});
