import {
  type Coin,
  type CoinId,
  type EntityId,
  type Instant,
  type Money,
  readBackup,
  type Units,
} from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { KEEP_VENUES, type KeepCountries, KeepCountriesSchema, keepFile } from './keep-file';
import { KEPT_KEY, recordDigest, writeKept } from './kept';
import type { PageRecord, Purchase } from './record';

// The keep page's record file (docs/DOMAIN.md §3.11 and §3.13): the tab's record as the core's page backup, the
// country chosen on the record page under its profile (Portugal's, else the generic one), each file's purchase under
// the venue the app's own exchange import stores, and the purchases the file cannot hold counted.

const NOW = '2026-12-09T10:00:00.000Z' as Instant;
const COINS: Coin[] = [
  { id: 'BTC' as CoinId, name: 'Bitcoin', geckoId: 'bitcoin', decimals: 8 },
  { id: 'ETH' as CoinId, name: 'Ethereum', geckoId: 'ethereum', decimals: 6 },
];
const COUNTRIES: KeepCountries = {
  PT: { code: 'PT', ruleVersion: 3, holdingRule: { kind: 'days', days: 365, effect: 'exempt' } },
  XX: { code: 'XX', ruleVersion: 1, holdingRule: { kind: 'none' } },
};
const ID = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

const purchase = (n: number, fields: Partial<Purchase> = {}): Purchase => ({
  id: ID(n),
  coin: 'BTC' as CoinId,
  paid: '100' as Money,
  date: `2025-03-0${n}` as Purchase['date'],
  units: '0.001' as Units,
  estimated: true,
  krakenOnly: true,
  fromUsd: false,
  ...fields,
});
const record = (purchases: Purchase[], country: PageRecord['country'] = null): PageRecord => ({
  v: 1,
  country,
  purchases,
});

const written = (input: PageRecord) => {
  const result = keepFile(input, COINS, COUNTRIES, NOW);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
};

describe('keepFile', () => {
  it('writes Portugal under its profile and any other country, or none, under the generic one', () => {
    expect(written(record([purchase(1)], 'pt')).file.plan).toMatchObject({ country: 'PT', countryRuleVersion: 3 });
    expect(written(record([purchase(1)], 'pt')).file.plan.holdingRule).toEqual(COUNTRIES.PT.holdingRule);
    for (const country of ['other', null] as const) {
      const { plan } = written(record([purchase(1)], country)).file;
      expect(plan).toMatchObject({ country: 'XX', countryRuleVersion: 1, holdingRule: { kind: 'none' } });
    }
  });

  it('pins the venue labels to those the app’s exchange import stores (settings’ EXCHANGE_NAMES)', () => {
    expect(KEEP_VENUES).toEqual({ kraken: 'Kraken', 'trade-republic': 'Trade Republic' });
  });

  it('gives a file’s purchase its exchange as the venue, a typed one none, and a missing fee null', () => {
    const typed = purchase(1);
    const kraken = purchase(2, { from: 'kraken', fee: '0.26' as Money, estimated: false, krakenOnly: false });
    const tr = purchase(3, { from: 'trade-republic', estimated: false, krakenOnly: false });
    const { entries } = written(record([typed, kraken, tr])).file;
    expect(entries.map(({ id, venue, fee }) => ({ id, venue, fee }))).toEqual([
      { id: ID(1), venue: null, fee: null },
      { id: ID(2), venue: 'Kraken', fee: '0.26' },
      { id: ID(3), venue: 'Trade Republic', fee: null },
    ]);
  });

  it('counts the purchases left out: without units, under an id no entry takes, or of a coin the page lacks', () => {
    const kept = written(
      record([
        purchase(1),
        purchase(2, { units: null, krakenOnly: false }),
        purchase(3, { id: 'not-an-entity-id' }),
        purchase(4, { coin: 'SOL' as CoinId }),
      ]),
    );
    expect(kept.leftOut).toBe(3);
    expect(kept.file.entries.map((entry) => entry.id)).toEqual([ID(1) as EntityId]);
  });

  it('a file that leaves a purchase out gets no kept stamp, and one that holds every purchase does', () => {
    const values = new Map<string, string>();
    const storage = {
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };
    const partial = record([purchase(1), purchase(2, { units: null, krakenOnly: false })]);
    writeKept(storage, partial, NOW, written(partial).leftOut);
    expect(values.has(KEPT_KEY)).toBe(false);
    const whole = record([purchase(1), purchase(2)]);
    writeKept(storage, whole, NOW, written(whole).leftOut);
    expect(JSON.parse(values.get(KEPT_KEY) as string)).toEqual({ v: 1, at: NOW, digest: recordDigest(whole) });
  });

  it('refuses a record with no purchase the file can hold', () => {
    expect(keepFile(record([]), COINS, COUNTRIES, NOW)).toEqual({ ok: false, error: { code: 'no-purchases' } });
    const none = keepFile(record([purchase(1, { units: null, krakenOnly: false })]), COINS, COUNTRIES, NOW);
    expect(none).toEqual({ ok: false, error: { code: 'no-purchases' } });
  });

  it('writes a file the app’s backup reader takes back after JSON', () => {
    const { file } = written(
      record([purchase(1), purchase(2, { from: 'kraken', estimated: false, krakenOnly: false })], 'pt'),
    );
    const read = readBackup(JSON.parse(JSON.stringify(file)));
    expect(read.ok).toBe(true);
    if (read.ok) expect(read.value.entries).toHaveLength(2);
  });

  it('reads the countries the page carries and refuses a country without its rule', () => {
    expect(KeepCountriesSchema.safeParse(JSON.parse(JSON.stringify(COUNTRIES))).success).toBe(true);
    expect(KeepCountriesSchema.safeParse({ PT: COUNTRIES.PT }).success).toBe(false);
    expect(KeepCountriesSchema.safeParse({ ...COUNTRIES, XX: { code: 'XX', ruleVersion: 1 } }).success).toBe(false);
  });
});
