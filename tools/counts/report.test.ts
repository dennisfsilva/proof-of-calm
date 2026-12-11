import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { FIELDS, GATE, parseArgs, readPair, report, run, windows } from './report.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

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

describe('the fields', () => {
  it('are the eleven of fields.ts, each once', () => {
    expect(FIELDS).toHaveLength(11);
    expect(new Set(FIELDS).size).toBe(11);
    expect(FIELDS).toEqual(expect.arrayContaining(['prices', 'keep', 'door:bitpanda', 'price:once']));
  });
});

/** docs/ROADMAP.md's Gate 1: its heading line, and the bullets of its list of thresholds alone. */
function gateOne() {
  const roadmap = readFileSync(join(root, 'docs/ROADMAP.md'), 'utf8');
  const gate = roadmap.slice(
    roadmap.indexOf('## Gate 1'),
    roadmap.indexOf('**Proven by**', roadmap.indexOf('## Gate 1')),
  );
  // The list is the run of "- " lines right after the line that announces the thresholds; a sentence
  // after it (the gate's history) is prose, never a threshold.
  const after = gate.slice(gate.indexOf('The thresholds are')).split('\n');
  const first = after.findIndex((line) => line.startsWith('- '));
  const end = after.findIndex((line, i) => i > first && !line.startsWith('- '));
  return { heading: gate.split('\n')[0] ?? '', thresholds: after.slice(first, end) };
}

describe('the thresholds', () => {
  it("equal the numbers of docs/ROADMAP.md's Gate 1 list, which owns them", () => {
    const { heading, thresholds } = gateOne();
    expect(thresholds).toHaveLength(3);
    const words: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10 };
    const number = (text: string, pattern: RegExp) => {
      const match = pattern.exec(text)?.[1];
      expect(match, String(pattern)).toBeDefined();
      return words[match as string] ?? Number(match);
    };
    const [records = '', keep = '', opens = ''] = thresholds;
    expect(number(records, /^- at least (\d+) records made by strangers/)).toBe(GATE.records);
    expect(number(keep, /^- at least one in (\w+) of them reaching Keep/)).toBe(GATE.keepOneIn);
    expect(number(opens, /^- at least (\d+) opens of the price page/)).toBe(GATE.priceOpens);
    expect(number(heading, /(\w+) weeks of the page with strangers/)).toBe(GATE.weeks);
  });

  it('are the three counts alone, with no watched sessions', () => {
    expect(Object.keys(GATE).sort()).toEqual(['keepOneIn', 'priceOpens', 'records', 'weeks']);
    expect(gateOne().thresholds.join('\n')).not.toMatch(/watched/);
  });

  it('read only the list: a sentence after it that names a number is not a threshold', () => {
    const { thresholds } = gateOne();
    expect(thresholds.every((line) => line.startsWith('- at least '))).toBe(true);
  });
});

