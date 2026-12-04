// Synthetic closes only, in stores and outputs under the system's temporary folder, outside this
// repository (ADR-0036, Reading of 2026-11-27). Every close carries the digits 73519 or 86420, which no
// count in these tests reaches, so a close in the output would show. Nothing here writes into
// packages/data/prices: the folder a test publishes into is a temporary copy of the repository's shape,
// the entry's refusal of the default --out runs with the flags passed in, and each entry test checks
// that the committed folder is unchanged.
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CalendarDate, Price } from '@proofofcalm/core';
import { DatasetIndexSchema, DatasetSchema, type StoreRow } from '@proofofcalm/data';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { format, main, outRefusal, runDataset } from './dataset.ts';
import { PairsSchema } from './pairs.ts';
import { writeStore } from './store.ts';

const root = fileURLToPath(new URL('../..', import.meta.url));

const rows = (...days: [string, string][]): StoreRow[] =>
  days.map(([date, close]) => ({ date: date as CalendarDate, close: close as Price }));

const pairs = PairsSchema.parse({
  BTC: { kraken: { EUR: 'XBTEUR' }, bitstamp: { EUR: 'btceur' } },
  ETH: { bitstamp: { EUR: 'etheur' } },
  SOL: { kraken: { EUR: 'SOLEUR', USD: 'SOLUSD' } },
});

// BTC: two two-source days, one Kraken-only day, one Bitstamp-only day; ETH: Bitstamp's closes only;
// SOL: Kraken's closes only.
async function synthetic(store: string): Promise<void> {
  await writeStore(
    store,
    'kraken',
    'BTC-EUR',
    rows(['2020-01-01', '73519.1'], ['2020-01-02', '73519.5'], ['2020-01-03', '73519.3']),
  );
  await writeStore(
    store,
    'bitstamp',
    'BTC-EUR',
    rows(['2020-01-01', '86420.2'], ['2020-01-02', '73519.5'], ['2020-01-04', '86420.4']),
  );
  await writeStore(store, 'bitstamp', 'ETH-EUR', rows(['2020-01-01', '86420.1']));
  await writeStore(store, 'kraken', 'SOL-EUR', rows(['2020-01-02', '73519.7'], ['2020-01-03', '73519.8']));
}

// The lines the writer may print: its closed set, nothing else.
const CLOSED = [
  /^dataset: \d+ coins, \d+ days, \d+ two-source, \d+ kraken only, \d+ revised, \d+ sources kept( \(dry: nothing written\))?$/,
  /^dataset refused: (usage|--store is inside this repository|--store is not a folder|--out is inside this repository|publishing is off|unexpected error)$/,
  /^dataset refused: \d+ committed days would vanish$/,
  /^dataset refused: \d+ committed coin files are missing$/,
  /^dataset refused: \d+ committed coin files differ from index\.json$/,
  /^dataset refused: committed coin files without index\.json$/,
  /^dataset refused: committed ([A-Z0-9]{1,12}-EUR|index)\.json is malformed$/,
  /^dataset refused: EUR-USD\.json is malformed$/,
  /^refused: closes\/(kraken|bitstamp)\/[A-Z0-9]{1,12}-(EUR|USD)\.csv (is malformed|cannot be read \([A-Z][A-Z0-9_]{0,31}\))$/,
];
const closed = (lines: readonly string[]) => lines.every((text) => CLOSED.some((pattern) => pattern.test(text)));

const listed = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).sort() : []);

const parseFile = (dir: string, name: string) => DatasetSchema.parse(JSON.parse(readFileSync(join(dir, name), 'utf8')));

