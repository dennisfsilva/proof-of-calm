import { CatalogueReviewSchema, type ContentCoin } from '@proofofcalm/content';
import { describe, expect, it } from 'vitest';
import { COINS, PAIRS, REVIEWED, reviewFiles } from './files.ts';
import type { Proposal } from './propose.ts';

const current: ContentCoin[] = [
  { id: 'BTC', name: 'Bitcoin', geckoId: 'bitcoin', decimals: 8 },
  { id: 'DOT', name: 'Polkadot', geckoId: 'polkadot', decimals: 8 },
];
const proposal: Proposal = {
  enter: [],
  retire: [{ id: 'DOT', date: '2027-01-05', why: 'left the top 125' }],
  restore: [],
  drift: [],
  needsHuman: [],
  pairs: { BTC: { kraken: { EUR: 'XXBTZEUR' } } },
  decimals: {},
};

describe('reviewFiles', () => {
  it('writes nothing on a dry run, not even the review date', () => {
    expect(reviewFiles(false, current, proposal, '2027-01-05')).toEqual([]);
  });

  it("writes coins.json, pairs.json and the review's date with --write", () => {
    const files = new Map(reviewFiles(true, current, proposal, '2027-01-05').map(([url, text]) => [url.href, text]));
    expect([...files.keys()]).toEqual([COINS.href, PAIRS.href, REVIEWED.href]);
    expect(files.get(REVIEWED.href)).toBe('{ "reviewed": "2027-01-05" }\n');
    expect(CatalogueReviewSchema.parse(JSON.parse(files.get(REVIEWED.href) ?? ''))).toEqual({ reviewed: '2027-01-05' });
    expect(files.get(COINS.href)).toContain(
      '{ "id": "DOT", "name": "Polkadot", "geckoId": "polkadot", "decimals": 8, ',
    );
    expect(files.get(COINS.href)).toContain('"retired": "2027-01-05"');
    expect(files.get(PAIRS.href)).toBe('{\n  "BTC": { "kraken": { "EUR": "XXBTZEUR" } }\n}\n');
  });

  it('names the files the content package reads', () => {
    expect(REVIEWED.pathname).toMatch(/\/packages\/content\/coins-review\.json$/u);
    expect(COINS.pathname).toMatch(/\/packages\/content\/coins\.json$/u);
  });
});
