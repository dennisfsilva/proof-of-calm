import { describe, expect, it } from 'vitest';
import { aMove, anEntry, aPlan, BTC, date, money, split, units } from '../../../test/builders';
import { CHOICES, LISBON, testId } from '../../../test/exchange/plan-fixture';
import type { Coin } from '../../schema/coin';
import type { Entry } from '../../schema/entry';
import type { CoinId } from '../../schema/ids';
import type { Plan } from '../../schema/plan';
import type { Movement } from './kraken';
import { KRAKEN_HELD_CODES } from './kraken-types';
import { leftOutBefore, planExchangeImport } from './plan';
import { importRemedies } from './plan-remedy';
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
    const lighter = aPlan({
      coins: [BTC, { ...coin('LIT'), geckoId: 'lighter' }],
      split: split({ BTC: '100', LIT: '0' }),
    });
    const plan = imported('LIT', lighter, ...trade(1, 'LIT'), ...trade(2, 'LIGHTER'));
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

// A coin's identity is the plan's CoinGecko id (docs/DOMAIN.md §3.13): a movement under the list's ticker goes to the
// plan's coin under it only when the list holds that ticker under the same id, or does not hold the ticker at all.
const LIST = [
  { id: 'BTC' as CoinId, geckoId: 'bitcoin' },
  { id: 'LIT' as CoinId, geckoId: 'lighter' },
  { id: 'LUNC' as CoinId, geckoId: 'terra-luna' },
];
const LITENTRY: Coin = { id: 'LIT' as CoinId, name: 'Litentry', geckoId: 'litentry', decimals: 8 };
const LIGHTER: Coin = { id: 'LIT' as CoinId, name: 'Lighter', geckoId: 'lighter', decimals: 8 };
const withLit = (lit: Coin, ...more: Coin[]) =>
  aPlan({
    coins: [BTC, lit, ...more],
    split: split({ BTC: '100', LIT: '0', ...Object.fromEntries(more.map((each) => [each.id, '0'])) }),
  });
const listed = { ...LISBON, list: LIST };
const withdrawal = (asset: string) =>
  `"LSYN9-AAAAA-AAAAAA","WSYN9-AAAAA-AAAAAA","2026-11-30 09:00:00","withdrawal","","${asset}","-2","0"`;