describe('the four-week windows', () => {
  it('start at --from every 28 days, the last one partial', () => {
    expect(windows('2026-12-10', '2027-02-05')).toEqual([
      { start: '2026-12-10', end: '2027-01-06', partial: false },
      { start: '2027-01-07', end: '2027-02-03', partial: false },
      { start: '2027-02-04', end: '2027-03-03', partial: true },
    ]);
    expect(windows('2026-12-10', '2027-01-06')).toEqual([{ start: '2026-12-10', end: '2027-01-06', partial: false }]);
  });

  it('read a second window after a first miss on its own days', async () => {
    // Window 1 misses (100 records); window 2 meets every count on its own days, not the sum of both.
    const store: Store = {
      '2026-12-10': { prices: 100, keep: 10, 'price:yearly-pass': 5 },
      '2027-01-07': { prices: 160, keep: 40, 'price:once': 20 },
      '2027-02-03': { 'price:after-60-days': 6 },
    };
    const { fetch } = fakeFetch(store);
    const out = (await reported('2026-12-10', '2027-02-03', fetch)).join('\n');
    const first = out.slice(out.indexOf('Window 1'), out.indexOf('Window 2'));
    expect(first).toContain('Window 1, 2026-12-10 to 2027-01-06');
    expect(first).toMatch(/records \| 100 \| at least 150 \| not met/);
    expect(first).toMatch(/Keep \| 10 of 100 \(10 %\) \| at least one in 5 \| not met/);
    expect(first).toMatch(/price page \| 5 \| at least 25 \| not met/);
    const second = out.slice(out.indexOf('Window 2'));
    expect(second).toContain('Window 2, 2027-01-07 to 2027-02-03');
    expect(second).toMatch(/records \| 160 \| at least 150 \| met/);
    expect(second).toMatch(/Keep \| 40 of 160 \(25 %\) \| at least one in 5 \| met/);
    expect(second).toMatch(/price page \| 26 \| at least 25 \| met/);
    // Exactly Gate 1's three counts per window, the watched sessions' row gone with them (2026-12-11).
    const rows = second.split('\n').filter((line) => /^\| (?!Gate 1|---)/.test(line));
    expect(rows.map((line) => line.split(' | ')[0])).toEqual(['| records', '| Keep', '| price page']);
    expect(out).not.toMatch(/watched/);
  });

  it('mark a window that has not ended as so far', async () => {
    const { fetch } = fakeFetch({ '2026-12-11': { prices: 3 } });
    const out = (await reported('2026-12-10', '2026-12-12', fetch)).join('\n');
    expect(out).toContain('Window 1, 2026-12-10 to 2027-01-06 (so far, through 2026-12-12)');
    expect(out).toMatch(/records \| 3 \| at least 150 \| not met so far/);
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

  it('fall back to HMGET with the eleven fields when HGETALL is refused', async () => {
    const { fetch, sent } = fakeFetch({ '2026-12-10': { prices: 4, keep: 1 } }, { refuse: ['HGETALL'] });
    const out = (await reported('2026-12-10', '2026-12-11', fetch)).join('\n');
    const hmget = sent.filter(([name]) => name === 'HMGET');
    expect(hmget).toHaveLength(2);
    expect(hmget[0]?.slice(2)).toEqual([...FIELDS]);
    expect(sent.filter(([name]) => name === 'HGETALL')).toHaveLength(1);
    expect(out).toContain('HGETALL refused');
    expect(out).toMatch(/records \| 4 \|/);
  });

  it('fail on a refused HMGET too, naming the command and never the token', async () => {
    const { fetch } = fakeFetch({}, { refuse: ['HGETALL', 'HMGET'] });
    const failure = reported('2026-12-10', '2026-12-10', fetch);
    await expect(failure).rejects.toThrow(/HMGET count:2026-12-10: 400/);
    await expect(failure).rejects.not.toThrow(/read-only/);
  });

  it('name each of the seven days whose key has no expiry', async () => {
    const { fetch } = fakeFetch({ '2026-12-12': { keep: 1 } }, { noExpiry: ['2026-12-12'] });
    const out = (await reported('2026-12-10', '2026-12-13', fetch)).join('\n');
    expect(out).toContain('count:2026-12-12 has no expiry');
    expect(out).not.toContain('count:2026-12-13 has no expiry');
  });
});

describe('the printout', () => {
  it('holds the seven-day table with totals and the totals since --from', async () => {
    const { fetch } = fakeFetch({ '2026-12-01': { prices: 7 }, '2026-12-19': { prices: 2, 'door:bitpanda': 1 } });
    const lines = await reported('2026-12-01', '2026-12-20', fetch);
    const header = lines.find((line) => line.startsWith('| Day |'));
    expect(
      header
        ?.split('|')
        .slice(2, -1)
        .map((cell) => cell.trim()),
    ).toEqual([...FIELDS]);
    const rows = lines.filter((line) => /^\| 2026-12-\d\d \|/.test(line));
    expect(rows.map((row) => row.slice(2, 12))).toEqual(
      ['14', '15', '16', '17', '18', '19', '20'].map((d) => `2026-12-${d}`),
    );
    const totals = lines.filter((line) => line.startsWith('| Total'));
    expect(totals).toHaveLength(2);
    const pricesColumn = FIELDS.indexOf('prices') + 2;
    expect(totals[0]?.split('|')[pricesColumn]?.trim()).toBe('2');
    expect(totals[1]?.split('|')[pricesColumn]?.trim()).toBe('9');
    expect(lines.join('\n')).not.toContain('hold no count');
  });

  it('says so when the seven days hold no count, pointing to design §5', async () => {
    const { fetch } = fakeFetch({ '2026-12-01': { prices: 7 } });
    const out = (await reported('2026-12-01', '2026-12-20', fetch)).join('\n');
    expect(out).toContain('The last seven days hold no count');
    expect(out).toContain('docs/research/measurement-2026-12.md §5');
  });

  it('carries the error lines: prices counts files, so records err high and the Keep share low', async () => {
    const { fetch } = fakeFetch({});
    const out = (await reported('2026-12-10', '2026-12-10', fetch)).join('\n');
    expect(out).toMatch(/records err high by the coins per record/);
    expect(out).toMatch(/Keep share errs low/);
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

  it('refuse a missing or impossible day and a --to before --from', () => {
    expect(parseArgs([], '2026-12-10')).toMatch(/--from/);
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
    expect(printed).toContain('Window 1, 2026-12-10');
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
