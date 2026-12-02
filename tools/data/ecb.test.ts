// Synthetic rates only, in output folders under the system's temporary folder, outside this repository.
// No test reaches the network: each run is given its fetcher. Nothing here writes into
// packages/data/prices: the one run aimed at it is refused before any read of the ECB's file.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CalendarDate, Ratio } from '@proofofcalm/core';
import { FxFileSchema } from '@proofofcalm/data';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { format } from './dataset.ts';
import { ECB_URL, type Fetcher, parseEcbXml, ratesFrom, run } from './ecb.ts';

const root = fileURLToPath(new URL('../..', import.meta.url));
const PRICES = join(root, 'packages', 'data', 'prices');

type Rates = Readonly<Record<string, string>>;

// The ECB's shape: an envelope, one Cube per day, newest first, one Cube per currency inside it.
const xml = (days: readonly (readonly [string, Rates])[]): string =>
  '<?xml version="1.0" encoding="UTF-8"?><gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" ' +
  'xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref"><gesmes:subject>Reference rates</gesmes:subject>' +
  '<Cube>' +
  days
    .map(
      ([time, rates]) =>
        `<Cube time="${time}">${Object.entries(rates)
          .map(([currency, rate]) => `<Cube currency="${currency}" rate="${rate}"/>`)
          .join('')}</Cube>`,
    )
    .join('') +
  '</Cube></gesmes:Envelope>';

const rates = (usd: string, gbp: string, chf: string): Rates => ({ USD: usd, JPY: '150.25', GBP: gbp, CHF: chf });

// Three rate days around a weekend, newest first as the ECB writes them; the trailing zero stays.
const SAMPLE = xml([
  ['2020-01-06', rates('1.1194', '0.85098', '1.0850')],
  ['2020-01-03', rates('1.1147', '0.85098', '1.0844')],
  ['2020-01-02', rates('1.1193', '0.84828', '1.0865')],
]);

const answer =
  (body: string, status = 200): Fetcher =>
  async () =>
    new Response(body, { status });

describe('parseEcbXml', () => {
  it('reads each day’s USD, GBP and CHF rates as the strings the ECB wrote, and nothing else', () => {
    const parsed = parseEcbXml(SAMPLE);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect([...parsed.value.keys()]).toEqual(['2020-01-06', '2020-01-03', '2020-01-02']);
    expect(parsed.value.get('2020-01-06' as CalendarDate)).toEqual({ USD: '1.1194', GBP: '0.85098', CHF: '1.0850' });
  });

  it('names the day and the currency it lacks, an N/A rate included', () => {
    const missing = xml([['2020-01-02', { USD: '1.1193', CHF: '1.0865' }]]);
    expect(parseEcbXml(missing)).toEqual({ ok: false, error: '2020-01-02 lacks GBP' });
    const na = xml([
      ['2020-01-03', rates('1.1147', '0.85098', '1.0844')],
      ['2020-01-02', rates('N/A', '0.84828', '1.0865')],
    ]);
    expect(parseEcbXml(na)).toEqual({ ok: false, error: '2020-01-02 lacks USD' });
    expect(parseEcbXml(xml([['2020-01-02', rates('0', '0.84828', '1.0865')]]))).toEqual({
      ok: false,
      error: '2020-01-02 lacks USD',
    });
  });

  it.each([
    ['a body with no day', '<gesmes:Envelope><Cube></Cube></gesmes:Envelope>'],
    ['a day that is not a calendar date', xml([['2020-02-30', rates('1.1', '0.8', '1.0')]])],
    [
      'a day twice',
      xml([
        ['2020-01-02', rates('1.1', '0.8', '1.0')],
        ['2020-01-02', rates('1.1', '0.8', '1.0')],
      ]),
    ],
    ['a rate outside a day', '<Cube><Cube currency="USD" rate="1.1"/></Cube>'],
    [
      'a rate without its value',
      xml([['2020-01-02', { USD: '1.1', GBP: '0.8', CHF: '1.0' }]]).replace(' rate="0.8"', ''),
    ],
    [
      'a currency twice in a day',
      xml([['2020-01-02', rates('1.1', '0.8', '1.0')]]).replace('<Cube currency="JPY"', '<Cube currency="USD"'),
    ],
  ])('refuses %s as unreadable', (_, body) => {
    expect(parseEcbXml(body)).toEqual({ ok: false, error: 'the rates file cannot be read' });
  });
});