describe("a plan coin whose CoinGecko id is not the list's under its ticker", () => {
  it('leaves Kraken LIGHTER rows out of a plan whose LIT is Litentry', () => {
    const plan = planExchangeImport(
      fileOf(...trade(0, 'LIGHTER')),
      { plan: withLit(LITENTRY), entries: [] },
      CHOICES,
      listed,
    );
    expect(plan.entries).toEqual([]);
    expect(plan.leftOut.map((group) => [group.reason, group.by])).toEqual([
      ['not-in-plan', [{ key: 'LIT', count: 1, units: '2' }]],
    ]);
  });

  it('takes Kraken LIGHTER rows into a plan whose LIT is Lighter', () => {
    const plan = planExchangeImport(
      fileOf(...trade(0, 'LIGHTER')),
      { plan: withLit(LIGHTER), entries: [] },
      CHOICES,
      listed,
    );
    expect(plan.entries.map((entry) => entry.coin)).toEqual(['LIT']);
    expect(plan.leftOut).toEqual([]);
  });

  it('takes a coin the list does not hold under the plan’s own id', () => {
    const zzz: Coin = { id: 'ZZZ' as CoinId, name: 'Zed', geckoId: 'zed', decimals: 8 };
    const plan = planExchangeImport(
      fileOf(...trade(0, 'ZZZ')),
      { plan: withLit(LIGHTER, zzz), entries: [] },
      CHOICES,
      listed,
    );
    expect(plan.entries.map((entry) => entry.coin)).toEqual(['ZZZ']);
  });

  it.each(['LUNA', 'LIGHTER', 'APENFT'])('still takes Kraken %s rows under a plan coin of its own code', (code) => {
    const plan = imported(code, planOf(code), ...trade(0, code), ...trade(1, code));
    const again = planExchangeImport(
      fileOf(...trade(0, code), ...trade(1, code)),
      { plan: planOf(code), entries: [storedOf(code)] },
      CHOICES,
      listed,
    );
    expect(again.entries).toEqual(plan.entries);
    expect(again.entries.map((entry) => entry.coin)).toEqual([code]);
  });

  it('takes Kraken LIGHTER rows under a plan coin LIGHTER beside a Litentry LIT', () => {
    const held = coin('LIGHTER');
    const plan = planExchangeImport(
      fileOf(...trade(0, 'LIGHTER')),
      { plan: withLit(LITENTRY, held), entries: [] },
      CHOICES,
      listed,
    );
    expect(plan.entries.map((entry) => entry.coin)).toEqual(['LIGHTER']);
  });

  it('leaves a Lighter withdrawal out of a plan whose LIT is Litentry, with no move to record', () => {
    const plan = planExchangeImport(
      fileOf(...trade(0, 'LIGHTER'), withdrawal('LIGHTER')),
      {
        plan: withLit(LITENTRY),
        entries: [aMove({ coin: 'LIT' as CoinId, date: date('2026-11-30'), units: units('2') })],
      },
      CHOICES,
      listed,
    );
    // The withdrawal is neither matched nor asked for: a 2 LIT move would be Litentry's. It is counted with the other
    // LIGHTER rows, which the preview names in one line with no remedy.
    expect(plan.withdrawals).toEqual({ logged: [], notLogged: [] });
    expect(plan.leftOut.map((group) => [group.reason, group.by])).toEqual([
      ['not-in-plan', [{ key: 'LIT', count: 2, units: '4' }]],
    ]);
  });

  it('still asks for a move of every other withdrawal with no move in the Log', () => {
    const second = `"LSYN8-AAAAA-AAAAAA","WSYN8-AAAAA-AAAAAA","2026-11-30 10:00:00","withdrawal","","LIT","-3","0"`;
    const litentry = planExchangeImport(
      fileOf(withdrawal('LIGHTER'), second),
      { plan: withLit(LITENTRY), entries: [] },
      CHOICES,
      listed,
    );
    expect(litentry.withdrawals).toEqual({ logged: [], notLogged: [{ coin: 'Kraken LIT', units: '3', count: 1 }] });
    expect(litentry.leftOut.map((group) => [group.reason, group.by])).toEqual([
      ['not-in-plan', [{ key: 'LIT', count: 1, units: '2' }]],
    ]);
    const lighter = planExchangeImport(
      fileOf(withdrawal('LIGHTER')),
      { plan: withLit(LIGHTER), entries: [] },
      CHOICES,
      listed,
    );
    expect(lighter.withdrawals).toEqual({ logged: [], notLogged: [{ coin: 'LIT', units: '2', count: 1 }] });
    expect(lighter.leftOut).toEqual([]);
  });

  it('matches a Lighter withdrawal with a move of a Lighter LIT', () => {
    const plan = planExchangeImport(
      fileOf(withdrawal('LIGHTER')),
      {
        plan: withLit(LIGHTER),
        entries: [aMove({ coin: 'LIT' as CoinId, date: date('2026-11-30'), units: units('2') })],
      },
      CHOICES,
      listed,
    );
    expect(plan.withdrawals).toEqual({ logged: [{ coin: 'LIT', units: '2', count: 1 }], notLogged: [] });
  });

  it("leaves Trade Republic's LIT out of a plan whose LIT is Litentry", () => {
    const row: Record<(typeof TR_READ)[number], string> = {
      datetime: '2026-11-30T09:00:00.000Z',
      category: 'TRADING',
      type: 'BUY',
      asset_class: 'CRYPTO',
      symbol: 'LIT',
      shares: '2',
      amount: '-10.00',
      fee: '',
      tax: '',
      currency: 'EUR',
      transaction_id: 'T1',
    };
    const file = readTradeRepublic(TR_READ, [TR_READ.map((column) => row[column])]);
    const [movement] = file.movements;
    expect(movement && leftOutBefore(withLit(LITENTRY), movement, LIST)).toBe('not-in-plan');
    expect(movement && leftOutBefore(withLit(LIGHTER), movement, LIST)).toBeNull();
  });

  it('asks no delete of a Litentry entry for a Lighter purchase on its date, as the plan leaves the purchase out', () => {
    const hand = anEntry({
      coin: 'LIT' as CoinId,
      kind: 'extra',
      slot: null,
      date: date('2026-11-30'),
      amount: money('10'),
      units: units('2'),
    });
    const stored = { plan: withLit(LITENTRY), entries: [hand] };
    const remedies = (context: typeof LISBON) => importRemedies(fileOf(...trade(0, 'LIGHTER')), stored, false, context);
    expect([...remedies(LISBON).recorded]).toEqual([hand.id]);
    expect([...remedies(listed).recorded]).toEqual([]);
  });

  it("reads the plan's LIT by its ticker alone when no list is given, as before", () => {
    const plan = planExchangeImport(
      fileOf(...trade(0, 'LIGHTER')),
      { plan: withLit(LITENTRY), entries: [] },
      CHOICES,
      LISBON,
    );
    expect(plan.entries.map((entry) => entry.coin)).toEqual(['LIT']);
  });
});