describe('runDataset', () => {
  let temp: string;
  let store: string;
  let out: string;
  let printed: string[];
  const print = { out: (text: string) => printed.push(text), err: (text: string) => printed.push(text) };
  beforeEach(async () => {
    temp = mkdtempSync(join(tmpdir(), 'dataset-'));
    store = join(temp, 'store');
    out = join(temp, 'out');
    printed = [];
    await synthetic(store);
  });
  afterEach(() => rmSync(temp, { recursive: true, force: true }));

  it('writes each coin with a day, its name matching its coin, and an index of their first and last days', async () => {
    expect(await runDataset({ store, out, pairs, krakenOnly: false, dry: false }, print)).toBe(true);
    expect(readdirSync(out).sort()).toEqual(['BTC-EUR.json', 'index.json']);
    const btc = parseFile(out, 'BTC-EUR.json');
    expect(btc.coin).toBe('BTC');
    // The two-source mean, never one exchange's close unless the two are equal; no one-source day.
    expect(btc.days).toEqual([
      { date: '2020-01-01', close: '79969.65', sources: 2 },
      { date: '2020-01-02', close: expect.stringMatching(/^73519\.50*$/), sources: 2 },
    ]);
    const index = DatasetIndexSchema.parse(JSON.parse(readFileSync(join(out, 'index.json'), 'utf8')));
    expect(index).toEqual({ currency: 'EUR', coins: [{ coin: 'BTC', first: '2020-01-01', last: '2020-01-02' }] });
    expect(printed).toEqual(['dataset: 1 coins, 2 days, 2 two-source, 0 kraken only, 0 revised, 0 sources kept']);
    expect(closed(printed)).toBe(true);
  });

  it('writes one day per line, LF line endings and a final newline', async () => {
    await runDataset({ store, out, pairs, krakenOnly: true, dry: false }, print);
    for (const name of readdirSync(out)) {
      const text = readFileSync(join(out, name), 'utf8');
      expect(text).not.toContain('\r');
      expect(text.endsWith('}\n')).toBe(true);
    }
    const lines = readFileSync(join(out, 'BTC-EUR.json'), 'utf8').split('\n');
    expect(lines.filter((text) => text.trimStart().startsWith('{"date":'))).toHaveLength(3);
  });

  it('writes a Kraken-only day only with krakenOnly true, credited to Kraken, and never a Bitstamp-only day', async () => {
    expect(await runDataset({ store, out, pairs, krakenOnly: true, dry: false }, print)).toBe(true);
    expect(readdirSync(out).sort()).toEqual(['BTC-EUR.json', 'SOL-EUR.json', 'index.json']);
    const btc = parseFile(out, 'BTC-EUR.json');
    expect(btc.days.map((day) => day.date)).toEqual(['2020-01-01', '2020-01-02', '2020-01-03']);
    expect(btc.days[2]).toEqual({ date: '2020-01-03', close: '73519.3', sources: 1, only: 'kraken' });
    expect(parseFile(out, 'SOL-EUR.json').days.every((day) => day.only === 'kraken')).toBe(true);
    expect(printed).toEqual(['dataset: 2 coins, 5 days, 2 two-source, 3 kraken only, 0 revised, 0 sources kept']);
  });

  it('writes nothing on a dry run', async () => {
    expect(await runDataset({ store, out, pairs, krakenOnly: true, dry: true }, print)).toBe(true);
    expect(existsSync(out)).toBe(false);
    expect(printed).toEqual([
      'dataset: 2 coins, 5 days, 2 two-source, 3 kraken only, 0 revised, 0 sources kept (dry: nothing written)',
    ]);
  });

  it('refuses a committed coin whose day would vanish, and leaves every file as it is', async () => {
    mkdirSync(out);
    const eth = { coin: 'ETH', currency: 'EUR', days: [{ date: '2020-01-01', close: '86420.7', sources: 2 }] };
    writeFileSync(join(out, 'ETH-EUR.json'), `${JSON.stringify(eth)}\n`);
    const index = { currency: 'EUR', coins: [{ coin: 'ETH', first: '2020-01-01', last: '2020-01-01' }] };
    writeFileSync(join(out, 'index.json'), `${JSON.stringify(index)}\n`);
    writeFileSync(join(out, 'notes.txt'), 'kept\n');
    const before = listed(out).map((name) => readFileSync(join(out, name), 'utf8'));
    expect(await runDataset({ store, out, pairs, krakenOnly: false, dry: false }, print)).toBe(false);
    expect(printed).toEqual(['dataset refused: 1 committed days would vanish']);
    expect(listed(out)).toEqual(['ETH-EUR.json', 'index.json', 'notes.txt']);
    expect(listed(out).map((name) => readFileSync(join(out, name), 'utf8'))).toEqual(before);
  });

  it('refuses a coin file without index.json, one that holds no day too, and leaves every file', async () => {
    mkdirSync(out);
    writeFileSync(join(out, 'ETH-EUR.json'), `${JSON.stringify({ coin: 'ETH', currency: 'EUR', days: [] })}\n`);
    writeFileSync(join(out, 'notes.txt'), 'kept\n');
    expect(await runDataset({ store, out, pairs, krakenOnly: false, dry: false }, print)).toBe(false);
    expect(printed).toEqual(['dataset refused: committed coin files without index.json']);
    expect(readdirSync(out).sort()).toEqual(['ETH-EUR.json', 'notes.txt']);
  });

  it('stops on a malformed store file with the store’s own refusal and writes nothing', async () => {
    writeFileSync(join(store, 'closes', 'kraken', 'SOL-EUR.csv'), 'date,close\n2020-01-01,73519.86420,1\n');
    expect(await runDataset({ store, out, pairs, krakenOnly: true, dry: false }, print)).toBe(false);
    expect(printed).toEqual(['refused: closes/kraken/SOL-EUR.csv is malformed']);
    expect(existsSync(out)).toBe(false);
  });
});

