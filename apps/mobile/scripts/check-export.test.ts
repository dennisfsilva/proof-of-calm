import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { API_ORIGIN, checkExport } from './check-export';

const INDEX =
  '<!doctype html><html><body><div id="root"></div><script data-entry="/assets/main-abc.js">(function(){})()</script></body></html>';
/** The checks with the reference closes unpublished, PUBLISH.display as it stands. */
const check = (dist: string) => checkExport(dist, { publish: false });
const BUNDLE = `const base="${API_ORIGIN}";fetch(\`\${base}\${"/api/prices"}\`);`;

const dirs: string[] = [];
function exportWith(files: Record<string, string>): string {
  const dist = mkdtempSync(join(tmpdir(), 'poc-export-'));
  dirs.push(dist);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(dist, name, '..'), { recursive: true });
    writeFileSync(join(dist, name), text);
  }
  return dist;
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('checkExport (ADR-0045 §10)', () => {
  it('passes an export with one entry, no worker and the API at the absolute origin', () => {
    expect(check(exportWith({ 'index.html': INDEX, 'assets/main-abc.js': BUNDLE }))).toEqual([]);
  });

  it('fails when the document is missing, and says nothing else then', () => {
    expect(check(exportWith({ 'assets/main-abc.js': BUNDLE }))).toEqual(['dist/index.html is missing']);
  });

  it('fails a document without exactly one /assets/ entry', () => {
    const none = exportWith({ 'index.html': '<!doctype html><html><body></body></html>' });
    expect(check(none)).toContain('index.html loads 0 /assets/ entries, not one');
    const two = exportWith({ 'index.html': INDEX.replace('</body>', '<script src="/assets/b.js"></script></body>') });
    expect(check(two)).toContain('index.html loads 2 /assets/ entries, not one');
  });

  it('fails an emitted sw.js and any service-worker registration', () => {
    const failures = check(
      exportWith({
        'index.html': INDEX,
        'sw.js': 'self.addEventListener("install",()=>{})',
        'assets/main-abc.js': `${BUNDLE}navigator.serviceWorker.register("/sw.js")`,
      }),
    );
    expect(failures).toEqual(['the export holds a sw.js', 'the export registers a service worker']);
  });

  it('fails a relative API call and an API path without the absolute origin', () => {
    const relative = exportWith({ 'index.html': INDEX, 'assets/main-abc.js': 'fetch("/api/prices")' });
    expect(check(relative)).toEqual([
      'the bundle calls /api/ by a relative path',
      `the bundle calls the API without ${API_ORIGIN}`,
    ]);
    const joined = exportWith({ 'index.html': INDEX, 'assets/main-abc.js': 'const p="/api/prices";fetch(base+p)' });
    expect(check(joined)).toEqual([`the bundle calls the API without ${API_ORIGIN}`]);
  });

  it('fails a bundle without the absolute origin even where no API path is visible: the base is in the bundle', () => {
    expect(check(exportWith({ 'index.html': INDEX, 'assets/main-abc.js': 'console.log(1)' }))).toEqual([
      `the bundle calls the API without ${API_ORIGIN}`,
    ]);
  });
});

