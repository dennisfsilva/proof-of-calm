// The dataset as committed in packages/data/prices (README.md, The dataset): empty while the repository
// flag is off; once it is on, every coin file well formed and listed in the index with its first and
// last day, and every one-source day Kraken's (ADR-0036, Reading of 2026-11-30): a day where Bitstamp's
// or Coinbase's is the only close is never published; and the ECB rates file of each FxCurrencySchema
// currency, `EUR-<CUR>.json`, beside them (tools/data/README.md, ECB), reaching to within RATE_CARRY_DAYS
// of the latest close, so convertCloses drops none. The check itself is proven on synthetic folders
// under the system's temporary folder, so it holds before the first file is committed.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addDays, type CalendarDate, maxDate, RATE_CARRY_DAYS } from '@proofofcalm/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PUBLISH } from './publish';
import { DatasetIndexSchema, DatasetSchema, FxCurrencySchema, FxFileSchema } from './schema';

const PRICES = fileURLToPath(new URL('../prices', import.meta.url));

const listed = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).sort() : []);

/** What is wrong with a dataset folder, one line per problem; none for a well-formed one. */
function problems(dir: string): string[] {
  const found: string[] = [];
  const read = (name: string): unknown => {
    const text = readFileSync(join(dir, name), 'utf8');
    if (text.includes('\r') || !text.endsWith('\n')) found.push(`${name}: not LF with a final newline`);
    return JSON.parse(text);
  };
  const names = listed(dir);
  if (!names.includes('index.json')) return [...found, 'no index.json'];
  const index = DatasetIndexSchema.safeParse(read('index.json'));
  if (!index.success) return [...found, 'index.json: malformed'];
  for (const currency of FxCurrencySchema.options) {
    if (!names.includes(`EUR-${currency}.json`)) found.push(`EUR-${currency}.json: missing`);
  }
  const [lastClose, ...lasts] = index.data.coins.map((entry) => entry.last);
  const latest = lastClose === undefined ? undefined : maxDate(lastClose, ...lasts);
  // A converted day is written only once EUR-USD.json holds a rate dated on or after it.
  const usd = names.includes('EUR-USD.json')
    ? FxFileSchema.safeParse(JSON.parse(readFileSync(join(dir, 'EUR-USD.json'), 'utf8')))
    : undefined;
  const usdLast = usd?.success === true ? usd.data.days.at(-1)?.date : undefined;
  const coins: { coin: string; first: string; last: string }[] = [];
  for (const name of names.filter((entry) => entry !== 'index.json')) {
    const currency = FxCurrencySchema.safeParse(/^EUR-([A-Z]{3})\.json$/.exec(name)?.[1]);
    if (currency.success) {
      const rates = FxFileSchema.safeParse(read(name));
      if (!rates.success) found.push(`${name}: not a rates file`);
      else if (rates.data.currency !== currency.data) found.push(`${name}: names another currency`);
      else if (latest !== undefined) {
        // convertCloses leaves out a close more than RATE_CARRY_DAYS after the last rate day.
        const end = rates.data.days.at(-1)?.date;
        if (end === undefined) found.push(`${name}: no rate day, the latest close is on ${latest}`);
        else if (addDays(end, RATE_CARRY_DAYS) < latest)
          found.push(`${name}: ends on ${end}, more than ${RATE_CARRY_DAYS} days before the latest close on ${latest}`);
      }
      continue;
    }
    const coin = /^([A-Z0-9]{1,12})-EUR\.json$/.exec(name)?.[1];
    const dataset = coin === undefined ? undefined : DatasetSchema.safeParse(read(name));
    if (dataset?.success !== true) {
      found.push(`${name}: not a dataset file`);
      continue;
    }
    const { days } = dataset.data;
    if (dataset.data.coin !== coin) found.push(`${name}: names another coin`);
    if (days.some((day) => day.sources === 1 && day.only !== 'kraken'))
      found.push(`${name}: a one-source day not Kraken's`);
    if (days.some((day) => day.from !== undefined && (usdLast === undefined || day.date > usdLast)))
      found.push(`${name}: a converted day after EUR-USD.json's last day`);
    const [first, last] = [days[0]?.date, days.at(-1)?.date];
    if (first === undefined || last === undefined) found.push(`${name}: no day`);
    else coins.push({ coin: dataset.data.coin, first, last });
  }
  if (JSON.stringify(index.data.coins) !== JSON.stringify(coins)) found.push('index.json: does not list the files');
  return found;
}

describe('packages/data/prices', () => {
  // Parses about 10 MB: 0.2 s alone and 2 s under the full suite here, so 20 s covers CI's coverage run.
  it('holds no file while the repository flag is off, and only well-formed files once it is on', {
    timeout: 20_000,
  }, () => {
    if (PUBLISH.repository) expect(problems(PRICES)).toEqual([]);
    else expect(listed(PRICES)).toEqual([]);
  });
});