// DCR and LIT have no Kraken EUR pair; LIT also has Bitstamp's EUR closes, which stay out (ADR-0036,
// Reading of 2026-12-04). The rates run to 2020-01-03, so DCR's 2020-01-04 waits for the next rates file.
describe('runDataset on a coin Kraken lists in US dollars only', () => {
  let temp: string;
  let store: string;
  let out: string;
  let printed: string[];
  const print = { out: (text: string) => printed.push(text), err: (text: string) => printed.push(text) };
  const usdPairs = PairsSchema.parse({
    DCR: { kraken: { USD: 'DCRUSD' } },
    LIT: { kraken: { USD: 'LIGHTERUSD' }, bitstamp: { EUR: 'liteur', USD: 'litusd' } },
  });
  const RATES =
    '{"base":"EUR","currency":"USD","days":[{"date":"2020-01-02","rate":"2"},{"date":"2020-01-03","rate":"1.25"}]}\n';
  const run = (extra: { pairs?: typeof usdPairs; krakenOnly?: boolean; dry?: boolean } = {}) =>
    runDataset(
      { store, out, pairs: extra.pairs ?? usdPairs, krakenOnly: extra.krakenOnly ?? true, dry: extra.dry ?? false },
      print,
    );
  const snapshot = () => listed(out).map((name) => `${name}\n${readFileSync(join(out, name), 'utf8')}`);
  beforeEach(async () => {
    temp = mkdtempSync(join(tmpdir(), 'dataset-usd-'));
    store = join(temp, 'store');
    out = join(temp, 'out');
    printed = [];
    await writeStore(
      store,
      'kraken',
      'DCR-USD',
      rows(['2020-01-02', '73519.2'], ['2020-01-03', '86420'], ['2020-01-04', '73519']),
    );
    await writeStore(store, 'kraken', 'LIT-USD', rows(['2020-01-03', '86420.5']));
    await writeStore(store, 'bitstamp', 'LIT-EUR', rows(['2020-01-02', '86420.1'], ['2020-01-03', '73519.9']));
    await writeStore(store, 'bitstamp', 'LIT-USD', rows(['2020-01-02', '86420.2']));
    mkdirSync(out);
    writeFileSync(join(out, 'EUR-USD.json'), RATES);
  });
  afterEach(() => rmSync(temp, { recursive: true, force: true }));

  it('writes a coin without a Kraken EUR pair from Kraken’s USD closes with from USD, and leaves LIT’s Bitstamp rows out', async () => {
    expect(await run()).toBe(true);
    expect(parseFile(out, 'DCR-EUR.json').days).toEqual([
      { date: '2020-01-02', close: '36759.6', sources: 1, only: 'kraken', from: 'USD' },
      { date: '2020-01-03', close: '69136', sources: 1, only: 'kraken', from: 'USD' },
    ]);
    expect(parseFile(out, 'LIT-EUR.json').days).toEqual([
      { date: '2020-01-03', close: '69136.4', sources: 1, only: 'kraken', from: 'USD' },
    ]);
    expect(readFileSync(join(out, 'EUR-USD.json'), 'utf8')).toBe(RATES);
    expect(printed).toEqual(['dataset: 2 coins, 3 days, 0 two-source, 3 kraken only, 0 revised, 0 sources kept']);
    expect(closed(printed)).toBe(true);
    // A converted day is a Kraken-only day: none while krakenOnly is off.
    rmSync(join(out, 'DCR-EUR.json'));
    rmSync(join(out, 'LIT-EUR.json'));
    rmSync(join(out, 'index.json'));
    printed = [];
    expect(await run({ krakenOnly: false })).toBe(true);
    expect(printed).toEqual(['dataset: 0 coins, 0 days, 0 two-source, 0 kraken only, 0 revised, 0 sources kept']);
  });

  it('writes no converted day without a rates file and refuses a malformed one', async () => {
    rmSync(join(out, 'EUR-USD.json'));
    expect(await run()).toBe(true);
    expect(listed(out)).toEqual(['index.json']);
    expect(printed).toEqual(['dataset: 0 coins, 0 days, 0 two-source, 0 kraken only, 0 revised, 0 sources kept']);
    const zero = '{"base":"EUR","currency":"USD","days":[{"date":"2020-01-02","rate":"0"}]}\n';
    for (const text of [zero, RATES.replace('USD', 'GBP'), '{', '[]']) {
      writeFileSync(join(out, 'EUR-USD.json'), text);
      const before = snapshot();
      for (const dry of [true, false]) {
        printed = [];
        expect(await run({ dry })).toBe(false);
        expect(printed).toEqual(['dataset refused: EUR-USD.json is malformed']);
        expect(closed(printed)).toBe(true);
        expect(snapshot()).toEqual(before);
      }
    }
  });

  const withEur = PairsSchema.parse({ ...usdPairs, DCR: { kraken: { EUR: 'DCREUR', USD: 'DCRUSD' } } });
  const converted = [
    { date: '2020-01-02', close: '36759.6', sources: 1, only: 'kraken', from: 'USD' },
    { date: '2020-01-03', close: '69136', sources: 1, only: 'kraken', from: 'USD' },
  ];

  it('keeps converting a coin Kraken lists in euros later before its first EUR close, refusing nothing', async () => {
    // The refuter's case: BTC in euros, DCR in US dollars, then DCR's EUR closes from its listing day.
    const repro = PairsSchema.parse({ BTC: { kraken: { EUR: 'XBTEUR' } }, DCR: { kraken: { USD: 'DCRUSD' } } });
    const listedLater = PairsSchema.parse({
      BTC: { kraken: { EUR: 'XBTEUR' } },
      DCR: { kraken: { EUR: 'DCREUR', USD: 'DCRUSD' } },
    });
    await writeStore(store, 'kraken', 'BTC-EUR', rows(['2020-01-02', '73519.1']));
    await writeStore(store, 'kraken', 'DCR-USD', rows(['2020-01-02', '73519.2'], ['2020-01-03', '86420']));
    writeFileSync(join(out, 'EUR-USD.json'), RATES.replace(']}', ',{"date":"2020-01-06","rate":"1.6"}]}'));
    expect(await run({ pairs: repro })).toBe(true);
    expect(parseFile(out, 'DCR-EUR.json').days).toEqual(converted);
    await writeStore(store, 'kraken', 'DCR-EUR', rows(['2020-01-06', '73519.6']));
    printed = [];
    expect(await run({ pairs: listedLater })).toBe(true);
    expect(printed).toEqual(['dataset: 2 coins, 4 days, 0 two-source, 4 kraken only, 0 revised, 0 sources kept']);
    expect(parseFile(out, 'DCR-EUR.json').days).toEqual([
      ...converted,
      { date: '2020-01-06', close: '73519.6', sources: 1, only: 'kraken' },
    ]);
  });

  it('keeps a committed from day as published once Kraken lists the coin in euros after it', async () => {
    expect(await run()).toBe(true);
    const lit = readFileSync(join(out, 'LIT-EUR.json'), 'utf8');
    // DCR's EUR closes start on its listing day, after the published dates, as Kraken's do.
    await writeStore(store, 'kraken', 'DCR-EUR', rows(['2020-01-05', '73519.5']));
    printed = [];
    expect(await run({ pairs: withEur })).toBe(true);
    expect(printed).toEqual(['dataset: 2 coins, 4 days, 0 two-source, 4 kraken only, 0 revised, 0 sources kept']);
    expect(parseFile(out, 'DCR-EUR.json').days).toEqual([
      ...converted,
      { date: '2020-01-05', close: '73519.5', sources: 1, only: 'kraken' },
    ]);
    expect(readFileSync(join(out, 'LIT-EUR.json'), 'utf8')).toBe(lit);
  });

  it('keeps a published from day that a later EUR close of its date overlaps, counted as a source kept', async () => {
    expect(await run()).toBe(true);
    await writeStore(store, 'kraken', 'DCR-EUR', rows(['2020-01-03', '73519.6'], ['2020-01-05', '73519.5']));
    printed = [];
    expect(await run({ pairs: withEur })).toBe(true);
    expect(printed).toEqual(['dataset: 2 coins, 4 days, 0 two-source, 4 kraken only, 0 revised, 1 sources kept']);
    expect(parseFile(out, 'DCR-EUR.json').days).toEqual([
      ...converted,
      { date: '2020-01-05', close: '73519.5', sources: 1, only: 'kraken' },
    ]);
  });

  it('gives a coin with both Kraken pairs and no committed from day no converted day', async () => {
    await writeStore(store, 'kraken', 'DCR-EUR', rows(['2020-01-03', '73519.6']));
    const eurOnly = [{ date: '2020-01-03', close: '73519.6', sources: 1, only: 'kraken' }];
    expect(await run({ pairs: withEur })).toBe(true);
    expect(parseFile(out, 'DCR-EUR.json').days).toEqual(eurOnly);
    // Its committed file holds no from day, so the next run reads its EUR closes alone again.
    printed = [];
    expect(await run({ pairs: withEur })).toBe(true);
    expect(parseFile(out, 'DCR-EUR.json').days).toEqual(eurOnly);
    expect(printed).toEqual(['dataset: 2 coins, 2 days, 0 two-source, 2 kraken only, 0 revised, 0 sources kept']);
  });

  it('stops on a malformed USD store file with the store’s refusal', async () => {
    writeFileSync(join(store, 'closes', 'kraken', 'DCR-USD.csv'), 'date,close\n2020-01-01,73519.86420,1\n');
    expect(await run()).toBe(false);
    expect(printed).toEqual(['refused: closes/kraken/DCR-USD.csv is malformed']);
    expect(closed(printed)).toBe(true);
    expect(listed(out)).toEqual(['EUR-USD.json']);
  });
});