describe('checkExport, the reference closes (packages/data/README.md, D8)', () => {
  const INDEX_JSON = JSON.stringify({
    currency: 'EUR',
    coins: [
      { coin: 'BTC', first: '2014-01-01', last: '2026-11-30' },
      { coin: 'ETH', first: '2016-01-01', last: '2026-11-30' },
    ],
  });
  const SHELL = { 'index.html': INDEX, 'assets/main-abc.js': BUNDLE };
  const MALFORMED = 'data/prices/index.json is not a dataset index (DatasetIndexSchema)';
  // The ECB rates files, one per currency of FxCurrencySchema, required whatever the index lists.
  const RATES = {
    'data/prices/EUR-USD.json': '{}',
    'data/prices/EUR-GBP.json': '{}',
    'data/prices/EUR-CHF.json': '{}',
  };
  const PRICES = {
    'data/prices/index.json': INDEX_JSON,
    'data/prices/BTC-EUR.json': '{}',
    'data/prices/ETH-EUR.json': '{}',
    ...RATES,
  };

  it('published: passes the index with every file it lists', () => {
    expect(checkExport(exportWith({ ...SHELL, ...PRICES }), { publish: true })).toEqual([]);
  });

  it('published: fails without the index, or without a file the index lists', () => {
    expect(checkExport(exportWith(SHELL), { publish: true })).toEqual(['data/prices/index.json is missing']);
    const { 'data/prices/ETH-EUR.json': _eth, ...withoutEth } = PRICES;
    expect(checkExport(exportWith({ ...SHELL, ...withoutEth }), { publish: true })).toEqual([
      'data/prices/ETH-EUR.json is missing',
    ]);
    const { 'data/prices/EUR-GBP.json': _gbp, ...withoutGbp } = PRICES;
    expect(checkExport(exportWith({ ...SHELL, ...withoutGbp }), { publish: true })).toEqual([
      'data/prices/EUR-GBP.json is missing',
    ]);
    const empty = { ...SHELL, 'data/prices/index.json': '{"currency":"EUR","coins":[]}' };
    expect(checkExport(exportWith(empty), { publish: true })).toEqual(['data/prices/index.json lists no coins']);
  });

  it('published: fails a malformed index without widening what data/ may hold', () => {
    const btc = { coin: 'BTC', first: '2014-01-01', last: '2026-11-30' };
    const malformed = [
      { coins: [btc] },
      { currency: 'EUR', coins: [{ first: '2014-01-01', last: '2026-11-30' }] },
      { currency: 'EUR', coins: [btc, btc] },
      { coins: 'none' },
    ].map((index) => JSON.stringify(index));
    for (const index of [...malformed, 'not json']) {
      const files = { ...SHELL, ...PRICES, 'data/prices/index.json': index, 'data/prices/BTC-undefined.json': '{}' };
      expect(checkExport(exportWith(files), { publish: true })).toEqual([MALFORMED]);
    }
  });

  it('published: fails each file under data/ the index does not list, naming each one', () => {
    const onlyBtc = JSON.stringify({
      currency: 'EUR',
      coins: [{ coin: 'BTC', first: '2014-01-01', last: '2026-11-30' }],
    });
    const extra = exportWith({
      ...SHELL,
      'data/prices/index.json': onlyBtc,
      'data/prices/BTC-EUR.json': '{}',
      'data/prices/ETH-EUR.json': '{}',
      ...RATES,
      'data/prices/notes.txt': 'notes',
      'data/other/leak.json': '{}',
    });
    expect(checkExport(extra, { publish: true })).toEqual([
      'data/other/leak.json is not listed by data/prices/index.json',
      'data/prices/ETH-EUR.json is not listed by data/prices/index.json',
      'data/prices/notes.txt is not listed by data/prices/index.json',
    ]);
  });

  it('published: fails an unlisted coin file, another currency’s rates, a non-JSON file and a file elsewhere under data/', () => {
    const notListed = (file: string) => `${file} is not listed by data/prices/index.json`;
    const unlisted = [
      'data/prices/SOL-EUR.json',
      'data/prices/EUR-JPY.json',
      'data/prices/notes.txt',
      'data/other/leak.json',
    ];
    for (const file of unlisted) {
      expect(checkExport(exportWith({ ...SHELL, ...PRICES, [file]: '{}' }), { publish: true })).toEqual([
        notListed(file),
      ]);
    }
  });

  it('unpublished: passes without data/ and fails with any file under it', () => {
    expect(check(exportWith(SHELL))).toEqual([]);
    expect(check(exportWith({ ...SHELL, ...PRICES }))).toEqual(['the export holds data/ while PUBLISH.display is off']);
  });
});
