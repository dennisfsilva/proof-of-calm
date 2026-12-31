import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PageLanguage, PageRow } from '../../apps/web/lib/site/pages.ts';
import { FIELDS, parseArgs, readPair, report, run } from './report.ts';

const PAGES_MODULE = '../../apps/web/lib/site/pages.ts';

/** The page table with these pages built, and every other one in no language. */
const { withBuilt } = vi.hoisted(() => ({
  withBuilt:
    (built: Partial<Record<PageRow['name'], readonly PageLanguage[]>>) =>
    async (original: () => Promise<unknown>): Promise<object> => {
      const pages = (await original()) as { PAGES: readonly PageRow[] };
      return { ...pages, PAGES: pages.PAGES.map((page): PageRow => ({ ...page, built: built[page.name] ?? [] })) };
    },
}));

// Here the landing page, What to keep and the two answers are built, Pricing in English alone, and the guide is not.
vi.mock('../../apps/web/lib/site/pages.ts', (original) =>
  withBuilt({
    landing: ['en', 'pt-PT'],
    pricing: ['en'],
    keep: ['en', 'pt-PT'],
    'answer-yes': ['pt-PT'],
    'answer-no': ['pt-PT'],
  })(original),
);

type Store = Record<string, Record<string, number>>;
type Sent = string[][];

/** A fake Upstash REST endpoint over `store` (keyed by day); `refuse` names the commands it refuses. */
function fakeFetch(store: Store, options: { refuse?: string[]; noExpiry?: string[] } = {}) {
  const sent: Sent = [];
  const fetch = async (url: string | URL | Request, init?: RequestInit): Promise<Response> => {
    expect(String(url)).toBe('https://eu1-example.upstash.io');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer read-only');
    const command = JSON.parse(String(init?.body)) as string[];
    sent.push(command);
    const [name = '', key = '', ...fields] = command;
    const day = key.replace(/^count:/, '');
    if (options.refuse?.includes(name)) {
      return Response.json(
        { error: `NOPERM this user has no permissions to run the '${name}' command` },
        { status: 400 },
      );
    }
    const hash = store[day];
    if (name === 'HGETALL') {
      return Response.json({ result: Object.entries(hash ?? {}).flatMap(([field, n]) => [field, String(n)]) });
    }
    if (name === 'HMGET') {
      return Response.json({
        result: fields.map((field) => (hash?.[field] === undefined ? null : String(hash[field]))),
      });
    }
    if (name === 'TTL') {
      const ttl = hash === undefined ? -2 : options.noExpiry?.includes(day) ? -1 : 1000;
      return Response.json({ result: ttl });
    }
    return Response.json({ error: 'ERR unknown command' }, { status: 400 });
  };
  return { fetch: fetch as typeof globalThis.fetch, sent };
}

const pair = { url: 'https://eu1-example.upstash.io', token: 'read-only' };
/** The pair's URL and token, or the header that carries the token: no printed line of the report holds any. */
const leak = /eu1-example|upstash|read-only|Bearer/;

/** Every printed text passes here, so a line added to the report later is checked without a test of its own. */
function unleaked(printed: string) {
  expect(printed).not.toMatch(leak);
  return printed;
}

/** The report over the fake pair: its lines, or the refusal it throws, each through the leak check. */
async function reported(from: string, to: string, fetch: typeof globalThis.fetch) {
  let lines: string[];
  try {
    lines = await report({ from, to, ...pair, fetch });
  } catch (error) {
    unleaked(error instanceof Error ? error.message : String(error));
    throw error;
  }
  unleaked(lines.join('\n'));
  return lines;
}