// A refresh recomputes every past day; a committed date keeps its sources and its `only` on every path
// (C4: Kraken's close beside the two-source mean would reveal Bitstamp's), and no flag lets a committed
// day vanish or a committed coin file go missing.
describe('runDataset against the committed days', () => {
  let temp: string;
  let store: string;
  let out: string;
  let printed: string[];
  const print = { out: (text: string) => printed.push(text), err: (text: string) => printed.push(text) };
  // Each file in the output folder with its bytes.
  const snapshot = () => listed(out).map((name) => `${name}\n${readFileSync(join(out, name), 'utf8')}`);
  const run = (extra: { pairs?: typeof pairs; krakenOnly?: boolean; dry?: boolean } = {}) =>
    runDataset(
      { store, out, pairs: extra.pairs ?? pairs, krakenOnly: extra.krakenOnly ?? true, dry: extra.dry ?? false },
      print,
    );
  const withoutBitstamp = PairsSchema.parse({
    BTC: { kraken: { EUR: 'XBTEUR' } },
    SOL: { kraken: { EUR: 'SOLEUR', USD: 'SOLUSD' } },
  });

  // Committed: BTC 2020-01-01 and 2020-01-02 two-source, 2020-01-03 Kraken-only; SOL's two days Kraken-only.
  beforeEach(async () => {
    temp = mkdtempSync(join(tmpdir(), 'dataset-committed-'));
    store = join(temp, 'store');
    out = join(temp, 'out');
    printed = [];
    await synthetic(store);
    expect(await run()).toBe(true);
    printed = [];
  });
  afterEach(() => rmSync(temp, { recursive: true, force: true }));

  const quiet = () => {
    expect(closed(printed)).toBe(true);
    for (const digits of ['73519', '86420']) expect(printed.join('\n')).not.toContain(digits);
  };

  // The published rows stay byte for byte, on a dry run and a real run alike.
  const keepsPublished = async (line: string, extra: Parameters<typeof run>[0]) => {
    const before = snapshot();
    for (const flags of [{ dry: true }, {}]) {
      printed = [];
      expect(await run({ ...extra, ...flags })).toBe(true);
      expect(printed).toEqual([`${line}${flags.dry ? ' (dry: nothing written)' : ''}`]);
      quiet();
      expect(snapshot()).toEqual(before);
    }
  };

  // Refused before any write, on a dry run and a real run alike, with the one line given.
  const refusesUnchanged = async (line: string, extra: Parameters<typeof run>[0]) => {
    const before = snapshot();
    for (const dry of [true, false]) {
      printed = [];
      expect(await run({ ...extra, dry })).toBe(false);
      expect(printed).toEqual([line]);
      quiet();
      expect(snapshot()).toEqual(before);
    }
  };

  it('keeps committed two-source days that would become Kraken-only as published, and counts them', async () => {
    await keepsPublished('dataset: 2 coins, 5 days, 2 two-source, 3 kraken only, 0 revised, 2 sources kept', {
      pairs: withoutBitstamp,
    });
  });

  it('keeps a committed Kraken-only day that would become two-source as published, and counts it', async () => {
    await writeStore(
      store,
      'bitstamp',
      'BTC-EUR',
      rows(['2020-01-01', '86420.2'], ['2020-01-02', '73519.5'], ['2020-01-03', '86420.3']),
    );
    await keepsPublished('dataset: 2 coins, 5 days, 2 two-source, 3 kraken only, 0 revised, 1 sources kept', {});
  });

  it('refuses committed days that would vanish, counting them, and writes nothing, dry or real', async () => {
    // Without krakenOnly, BTC's 2020-01-03 and both of SOL's days have no entry.
    await refusesUnchanged('dataset refused: 3 committed days would vanish', { krakenOnly: false });
  });

  it('refuses a run in which a committed coin leaves the pairs, its committed days counted', async () => {
    await refusesUnchanged('dataset refused: 2 committed days would vanish', {
      pairs: PairsSchema.parse({ BTC: { kraken: { EUR: 'XBTEUR' }, bitstamp: { EUR: 'btceur' } } }),
    });
  });

  it('refuses a committed coin file that the committed index lists and the folder lacks, dry or real', async () => {
    rmSync(join(out, 'SOL-EUR.json'));
    await refusesUnchanged('dataset refused: 1 committed coin files are missing', {});
  });

  it('counts every missing committed coin file', async () => {
    rmSync(join(out, 'SOL-EUR.json'));
    rmSync(join(out, 'BTC-EUR.json'));
    await refusesUnchanged('dataset refused: 2 committed coin files are missing', {});
  });

  it('refuses a committed index that is not an index, and writes nothing', async () => {
    writeFileSync(join(out, 'index.json'), '{"currency":"EUR"}\n');
    await refusesUnchanged('dataset refused: committed index.json is malformed', {});
  });

  // A hand edit that would let a refresh write cut dates back with other sources (C4).
  const writeCoin = (coin: string, days: readonly unknown[]) =>
    writeFileSync(join(out, `${coin}-EUR.json`), format({ coin, currency: 'EUR' }, 'days', days));

  it('refuses coin files without index.json, dry or real', async () => {
    rmSync(join(out, 'index.json'));
    await refusesUnchanged('dataset refused: committed coin files without index.json', {});
  });

  it('refuses a coin file cut to its later days while index.json is untouched', async () => {
    writeCoin('BTC', parseFile(out, 'BTC-EUR.json').days.slice(1));
    await refusesUnchanged('dataset refused: 1 committed coin files differ from index.json', {});
  });

  it('refuses a coin file cut to its earlier days while index.json is untouched', async () => {
    writeCoin('SOL', parseFile(out, 'SOL-EUR.json').days.slice(0, 1));
    await refusesUnchanged('dataset refused: 1 committed coin files differ from index.json', {});
  });

  it('refuses a coin file the index does not list, an index edited with a cut file included', async () => {
    writeCoin('ETH', [{ date: '2020-01-01', close: '86420.1', sources: 1, only: 'bitstamp' }]);
    await refusesUnchanged('dataset refused: 1 committed coin files differ from index.json', {});
    const index = DatasetIndexSchema.parse(JSON.parse(readFileSync(join(out, 'index.json'), 'utf8')));
    const coins = index.coins.filter(({ coin }) => coin !== 'SOL');
    writeFileSync(join(out, 'index.json'), format({ currency: 'EUR' }, 'coins', coins));
    await refusesUnchanged('dataset refused: 2 committed coin files differ from index.json', {});
  });

  it('writes an untouched committed folder as before', async () => {
    await keepsPublished('dataset: 2 coins, 5 days, 2 two-source, 3 kraken only, 0 revised, 0 sources kept', {});
  });

  it('writes a changed close whose day keeps its sources, counts it revised, and appends new dates', async () => {
    await writeStore(
      store,
      'kraken',
      'BTC-EUR',
      rows(['2020-01-01', '73519.9'], ['2020-01-02', '73519.5'], ['2020-01-03', '73519.3'], ['2020-01-05', '73519.6']),
    );
    expect(await run()).toBe(true);
    expect(parseFile(out, 'BTC-EUR.json').days).toEqual([
      { date: '2020-01-01', close: '79970.05', sources: 2 },
      { date: '2020-01-02', close: expect.stringMatching(/^73519\.50*$/), sources: 2 },
      { date: '2020-01-03', close: '73519.3', sources: 1, only: 'kraken' },
      { date: '2020-01-05', close: '73519.6', sources: 1, only: 'kraken' },
    ]);
    expect(printed).toEqual(['dataset: 2 coins, 6 days, 2 two-source, 4 kraken only, 1 revised, 0 sources kept']);
    quiet();
  });

  it('counts a close written otherwise but equal as a decimal as nothing, and keeps its committed text', async () => {
    await writeStore(store, 'kraken', 'SOL-EUR', rows(['2020-01-02', '73519.70'], ['2020-01-03', '73519.8']));
    const before = snapshot();
    expect(await run()).toBe(true);
    expect(printed).toEqual(['dataset: 2 coins, 5 days, 2 two-source, 3 kraken only, 0 revised, 0 sources kept']);
    expect(snapshot()).toEqual(before);
  });

  it('keeps a changed source and counts a revision apart in one run', async () => {
    await writeStore(store, 'kraken', 'SOL-EUR', rows(['2020-01-02', '73519.6'], ['2020-01-03', '73519.8']));
    expect(await run({ pairs: withoutBitstamp })).toBe(true);
    expect(printed).toEqual(['dataset: 2 coins, 5 days, 2 two-source, 3 kraken only, 1 revised, 2 sources kept']);
    expect(
      parseFile(out, 'BTC-EUR.json')
        .days.slice(0, 2)
        .map((day) => day.sources),
    ).toEqual([2, 2]);
    expect(parseFile(out, 'SOL-EUR.json').days[0]).toEqual({
      date: '2020-01-02',
      close: '73519.6',
      sources: 1,
      only: 'kraken',
    });
  });

  it('refuses a committed coin file that is not a dataset, naming the file only', async () => {
    writeFileSync(join(out, 'ETH-EUR.json'), '{}\n');
    const before = snapshot();
    expect(await run()).toBe(false);
    expect(printed).toEqual(['dataset refused: committed ETH-EUR.json is malformed']);
    expect(snapshot()).toEqual(before);
  });

  it('refuses a malformed committed coin file on a dry run too, and never overwrites or removes it', async () => {
    // A person restores such a file from its last commit in a pull request.
    for (const text of ['{}\n', '{"coin":"ETH",\n']) {
      writeFileSync(join(out, 'ETH-EUR.json'), text);
      await refusesUnchanged('dataset refused: committed ETH-EUR.json is malformed', { krakenOnly: false });
    }
  });
});