describe('the folder check', () => {
  let dir: string;
  const write = (name: string, value: unknown) => writeFileSync(join(dir, name), `${JSON.stringify(value)}\n`);
  const btc = {
    coin: 'BTC',
    currency: 'EUR',
    days: [
      { date: '2020-01-01', close: '1.5', sources: 2 },
      { date: '2020-01-02', close: '2', sources: 1, only: 'kraken' },
    ],
  };
  const index = { currency: 'EUR', coins: [{ coin: 'BTC', first: '2020-01-01', last: '2020-01-02' }] };
  const rates = (currency: string) => ({ base: 'EUR', currency, days: [{ date: '2020-01-01', rate: '1.25' }] });
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'prices-'));
    write('BTC-EUR.json', btc);
    write('index.json', index);
    for (const currency of ['USD', 'GBP', 'CHF']) write(`EUR-${currency}.json`, rates(currency));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('passes a well-formed folder', () => {
    expect(problems(dir)).toEqual([]);
  });

  it('finds a one-source day of Bitstamp or Coinbase', () => {
    for (const only of ['bitstamp', 'coinbase']) {
      write('BTC-EUR.json', { ...btc, days: [btc.days[0], { ...btc.days[1], only }] });
      expect(problems(dir)).toEqual(["BTC-EUR.json: a one-source day not Kraken's"]);
    }
  });

  it("finds a converted day dated after EUR-USD.json's last day", () => {
    const converted = (date: string) => ({ date, close: '2', sources: 1, only: 'kraken', from: 'USD' });
    write('ZEC-EUR.json', { coin: 'ZEC', currency: 'EUR', days: [converted('2020-01-01')] });
    write('index.json', {
      ...index,
      coins: [...index.coins, { coin: 'ZEC', first: '2020-01-01', last: '2020-01-01' }],
    });
    expect(problems(dir)).toEqual([]);
    write('ZEC-EUR.json', { coin: 'ZEC', currency: 'EUR', days: [converted('2020-01-01'), converted('2020-01-02')] });
    write('index.json', {
      ...index,
      coins: [...index.coins, { coin: 'ZEC', first: '2020-01-01', last: '2020-01-02' }],
    });
    expect(problems(dir)).toEqual(["ZEC-EUR.json: a converted day after EUR-USD.json's last day"]);
  });

  it('finds a file named for another coin, a stray file and an index that does not list the files', () => {
    write('ETH-EUR.json', btc);
    mkdirSync(join(dir, 'notes'));
    expect(problems(dir)).toEqual([
      'ETH-EUR.json: names another coin',
      'notes: not a dataset file',
      'index.json: does not list the files',
    ]);
  });

  it('finds a missing ECB rates file, one naming another currency, a malformed one and another currency’s', () => {
    rmSync(join(dir, 'EUR-GBP.json'));
    write('EUR-CHF.json', rates('USD'));
    write('EUR-USD.json', { ...rates('USD'), days: [{ date: '2020-01-01', rate: 1.25 }] });
    write('EUR-JPY.json', rates('USD'));
    expect(problems(dir)).toEqual([
      'EUR-GBP.json: missing',
      'EUR-CHF.json: names another currency',
      'EUR-JPY.json: not a dataset file',
      'EUR-USD.json: not a rates file',
    ]);
  });

  it('finds a rates file that ends more than RATE_CARRY_DAYS before the latest close, or holds no day', () => {
    const ending = (currency: string, date: string) => ({ ...rates(currency), days: [{ date, rate: '1.25' }] });
    const early = addDays('2020-01-02' as CalendarDate, -RATE_CARRY_DAYS - 1);
    write('EUR-USD.json', ending('USD', early));
    write('EUR-GBP.json', { ...rates('GBP'), days: [] });
    expect(problems(dir)).toEqual([
      'EUR-GBP.json: no rate day, the latest close is on 2020-01-02',
      `EUR-USD.json: ends on ${early}, more than ${RATE_CARRY_DAYS} days before the latest close on 2020-01-02`,
    ]);
    write('EUR-GBP.json', rates('GBP'));
    write('EUR-USD.json', ending('USD', addDays(early, 1)));
    expect(problems(dir)).toEqual([]);
  });

  it('finds a file without a day, a missing or malformed index and CRLF line endings', () => {
    write('BTC-EUR.json', { ...btc, days: [] });
    expect(problems(dir)).toEqual(['BTC-EUR.json: no day', 'index.json: does not list the files']);
    writeFileSync(join(dir, 'index.json'), `${JSON.stringify(index)}\r\n`);
    expect(problems(dir)).toContain('index.json: not LF with a final newline');
    write('index.json', { currency: 'USD', coins: [] });
    expect(problems(dir)).toEqual(['index.json: malformed']);
    rmSync(join(dir, 'index.json'));
    expect(problems(dir)).toEqual(['no index.json']);
  });
});