/** The cells of the table under a heading, row by row, its header first. */
function tableUnder(lines: readonly string[], heading: string) {
  const at = lines.findIndex((line) => line.startsWith(`### ${heading}`));
  expect(at, heading).toBeGreaterThan(-1);
  const first = lines.findIndex((line, i) => i > at && line.startsWith('|'));
  const end = lines.findIndex((line, i) => i > first && !line.startsWith('|'));
  const rows = lines.slice(first, end);
  expect(new Set(rows.map((row) => row.length)).size, 'the columns are aligned').toBe(1);
  return rows
    .filter((row) => !/^\|[-:|]+\|$/.test(row))
    .map((row) =>
      row
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
}
const rowOf = (rows: string[][], ...name: string[]) =>
  rows.find((row) => name.every((cell, i) => row[i] === cell))?.slice(name.length);

describe('the fields', () => {
  it('are the eleven from before the table and one for each page that is built, each once', () => {
    expect(FIELDS).toHaveLength(11 + 7);
    expect(new Set(FIELDS).size).toBe(FIELDS.length);
    expect(FIELDS).toEqual(expect.arrayContaining(['prices', 'keep', 'door:bitpanda', 'price:once', 'page:keep:pt']));
    expect(FIELDS).not.toContain('page:guide:en');
    expect(FIELDS).not.toContain('page:pricing:pt');
  });
});

describe('the pages of the table', () => {
  const PAGES_READ = [
    ['Landing page', 'English'],
    ['Landing page', 'Portuguese'],
    ['Pricing', 'English'],
    ['What to keep', 'English'],
    ['What to keep', 'Portuguese'],
    ['Shares or ETFs: yes', 'Portuguese'],
    ['Shares or ETFs: no', 'Portuguese'],
  ];
  const store: Store = {
    '2026-11-03': { 'page:keep:pt': 20 },
    '2026-11-30': { 'page:keep:pt': 11, 'page:keep:en': 1 },
    '2026-12-01': { 'page:keep:pt': 6 },
    '2026-12-19': { 'page:keep:pt': 2, 'page:landing:en': 4, 'answer:yes': 3, 'answer:no': 1 },
    '2026-12-20': { 'page:keep:pt': 1, 'page:pricing:en': 5, 'page:landing:pt': 7 },
  };

  it('have a row each for the last seven days, by language, with the days and a total', async () => {
    const lines = await reported('2026-11-01', '2026-12-20', fakeFetch(store).fetch);
    expect(lines).toContain('### The last seven days, to 20 December 2026');
    const [header, ...rows] = tableUnder(lines, 'The last seven days');
    expect(header).toEqual(['Page', 'Language', ...[14, 15, 16, 17, 18, 19, 20].map((day) => `${day} Dec`), 'Total']);
    expect(rows.map((row) => row.slice(0, 2))).toEqual(PAGES_READ);
    expect(rowOf(rows, 'What to keep', 'Portuguese')).toEqual(['0', '0', '0', '0', '0', '2', '1', '3']);
    expect(rowOf(rows, 'What to keep', 'English')).toEqual(['0', '0', '0', '0', '0', '0', '0', '0']);
    expect(rowOf(rows, 'Landing page', 'English')?.at(-1)).toBe('4');
    expect(rowOf(rows, 'Landing page', 'Portuguese')?.at(-1)).toBe('7');
    expect(rowOf(rows, 'Pricing', 'English')?.at(-1)).toBe('5');
    expect(rowOf(rows, 'Shares or ETFs: yes', 'Portuguese')?.at(-1)).toBe('3');
    expect(rowOf(rows, 'Shares or ETFs: no', 'Portuguese')?.at(-1)).toBe('1');
  });

  it("have each month's average a day with one decimal, over the days read, the month that goes on marked", async () => {
    const lines = await reported('2026-11-01', '2026-12-20', fakeFetch(store).fetch);
    const [header, ...rows] = tableUnder(lines, 'Openings a day, on average');
    expect(header).toEqual(['Page', 'Language', 'November 2026', 'December 2026, so far']);
    expect(rows.map((row) => row.slice(0, 2))).toEqual(PAGES_READ);
    // 31 over the 30 days of November; 9 over the 20 days of December read, 0.45, and not over its 31.
    expect(rowOf(rows, 'What to keep', 'Portuguese')).toEqual(['1.0', '0.5']);
    expect(rowOf(rows, 'Landing page', 'Portuguese')).toEqual(['0.0', '0.4']);
  });

  it('say from which day a month counts that had begun before the first day read', async () => {
    const lines = await reported('2026-11-29', '2026-12-31', fakeFetch(store).fetch);
    const [header, ...rows] = tableUnder(lines, 'Openings a day, on average');
    expect(header?.slice(2)).toEqual(['November 2026, from 29 November', 'December 2026']);
    expect(rowOf(rows, 'What to keep', 'Portuguese')).toEqual(['5.5', '0.3']);
    const short = await reported('2026-12-19', '2026-12-20', fakeFetch(store).fetch);
    expect(short).toContain('### The last 2 days, to 20 December 2026');
    expect(tableUnder(short, 'Openings a day')[0]?.slice(2)).toEqual(['December 2026, from 19 December, so far']);
  });

  it('are not in the report before they are built', async () => {
    const out = (await reported('2026-11-01', '2026-12-20', fakeFetch(store).fetch)).join('\n');
    expect(out).not.toMatch(/Tax guide/);
    expect(out).not.toMatch(/Pricing +\| Portuguese/);
    vi.resetModules();
    vi.doMock(PAGES_MODULE, withBuilt({}));
    try {
      const none = await import('./report.ts');
      expect(none.FIELDS).toHaveLength(11);
      const lines = await none.report({ from: '2026-12-01', to: '2026-12-20', ...pair, fetch: fakeFetch(store).fetch });
      const text = unleaked(lines.join('\n'));
      expect(text).toContain('No page of the new site is counted yet.');
      expect(text).not.toMatch(/Landing page|What to keep|Language/);
      expect(tableUnder(lines, 'The earlier pages')).toHaveLength(12);
    } finally {
      vi.doUnmock(PAGES_MODULE);
      vi.resetModules();
    }
  });
});

describe('the counts from before the table', () => {
  it('stand in a table of their own, the seven days and the averages', async () => {
    const { fetch } = fakeFetch({
      '2026-11-30': { prices: 60 },
      '2026-12-01': { prices: 7 },
      '2026-12-19': { prices: 2, 'door:bitpanda': 1, keep: 4, 'price:once': 3 },
    });
    const [header, ...rows] = tableUnder(await reported('2026-11-01', '2026-12-20', fetch), 'The earlier pages');
    expect(header).toEqual(['Page', 'Last seven days', 'November 2026', 'December 2026, so far']);
    expect(rows).toHaveLength(11);
    expect(rowOf(rows, 'Record page: price files loaded')).toEqual(['2', '2.0', '0.5']);
    expect(rowOf(rows, 'Not built yet: purchases at Bitpanda')).toEqual(['1', '0.0', '0.1']);
    expect(rowOf(rows, 'Keep this record')).toEqual(['4', '0.0', '0.2']);
    expect(rowOf(rows, 'Price page: paid once')).toEqual(['3', '0.0', '0.2']);
    expect(rowOf(rows, 'Price page: paid by the year')).toEqual(['0', '0.0', '0.0']);
  });

  it('are each named after the page or the offer they count', async () => {
    const counted = {
      'door:bitcoin-address': 1,
      'door:bitpanda': 2,
      'door:other-assets': 3,
      'door:my-exchange': 4,
      'door:tax-figures': 5,
      'door:projection': 6,
      'price:yearly-pass': 7,
      'price:after-60-days': 8,
      'price:once': 9,
      prices: 10,
      keep: 11,
    };
    const lines = await reported('2026-12-20', '2026-12-20', fakeFetch({ '2026-12-20': counted }).fetch);
    const [, ...rows] = tableUnder(lines, 'The earlier pages');
    expect(rows.map(([name, week]) => [name, week])).toEqual([
      ['Not built yet: a Bitcoin address', '1'],
      ['Not built yet: purchases at Bitpanda', '2'],
      ['Not built yet: other assets', '3'],
      ['Not built yet: a file from another exchange', '4'],
      ['Not built yet: the figures of a tax year', '5'],
      ['Not built yet: a projection on own assumptions', '6'],
      ['Price page: paid by the year', '7'],
      ['Price page: 60 days free, then paid by the year', '8'],
      ['Price page: paid once', '9'],
      ['Record page: price files loaded', '10'],
      ['Keep this record', '11'],
    ]);
  });

  it('are read against no threshold any more', async () => {
    const out = (await reported('2026-12-10', '2027-01-20', fakeFetch({ '2026-12-10': { prices: 200 } }).fetch)).join(
      '\n',
    );
    expect(out).not.toMatch(/Gate|threshold|Window|not met|at least/i);
  });
});
describe('the reads', () => {
  it('send HGETALL per named day and TTL on the last seven days, and nothing else', async () => {
    const { fetch, sent } = fakeFetch({ '2026-12-20': { keep: 1 } });
    await reported('2026-12-10', '2026-12-20', fetch);
    const names = sent.map(([name]) => name);
    expect(names.filter((name) => name === 'HGETALL')).toHaveLength(11);
    expect(sent.filter(([name]) => name === 'TTL').map(([, key]) => key)).toEqual(
      ['14', '15', '16', '17', '18', '19', '20'].map((d) => `count:2026-12-${d}`),
    );
    expect(new Set(names)).toEqual(new Set(['HGETALL', 'TTL']));
  });

  it('fall back to HMGET with every field when HGETALL is refused', async () => {
    const { fetch, sent } = fakeFetch({ '2026-12-10': { prices: 4, keep: 1 } }, { refuse: ['HGETALL'] });
    const out = (await reported('2026-12-10', '2026-12-11', fetch)).join('\n');
    const hmget = sent.filter(([name]) => name === 'HMGET');
    expect(hmget).toHaveLength(2);
    expect(hmget[0]?.slice(2)).toEqual([...FIELDS]);
    expect(sent.filter(([name]) => name === 'HGETALL')).toHaveLength(1);
    expect(out).toContain('HGETALL refused');
    expect(out).toMatch(/price files loaded +\| +4 \|/);
  });

  it('fail on a refused HMGET too, naming the command and never the token', async () => {
    const { fetch } = fakeFetch({}, { refuse: ['HGETALL', 'HMGET'] });
    const failure = reported('2026-12-10', '2026-12-10', fetch);
    await expect(failure).rejects.toThrow(/HMGET count:2026-12-10: 400/);
    await expect(failure).rejects.not.toThrow(/read-only/);
  });

  it('fail on a refused TTL in the same words', async () => {
    const { fetch } = fakeFetch({}, { refuse: ['TTL'] });
    await expect(reported('2026-12-10', '2026-12-10', fetch)).rejects.toThrow(/^TTL count:2026-12-10: 400$/);
  });

  it('name each of the seven days whose key has no expiry', async () => {
    const { fetch } = fakeFetch({ '2026-12-12': { keep: 1 } }, { noExpiry: ['2026-12-12'] });
    const out = (await reported('2026-12-10', '2026-12-13', fetch)).join('\n');
    expect(out).toContain('The counts of 12 December 2026 have no expiry');
    expect(out.match(/have no expiry/g)).toHaveLength(1);
  });
});

describe('the printout', () => {
  it('says what it read, with its dates written out and no name of a field', async () => {
    const lines = await reported('2026-11-01', '2026-12-20', fakeFetch({ '2026-12-20': { 'page:keep:en': 1 } }).fetch);
    expect(lines).toContain(
      'Read from 1 November 2026 to 20 December 2026. A day runs from midnight to midnight in UTC.',
    );
    const out = lines.join('\n');
    expect(out).not.toMatch(/\d{4}-\d{2}-\d{2}|count:|\b(?:door|price|page|answer):[a-z]|\bprices\b/);
    expect(out).not.toContain('To look at');
  });

  it('says that crawlers are counted, that visits from the United Kingdom may be, and that its own reader is', async () => {
    const out = (await reported('2026-12-10', '2026-12-10', fakeFetch({}).fetch)).join('\n');
    expect(out).toMatch(/Search engines and other programs that read pages are in the numbers/);
    expect(out).toMatch(/Visits from the United Kingdom may be included/);
    expect(out).toMatch(/your own openings count too/);
    expect(out).toMatch(/one price file for each coin, so its number is higher than the number of records/);
  });

  it('says so when the seven days hold no count, pointing to design §5', async () => {
    const { fetch } = fakeFetch({ '2026-12-01': { prices: 7 } });
    const out = (await reported('2026-12-01', '2026-12-20', fetch)).join('\n');
    expect(out).toContain('No opening was counted in the last seven days.');
    expect(out).toContain('docs/research/measurement-2026-12.md §5');
  });
});

describe('the arguments', () => {
  it('take --from, and --to defaulting to yesterday in UTC', () => {
    expect(parseArgs(['--from', '2026-12-01'], '2026-12-10')).toEqual({ from: '2026-12-01', to: '2026-12-09' });
    expect(parseArgs(['--from', '2026-12-01', '--to', '2026-12-05'], '2026-12-10')).toEqual({
      from: '2026-12-01',
      to: '2026-12-05',
    });
  });

  it('read from the first day of the month before the last day, when --from is left out', () => {
    expect(parseArgs([], '2026-12-31')).toEqual({ from: '2026-11-01', to: '2026-12-30' });
    expect(parseArgs([], '2027-01-01')).toEqual({ from: '2026-11-01', to: '2026-12-31' });
    expect(parseArgs([], '2027-01-02')).toEqual({ from: '2026-12-01', to: '2027-01-01' });
    expect(parseArgs(['--to', '2026-03-31'], '2026-12-31')).toEqual({ from: '2026-02-01', to: '2026-03-31' });
  });

  it('take no --to that is not over, today or later, and name the last day that can be read', () => {
    for (const to of ['2026-12-10', '2026-12-11']) {
      expect(parseArgs(['--to', to], '2026-12-10')).toBe(
        `--to ${to} is not over yet: the last day that can be read is 2026-12-09, yesterday in UTC.`,
      );
    }
    expect(parseArgs(['--to', '2026-12-09'], '2026-12-10')).toEqual({ from: '2026-11-01', to: '2026-12-09' });
  });

  it('read a month as whole only once its last day is over', async () => {
    const lastMonth = async (today: string, ...argv: string[]) => {
      const args = parseArgs(argv, today);
      if (typeof args === 'string') return args;
      const lines = await reported(args.from, args.to, fakeFetch({}).fetch);
      return tableUnder(lines, 'Openings a day')[0]?.at(-1);
    };
    expect(await lastMonth('2026-12-31', '--to', '2026-12-31')).toMatch(/is not over yet/);
    expect(await lastMonth('2026-12-31')).toBe('December 2026, so far');
    expect(await lastMonth('2027-01-01')).toBe('December 2026');
    expect(await lastMonth('2027-01-01', '--to', '2026-12-31')).toBe('December 2026');
    expect(await lastMonth('2027-01-01', '--to', '2026-12-30')).toBe('December 2026, so far');
  });

  it('refuse an impossible day, an unknown flag and a --to before --from', () => {
    expect(parseArgs(['--from', '2026-13-01'], '2026-12-10')).toMatch(/2026-13-01/);
    expect(parseArgs(['--from', '2026-02-30'], '2026-12-10')).toMatch(/2026-02-30/);
    expect(parseArgs(['--from', '2026-12-10'], '2026-12-10')).toMatch(/before/);
    expect(parseArgs(['--from', '2026-12-01', '--days', '3'], '2026-12-10')).toMatch(/--days/);
  });
});

describe('the read-only pair', () => {
  let dir = '';
  afterEach(() => {
    if (dir !== '') rmSync(dir, { recursive: true, force: true });
  });

  const withEnvFile = (text: string) => {
    dir = mkdtempSync(join(tmpdir(), 'counts-report-'));
    mkdirSync(join(dir, 'apps/web'), { recursive: true });
    writeFileSync(join(dir, 'apps/web/.env.local'), text);
    return dir;
  };

  it('comes from apps/web/.env.local, and only its two names', () => {
    const at = withEnvFile('COUNTS_READ_URL=https://a.upstash.io\nCOUNTS_READ_TOKEN=t1\nUPSTASH_REDIS_REST_TOKEN=rw\n');
    const env: NodeJS.ProcessEnv = {};
    expect(readPair(at, env)).toEqual({ url: 'https://a.upstash.io', token: 't1' });
    expect(env).toEqual({});
  });

  it('takes the environment where it sets them', () => {
    const at = withEnvFile('COUNTS_READ_URL=https://a.upstash.io\nCOUNTS_READ_TOKEN=t1\n');
    expect(readPair(at, { COUNTS_READ_URL: 'https://b.upstash.io', COUNTS_READ_TOKEN: 't2' })).toEqual({
      url: 'https://b.upstash.io',
      token: 't2',
    });
  });

  it('is refused when missing or not https, naming no value', () => {
    expect(readPair(join(tmpdir(), 'no-such-repository'), {})).toMatch(/COUNTS_READ_URL and COUNTS_READ_TOKEN/);
    const refused = readPair(withEnvFile('COUNTS_READ_URL=http://a.upstash.io\nCOUNTS_READ_TOKEN=secret\n'), {});
    expect(refused).toMatch(/https/);
    expect(refused).not.toMatch(/secret|a\.upstash/);
  });

  it('is refused when the URL does not parse or carries a user or password, naming no value', () => {
    const nowhere = join(tmpdir(), 'no-such-repository');
    for (const url of [
      'https://bad host.upstash.io',
      'https://a.upstash.io:99999',
      'https://u:s3cret@a.upstash.io',
      'https://s3cret@a.upstash.io',
    ]) {
      const refused = readPair(nowhere, { COUNTS_READ_URL: url, COUNTS_READ_TOKEN: 'read-only' });
      expect(refused, url).toBeTypeOf('string');
      expect(refused, url).toMatch(/COUNTS_READ_URL/);
      expect(refused, url).not.toMatch(/s3cret|upstash\.io|bad host|99999|read-only/);
    }
  });
});

describe('the command', () => {
  const nowhere = join(tmpdir(), 'no-such-repository');
  const env = { COUNTS_READ_URL: pair.url, COUNTS_READ_TOKEN: pair.token };

  /** The command's stdout and stderr as one text, through the leak check on every run. */
  async function runWith(fetch: typeof globalThis.fetch, options: { env?: NodeJS.ProcessEnv } = {}) {
    const printed: string[] = [];
    const code = await run({
      argv: ['--from', '2026-12-10', '--to', '2026-12-10'],
      today: '2026-12-11',
      root: nowhere,
      env: options.env ?? env,
      fetch,
      out: (line) => printed.push(line),
      err: (line) => printed.push(line),
    });
    return { code, printed: unleaked(printed.join('\n')) };
  }

  it('prints the report and exits 0', async () => {
    const { code, printed } = await runWith(fakeFetch({ '2026-12-10': { prices: 2 } }).fetch);
    expect(code).toBe(0);
    expect(printed).toContain('Read from 10 December 2026 to 10 December 2026.');
  });

  it('prints the HGETALL-refused line and the report when HGETALL is refused, never the URL or the token', async () => {
    const { code, printed } = await runWith(fakeFetch({ '2026-12-10': { prices: 2 } }, { refuse: ['HGETALL'] }).fetch);
    expect(code).toBe(0);
    expect(printed).toContain('HGETALL refused (HGETALL count:2026-12-10: 400); reading with HMGET');
  });

  it('names the command, the key and the error name when fetch throws, never the URL, a credential or the token', async () => {
    const fetch = (async () => {
      throw new TypeError(
        `Request cannot be constructed from a URL that includes credentials: https://u:s3cret@eu1-example.upstash.io (Bearer ${pair.token})`,
      );
    }) as typeof globalThis.fetch;
    const { code, printed } = await runWith(fetch);
    expect(code).toBe(1);
    expect(printed).toMatch(/HGETALL count:2026-12-10/);
    expect(printed).toMatch(/TypeError/);
    expect(printed).not.toMatch(/eu1-example|upstash|s3cret|read-only|credentials/);
  });

  it("prints the store's status alone, never its error body", async () => {
    const fetch = (async () =>
      Response.json(
        { error: `ERR echo https://u:s3cret@eu1-example.upstash.io ${pair.token}` },
        { status: 400 },
      )) as typeof globalThis.fetch;
    const { code, printed } = await runWith(fetch);
    expect(code).toBe(1);
    expect(printed).toMatch(/HMGET count:2026-12-10: 400/);
    expect(printed).not.toMatch(/eu1-example|upstash|s3cret|read-only|ERR echo/);
  });

  it('names only the error when the store answers in a shape it cannot read', async () => {
    const fetch = (async () => Response.json({ result: 5 })) as typeof globalThis.fetch;
    const { code, printed } = await runWith(fetch);
    expect(code).toBe(1);
    expect(printed).toBe('The read failed: TypeError while reading.');
  });

  it('refuses a malformed pair with exit 2, printing no value', async () => {
    const { code, printed } = await runWith(fakeFetch({}).fetch, {
      env: { COUNTS_READ_URL: 'https://u:s3cret@a.upstash.io', COUNTS_READ_TOKEN: 'read-only' },
    });
    expect(code).toBe(2);
    expect(printed).not.toMatch(/s3cret|upstash|read-only/);
  });
});