describe('outRefusal', () => {
  // A copy of the repository's shape: a root git recognises as a checkout, with packages/data in it.
  let repository: string;
  let prices: string;
  beforeEach(() => {
    repository = mkdtempSync(join(tmpdir(), 'dataset-repository-'));
    mkdirSync(join(repository, '.git'));
    mkdirSync(join(repository, 'packages', 'data'), { recursive: true });
    prices = join(repository, 'packages', 'data', 'prices');
  });
  afterEach(() => rmSync(repository, { recursive: true, force: true }));

  it('refuses the prices folder while the repository flag is off, and allows it when on', async () => {
    expect(outRefusal(prices, { repository: false, dry: false }, repository)).toBe('publishing is off');
    expect(outRefusal(prices, { repository: true, dry: false }, repository)).toBeUndefined();
    const store = join(repository, '..', `${repository.split(/[\\/]/).at(-1)}-store`);
    try {
      await synthetic(store);
      expect(
        await runDataset({ store, out: prices, pairs, krakenOnly: false, dry: false }, { out() {}, err() {} }),
      ).toBe(true);
      expect(readdirSync(prices).sort()).toEqual(['BTC-EUR.json', 'index.json']);
    } finally {
      rmSync(store, { recursive: true, force: true });
    }
  });

  it('allows a dry run aimed at the prices folder, since it writes nothing', () => {
    expect(outRefusal(prices, { repository: false, dry: true }, repository)).toBeUndefined();
  });

  it('refuses any other folder inside the repository, whatever the flags', () => {
    for (const out of [join(repository, 'packages', 'data'), join(prices, 'nested'), join(repository, 'prices')]) {
      expect(outRefusal(out, { repository: true, dry: false }, repository)).toBe('--out is inside this repository');
    }
  });

  it('allows a folder outside the repository whatever the flags', () => {
    const outside = mkdtempSync(join(tmpdir(), 'dataset-outside-'));
    try {
      expect(outRefusal(join(outside, 'prices'), { repository: false, dry: false }, repository)).toBeUndefined();
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });
});

// The entry as it is run by hand (README.md, Dataset).
const dataset = (...args: string[]) =>
  spawnSync(process.execPath, ['--import', './tools/data/hooks.ts', 'tools/data/dataset.ts', ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 20_000,
  });

// The committed dataset, which no test may write: each file's name, size and modification time.
const PRICES = join(root, 'packages', 'data', 'prices');
const committed = () =>
  listed(PRICES).map((name) => {
    const stats = statSync(join(PRICES, name));
    return `${name} ${stats.size} ${stats.mtimeMs}`;
  });

describe('the entry', () => {
  let temp: string;
  let store: string;
  let before: string[];
  beforeEach(async () => {
    temp = mkdtempSync(join(tmpdir(), 'dataset-entry-'));
    store = join(temp, 'store');
    await synthetic(store);
    before = committed();
  });
  afterEach(() => {
    rmSync(temp, { recursive: true, force: true });
    expect(committed()).toEqual(before);
  });

  // In process, with the flags passed in: the default --out is the real prices folder, which the switch
  // as committed would let a run write.
  it('refuses the prices folder while publishing is off, before any write', async () => {
    const printed: string[] = [];
    const print = { out: (text: string) => printed.push(text), err: (text: string) => printed.push(text) };
    expect(await main(['--store', store], print, { repository: false, krakenOnly: true })).toBe(1);
    expect(printed).toEqual(['dataset refused: publishing is off']);
    expect(await main(['--store', store, '--out', PRICES], print, { repository: false, krakenOnly: true })).toBe(1);
    expect(printed).toEqual(['dataset refused: publishing is off', 'dataset refused: publishing is off']);
  });

  it('takes krakenOnly from the flags it is given', async () => {
    const printed: string[] = [];
    const print = { out: (text: string) => printed.push(text), err: (text: string) => printed.push(text) };
    const out = join(temp, 'out');
    expect(await main(['--store', store, '--out', out], print, { repository: false, krakenOnly: false })).toBe(0);
    expect(await main(['--store', store, '--out', out], print, { repository: false, krakenOnly: true })).toBe(0);
    expect(closed(printed)).toBe(true);
    expect(printed[0]).toMatch(/, 0 kraken only, /);
    expect(printed[1]).toMatch(/, [1-9]\d* kraken only, /);
  });

  it('refuses committed days that would vanish with no flag, and knows no --sources-change or --drop-days', async () => {
    const printed: string[] = [];
    const print = { out: (text: string) => printed.push(text), err: (text: string) => printed.push(text) };
    const out = join(temp, 'out');
    const args = ['--store', store, '--out', out];
    expect(await main(args, print, { repository: false, krakenOnly: true })).toBe(0);
    const before = listed(out).map((name) => readFileSync(join(out, name), 'utf8'));
    expect(await main(args, print, { repository: false, krakenOnly: false })).toBe(1);
    expect(printed[1]).toBe('dataset refused: 3 committed days would vanish');
    // No flag changes a published day's sources or lets a published day go (C4): each is a usage error.
    for (const flag of ['--sources-change', '--drop-days']) {
      expect(await main([...args, flag], print, { repository: false, krakenOnly: false })).toBe(1);
      expect(printed.at(-1)).toBe('dataset refused: usage');
    }
    expect(printed).toHaveLength(4);
    expect(listed(out).map((name) => readFileSync(join(out, name), 'utf8'))).toEqual(before);
    expect(closed(printed)).toBe(true);
  });

  it('refuses a missing committed coin file on stderr with exit 1, dry or real', { timeout: 30_000 }, async () => {
    const out = join(temp, 'out');
    const silent = { out: () => {}, err: () => {} };
    expect(await main(['--store', store, '--out', out], silent, { repository: false, krakenOnly: true })).toBe(0);
    rmSync(join(out, 'SOL-EUR.json'));
    const before = listed(out).map((name) => readFileSync(join(out, name), 'utf8'));
    for (const dry of [['--dry'], []]) {
      const result = dataset('--store', store, '--out', out, ...dry);
      expect(result.stdout).toBe('');
      expect(result.stderr).toBe('dataset refused: 1 committed coin files are missing\n');
      expect(result.status).toBe(1);
    }
    expect(listed(out).map((name) => readFileSync(join(out, name), 'utf8'))).toEqual(before);
  });

  it('prints only lines of its closed set and never a close', { timeout: 30_000 }, () => {
    const result = dataset('--store', store, '--out', join(temp, 'out'));
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    const lines = result.stdout.split('\n').filter((text) => text !== '');
    expect(lines).toHaveLength(1);
    expect(closed(lines)).toBe(true);
    for (const digits of ['73519', '86420']) expect(result.stdout).not.toContain(digits);
    expect(readdirSync(join(temp, 'out')).length).toBeGreaterThan(0);
  });

  it.each([
    ['no arguments', () => [], 'usage'],
    ['a positional', () => ['--store', store, 'extra'], 'usage'],
    [
      'a store inside this repository',
      () => ['--store', join(root, 'node_modules', '.dataset-store')],
      '--store is inside this repository',
    ],
    ['a store that is not a folder', () => ['--store', join(temp, 'no-such-folder')], '--store is not a folder'],
    [
      'an out elsewhere in this repository',
      () => ['--store', store, '--out', join(root, 'node_modules', '.dataset-out')],
      '--out is inside this repository',
    ],
  ])('refuses %s', { timeout: 30_000 }, (_, args, reason) => {
    const result = dataset(...args());
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe(`dataset refused: ${reason}\n`);
    expect(result.status).toBe(1);
  });
});