describe('ratesFrom', () => {
  const days = new Map(
    (
      [
        ['2020-01-06', '1.1194'],
        ['2020-01-02', '1.1193'],
        ['2020-01-03', '1.1147'],
      ] as const
    ).map(([date, rate]) => [date as CalendarDate, rate as Ratio]),
  );

  it('starts at the last rate day on or before the date, then takes every later day, ascending', () => {
    expect(ratesFrom(days, '2020-01-05' as CalendarDate)).toEqual([
      { date: '2020-01-03', rate: '1.1147' },
      { date: '2020-01-06', rate: '1.1194' },
    ]);
    expect(ratesFrom(days, '2020-01-03' as CalendarDate).map(({ date }) => date)).toEqual(['2020-01-03', '2020-01-06']);
  });

  it('takes every day when the date comes before the first, and the last day when it comes after it', () => {
    expect(ratesFrom(days, '2019-12-31' as CalendarDate)).toHaveLength(3);
    expect(ratesFrom(days, '2020-02-01' as CalendarDate)).toEqual([{ date: '2020-01-06', rate: '1.1194' }]);
  });
});

describe('run', () => {
  let temp: string;
  let out: string;
  beforeEach(() => {
    temp = mkdtempSync(join(tmpdir(), 'ecb-'));
    out = join(temp, 'prices');
    mkdirOut(out, ['2020-01-05', '2020-01-03']);
  });
  afterEach(() => {
    rmSync(temp, { recursive: true, force: true });
  });

  it('writes EUR-USD, EUR-GBP and EUR-CHF from the index’s earliest first day, one day per line', async () => {
    const result = await run(['--out', out], answer(SAMPLE));
    expect(result).toEqual({ code: 0, line: 'ecb: 3 currencies, 2 days, 2020-01-03..2020-01-06' });
    expect(readdirSync(out).sort()).toEqual(['EUR-CHF.json', 'EUR-GBP.json', 'EUR-USD.json', 'index.json']);
    const text = readFileSync(join(out, 'EUR-CHF.json'), 'utf8');
    expect(text).toBe(
      '{\n  "base": "EUR",\n  "currency": "CHF",\n  "days": [\n' +
        '    {"date":"2020-01-03","rate":"1.0844"},\n    {"date":"2020-01-06","rate":"1.0850"}\n  ]\n}\n',
    );
    for (const currency of ['USD', 'GBP', 'CHF']) {
      const file = FxFileSchema.parse(JSON.parse(readFileSync(join(out, `EUR-${currency}.json`), 'utf8')));
      expect(file.currency).toBe(currency);
    }
  });

  it('writes the same bytes on a second run', async () => {
    await run(['--out', out], answer(SAMPLE));
    const first = readFileSync(join(out, 'EUR-USD.json'), 'utf8');
    expect(await run(['--out', out], answer(SAMPLE))).toEqual({ code: 0, line: expect.stringMatching(/^ecb: /) });
    expect(readFileSync(join(out, 'EUR-USD.json'), 'utf8')).toBe(first);
  });

  it('writes nothing on a dry run', async () => {
    const result = await run(['--out', out, '--dry'], answer(SAMPLE));
    expect(result).toEqual({
      code: 0,
      line: 'ecb: 3 currencies, 2 days, 2020-01-03..2020-01-06 (dry: nothing written)',
    });
    expect(readdirSync(out)).toEqual(['index.json']);
  });

  it('asks the ECB’s file only, with a timeout', async () => {
    const asked: { url: string; signal: AbortSignal | undefined }[] = [];
    const fetcher: Fetcher = async (url, init) => {
      asked.push({ url, signal: init.signal });
      return new Response(SAMPLE);
    };
    await run(['--out', out, '--dry'], fetcher);
    expect(ECB_URL).toBe('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml');
    expect(asked).toHaveLength(1);
    expect(asked[0]?.url).toBe(ECB_URL);
    expect(asked[0]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('refuses a committed rate the ECB now gives otherwise, or no longer gives, and writes nothing', async () => {
    expect((await run(['--out', out], answer(SAMPLE))).code).toBe(0);
    const before = readFileSync(join(out, 'EUR-GBP.json'), 'utf8');
    const revised = SAMPLE.replace('rate="0.85098"', 'rate="0.85099"');
    expect(await run(['--out', out], answer(revised))).toEqual({
      code: 1,
      line: 'ecb refused: 1 committed rates change',
    });
    expect(await run(['--out', out, '--dry'], answer(revised))).toEqual({
      code: 1,
      line: 'ecb refused: 1 committed rates change',
    });
    const dropped = xml([['2020-01-02', rates('1.1193', '0.84828', '1.0865')]]);
    expect(await run(['--out', out], answer(dropped))).toEqual({
      code: 1,
      line: 'ecb refused: 6 committed rates change',
    });
    expect(readFileSync(join(out, 'EUR-GBP.json'), 'utf8')).toBe(before);
  });

  it('appends a new rate day and leaves the committed ones', async () => {
    await run(['--out', out], answer(SAMPLE));
    const day = xml([['2020-01-07', rates('1.1152', '0.85128', '1.0854')]]).match(/<Cube time=.*?<\/Cube>/)?.[0];
    const later = SAMPLE.replace('<Cube>', `<Cube>${day}`);
    expect(await run(['--out', out], answer(later))).toEqual({
      code: 0,
      line: 'ecb: 3 currencies, 3 days, 2020-01-03..2020-01-07',
    });
  });

  it('refuses a committed rates file that is not one, naming the file only', async () => {
    writeFileSync(
      join(out, 'EUR-USD.json'),
      '{"base":"EUR","currency":"USD","days":[{"date":"2020-01-03","rate":1.1}]}\n',
    );
    expect(await run(['--out', out], answer(SAMPLE))).toEqual({
      code: 1,
      line: 'ecb refused: committed EUR-USD.json is malformed',
    });
  });

  it.each([
    ['status 404', answer(SAMPLE, 404)],
    ['status 204', answer('', 204)],
    ['a failed request', (async () => Promise.reject(new TypeError('fetch failed'))) satisfies Fetcher],
    ['a timeout', (async () => Promise.reject(new DOMException('timed out', 'TimeoutError'))) satisfies Fetcher],
    ['a body that is not the ECB’s file', answer('<html>Service unavailable</html>')],
    ['a body over 16 MB', (async () => new Response(oversized())) satisfies Fetcher],
  ])('refuses %s as unreadable, writing nothing', async (_, fetcher) => {
    expect(await run(['--out', out], fetcher)).toEqual({ code: 1, line: 'ecb refused: the rates file cannot be read' });
    expect(readdirSync(out)).toEqual(['index.json']);
  });

  it('refuses a day without one of the three rates, by date and currency', async () => {
    const lacking = xml([['2020-01-03', { USD: '1.1147', GBP: '0.85098', CHF: 'N/A' }]]);
    expect(await run(['--out', out], answer(lacking))).toEqual({ code: 1, line: 'ecb refused: 2020-01-03 lacks CHF' });
  });

  it('refuses an output folder without a readable index', async () => {
    const empty = join(temp, 'empty');
    expect(await run(['--out', empty], answer(SAMPLE))).toEqual({
      code: 1,
      line: 'ecb refused: index.json cannot be read',
    });
    writeFileSync(join(out, 'index.json'), '{"currency":"EUR","coins":[]}\n');
    expect(await run(['--out', out], answer(SAMPLE))).toEqual({
      code: 1,
      line: 'ecb refused: index.json cannot be read',
    });
  });

  it.each([
    ['no option it knows', ['--store', 'x']],
    ['a positional', ['extra']],
    ['--out without a folder', ['--out']],
  ])('refuses %s with the usage line, before any request', async (_, args) => {
    const fetcher: Fetcher = async () => {
      throw new Error('asked');
    };
    expect(await run(args, fetcher)).toEqual({ code: 1, line: 'ecb refused: usage' });
  });

  it('refuses a folder of this repository other than the prices folder, whatever the flags', async () => {
    const inside = join(root, 'node_modules', '.ecb-out');
    expect(await run(['--out', inside, '--dry'], answer(SAMPLE))).toEqual({
      code: 1,
      line: 'ecb refused: --out is inside this repository',
    });
  });

  it('refuses the prices folder while publishing is off, the default --out included', async () => {
    const off = { repository: false };
    const refused = { code: 1, line: 'ecb refused: publishing is off' };
    expect(await run([], answer(SAMPLE), off)).toEqual(refused);
    expect(await run(['--out', PRICES], answer(SAMPLE), off)).toEqual(refused);
  });

  it('prints its usage line on stderr from the command line and exits 1', { timeout: 30_000 }, () => {
    const result = spawnSync(process.execPath, ['--import', './tools/data/hooks.ts', 'tools/data/ecb.ts', '--bad'], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe('ecb refused: usage\n');
    expect(result.status).toBe(1);
  });
});

// A dataset folder holding only its index, each coin with the given first day, in the dataset's format.
function mkdirOut(folder: string, firsts: readonly string[]): void {
  const coins = firsts.map((first, i) => ({ coin: ['AAA', 'BBB', 'CCC'][i], first, last: '2020-01-31' }));
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'index.json'), format({ currency: 'EUR' }, 'coins', coins));
}

// 17 chunks of 1 MiB of spaces: past the cap after the 16th.
function oversized(): ReadableStream<Uint8Array> {
  const chunk = new Uint8Array(1024 * 1024).fill(32);
  let sent = 0;
  return new ReadableStream({
    pull(controller) {
      if (sent === 17) controller.close();
      else {
        sent += 1;
        controller.enqueue(chunk);
      }
    },
  });
}
