import { type Instant, PriceSnapshotSchema } from '@proofofcalm/core';
import { describe, expect, it } from 'vitest';
import { toSnapshot } from './snapshot';

const fetchedAt = '2026-10-17T09:00:00.000Z' as Instant;

describe('toSnapshot', () => {
  it('keeps positive prices of the allow-listed coins, at ten significant figures below 0.1', () => {
    const snapshot = toSnapshot(
      {
        pepe: { eur: 0.000_006_123_456_789_9, usd: 0 },
        bitcoin: { eur: 60_000, usd: null },
        'unknown-coin': { eur: 1 },
      },
      'EUR',
      fetchedAt,
    );
    expect(snapshot).toEqual({ at: fetchedAt, prices: { BTC: { EUR: '60000' }, PEPE: { EUR: '0.00000612345679' } } });
  });

  it('keeps ten significant figures of a price under a millionth (3.123456789e-7 → 0.0000003123456789)', () => {
    const snapshot = toSnapshot({ bittorrent: { eur: 3.123456789e-7 } }, 'EUR', fetchedAt);
    expect(snapshot?.prices).toEqual({ BTT: { EUR: '0.0000003123456789' } });
  });

  it('writes every price of 0.1 or more as before (73732.75, 0.4568)', () => {
    const snapshot = toSnapshot(
      { bitcoin: { eur: 73_732.75, usd: 0.1 }, cardano: { eur: 0.4568, usd: 0.123_456_789_04 } },
      'EUR',
      fetchedAt,
    );
    expect(snapshot?.prices).toEqual({
      BTC: { EUR: '73732.75', USD: '0.1' },
      ADA: { EUR: '0.4568', USD: '0.123456789' },
    });
  });

  it('never rounds a positive price to 0 (4.2e-11 → 0.000000000042)', () => {
    expect(toSnapshot({ bittorrent: { eur: 4.2e-11 } }, 'EUR', fetchedAt)?.prices).toEqual({
      BTT: { EUR: '0.000000000042' },
    });
  });

  it('the result passes PriceSnapshotSchema', () => {
    const snapshot = toSnapshot(
      { bittorrent: { eur: 3.123456789e-7, usd: 4.2e-11 }, bitcoin: { eur: 73_732.75 } },
      'EUR',
      fetchedAt,
    );
    expect(PriceSnapshotSchema.safeParse(snapshot).success).toBe(true);
  });

  it('skips a coin with no usable price, and gives nothing when no coin has one', () => {
    expect(toSnapshot({ bitcoin: { eur: -1, usd: Number.NaN } }, 'EUR', fetchedAt)).toBeNull();
    expect(toSnapshot({}, 'EUR', fetchedAt)).toBeNull();
  });

  it('dates the snapshot by the latest upstream update, else by the fetch', () => {
    const matrix = { bitcoin: { eur: 1, last_updated_at: 1_760_691_540 }, ethereum: { eur: 1, last_updated_at: 1 } };
    expect(toSnapshot(matrix, 'EUR', fetchedAt)?.at).toBe('2025-10-17T08:59:00.000Z');
  });
});