// Under Kraken's own code a plan takes the coin the code names only as that coin (the list's id) or under the code in
// lower case, the id the DCA plan page gives a ticker it names with none (docs/DOMAIN.md §3.13): CoinGecko's Terra
// (`terra-luna-2`) held as LUNA is another coin than Kraken's LUNA, which is Terra Luna Classic.
const terra = (geckoId: string) =>
  aPlan({ coins: [BTC, { ...coin('LUNA'), name: 'Terra', geckoId }], split: split({ BTC: '100', LUNA: '0' }) });
const lunaMove = aMove({ coin: 'LUNA' as CoinId, date: date('2026-11-30'), units: units('2') });

describe("a plan coin under Kraken's own code whose CoinGecko id is another coin's", () => {
  it('leaves Kraken LUNA rows out of a plan whose LUNA is Terra, storing none and matching or asking no move', () => {
    const plan = planExchangeImport(
      fileOf(...trade(0, 'LUNA'), withdrawal('LUNA')),
      { plan: terra('terra-luna-2'), entries: [lunaMove] },
      CHOICES,
      listed,
    );
    expect(plan.entries).toEqual([]);
    expect(plan.withdrawals).toEqual({ logged: [], notLogged: [] });
    expect(plan.leftOut.map((group) => [group.reason, group.by])).toEqual([
      ['not-in-plan', [{ key: 'LUNC', count: 2, units: '4' }]],
    ]);
  });

  it('two imports store nothing under a Terra LUNA, as one', () => {
    const stored = (entries: readonly Entry[]) => ({ plan: terra('terra-luna-2'), entries: [...entries, lunaMove] });
    const first = planExchangeImport(fileOf(...trade(0, 'LUNA')), stored([]), CHOICES, listed);
    const whole = fileOf(...trade(0, 'LUNA'), ...trade(1, 'LUNA'), withdrawal('LUNA'));
    const second = planExchangeImport(whole, stored(first.entries), CHOICES, listed);
    expect([first.entries, second.entries, second.withdrawals]).toEqual([[], [], { logged: [], notLogged: [] }]);
  });

  it('keeps an entry an earlier import stored under a Terra LUNA, counts it imported, adds no later LUNA row', () => {
    const plan = planExchangeImport(
      fileOf(...trade(0, 'LUNA'), ...trade(1, 'LUNA')),
      { plan: terra('terra-luna-2'), entries: [storedOf('LUNA')] },
      CHOICES,
      listed,
    );
    expect([plan.imported, plan.entries]).toEqual([1, []]);
    expect(plan.leftOut.map((group) => [group.reason, group.by])).toEqual([
      ['not-in-plan', [{ key: 'LUNC', count: 1, units: '2' }]],
    ]);
  });

  it('asks no delete of a Terra LUNA hand entry for a Classic purchase on its date', () => {
    const hand = anEntry({
      coin: 'LUNA' as CoinId,
      kind: 'extra',
      slot: null,
      date: date('2026-11-30'),
      amount: money('10'),
      units: units('2'),
    });
    const stored = { plan: terra('terra-luna-2'), entries: [hand] };
    expect([...importRemedies(fileOf(...trade(0, 'LUNA')), stored, false, listed).recorded]).toEqual([]);
  });

  it.each(['terra-luna', 'luna'])('takes Kraken LUNA rows into a plan LUNA held as %s', (geckoId) => {
    const plan = planExchangeImport(
      fileOf(...trade(0, 'LUNA'), withdrawal('LUNA')),
      { plan: terra(geckoId), entries: [lunaMove] },
      CHOICES,
      listed,
    );
    expect(plan.entries.map((entry) => entry.coin)).toEqual(['LUNA']);
    expect(plan.withdrawals).toEqual({ logged: [{ coin: 'LUNA', units: '2', count: 1 }], notLogged: [] });
  });

  it('takes LIGHTER and APENFT under their own codes and ids, and leaves another id out', () => {
    const list = { ...listed, list: [...LIST, { id: 'NFT' as CoinId, geckoId: 'apenft' }] };
    const own = (code: string, geckoId: string) =>
      aPlan({ coins: [BTC, { ...coin(code), geckoId }], split: split({ BTC: '100', [code]: '0' }) });
    const take = (code: string, geckoId: string) =>
      planExchangeImport(fileOf(...trade(0, code)), { plan: own(code, geckoId), entries: [] }, CHOICES, list).entries
        .length;
    expect([
      take('LIGHTER', 'lighter'),
      take('APENFT', 'apenft'),
      take('LIGHTER', 'litentry'),
      take('APENFT', 'ape'),
    ]).toEqual([1, 1, 0, 0]);
  });
});
