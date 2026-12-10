import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { countStoreFromEnv, memoryStore, storeFromEnv, upstashStore } = await import('./store');

const cap = { maxFields: 500, overflow: 'other' };

describe('the route handlers’ store', () => {
  it('keeps values and counts in memory without Upstash', async () => {
    const store = storeFromEnv({});
    expect(await store.get('prices:last')).toBeNull();
    await store.set('prices:last', '{"at":1}');
    expect(await store.get('prices:last')).toBe('{"at":1}');
    await store.increment('csp:2026-10-17', 'img-src https://example.com', 60, cap);
    await store.increment('csp:2026-10-17', 'img-src https://example.com', 60, cap);
    await store.increment('csp:2026-10-17', 'script-src eval', 60, cap);
    expect(await store.counts('csp:2026-10-17')).toEqual({ 'img-src https://example.com': 2, 'script-src eval': 1 });
    expect(await memoryStore().counts('csp:2026-10-17')).toEqual({});
  });

  it('forgets a value in memory once its time to live has passed', async () => {
    let now = 0;
    const store = memoryStore(() => now);
    await store.set('prices:last', 'copy', 60);
    now = 59_999;
    expect(await store.get('prices:last')).toBe('copy');
    now = 60_000;
    expect(await store.get('prices:last')).toBeNull();
  });

  it('forgets a hash in memory once its time to live has passed since the last increment', async () => {
    let t = 0;
    const store = memoryStore(() => t);
    await store.increment('k', 'f', 60, cap);
    t = 30_000;
    await store.increment('k', 'f', 60, cap);
    t = 89_999;
    expect(await store.counts('k')).toEqual({ f: 2 });
    t = 90_000;
    expect(await store.counts('k')).toEqual({});
    await store.increment('k', 'f', 60, cap);
    expect(await store.counts('k')).toEqual({ f: 1 });
  });

  it('counts a new field under the overflow field once the hash holds maxFields, in memory', async () => {
    const store = memoryStore();
    const small = { maxFields: 2, overflow: 'other' };
    for (const field of ['a', 'b', 'c', 'a', 'd', 'b']) await store.increment('k', field, 60, small);
    expect(await store.counts('k')).toEqual({ a: 2, b: 2, other: 2 });
  });

  it('maps the operations onto Redis commands, strings only', async () => {
    const redis = {
      get: vi.fn(async (): Promise<unknown> => 'stored'),
      set: vi.fn(async () => 'OK' as const),
      hincrby: vi.fn(async () => 1),
      expire: vi.fn(async () => 1 as const),
      hgetall: vi.fn(async (): Promise<Record<string, unknown> | null> => ({ 'script-src inline': '3' })),
      hlen: vi.fn(async () => 0),
      hexists: vi.fn(async () => 0),
    };
    const store = upstashStore(redis as never);
    expect(await store.get('key')).toBe('stored');
    redis.get.mockResolvedValueOnce(42);
    expect(await store.get('key')).toBeNull();
    await store.set('key', 'value');
    await store.set('prices:last', 'copy', 86_400);
    await store.increment('csp:2026-10-17', 'script-src inline', 63_072_000, cap);
    expect(redis.set).toHaveBeenCalledWith('key', 'value');
    expect(redis.set).toHaveBeenCalledWith('prices:last', 'copy', { ex: 86_400 });
    expect(redis.hlen).toHaveBeenCalledWith('csp:2026-10-17');
    expect(redis.hexists).not.toHaveBeenCalled();
    expect(redis.hincrby).toHaveBeenCalledWith('csp:2026-10-17', 'script-src inline', 1);
    expect(redis.expire).toHaveBeenCalledWith('csp:2026-10-17', 63_072_000);
    expect(await store.counts('csp:2026-10-17')).toEqual({ 'script-src inline': 3 });
    redis.hgetall.mockResolvedValueOnce(null);
    expect(await store.counts('csp:2026-10-18')).toEqual({});
  });

  it('caps the fields of an Upstash hash with at most three commands per increment', async () => {
    const redis = {
      hincrby: vi.fn(async () => 1),
      expire: vi.fn(async () => 1 as const),
      hlen: vi.fn(async () => cap.maxFields),
      hexists: vi.fn(async () => 0),
    };
    const store = upstashStore(redis as never);
    await store.increment('csp:2026-10-17', 'img-src https://new.example', 60, cap);
    expect(redis.hexists).toHaveBeenCalledWith('csp:2026-10-17', 'img-src https://new.example');
    expect(redis.hincrby).toHaveBeenLastCalledWith('csp:2026-10-17', 'other', 1);
    redis.hexists.mockResolvedValueOnce(1);
    await store.increment('csp:2026-10-17', 'img-src https://known.example', 60, cap);
    expect(redis.hincrby).toHaveBeenLastCalledWith('csp:2026-10-17', 'img-src https://known.example', 1);
    expect(redis.expire).not.toHaveBeenCalled();
    const commands = [redis.hlen, redis.hexists, redis.hincrby, redis.expire].map(
      (command) => command.mock.calls.length,
    );
    expect(commands.reduce((sum, count) => sum + count, 0)).toBe(6);
    redis.hlen.mockResolvedValueOnce(cap.maxFields - 1);
    await store.increment('csp:2026-10-17', 'img-src https://last.example', 60, cap);
    expect(redis.hincrby).toHaveBeenLastCalledWith('csp:2026-10-17', 'img-src https://last.example', 1);
    expect(redis.expire).toHaveBeenCalledWith('csp:2026-10-17', 60);
  });

  it('uses Upstash only when both variables are set', async () => {
    const memory = storeFromEnv({ UPSTASH_REDIS_REST_URL: 'https://eu1.upstash.io' });
    await memory.set('key', 'value');
    expect(await memory.get('key')).toBe('value');
    const upstash = storeFromEnv({
      UPSTASH_REDIS_REST_URL: 'https://eu1.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'token',
    });
    expect(Object.keys(upstash)).toEqual(['get', 'set', 'increment', 'count', 'counts']);
  });

  it('reads the UPSTASH pair first, then the Marketplace’s KV pair', () => {
    const connect = vi.fn((_config: unknown) => ({}) as never);
    storeFromEnv({ KV_REST_API_URL: 'https://kv.upstash.io', KV_REST_API_TOKEN: 'kv' }, connect);
    storeFromEnv({ ...BOTH_PAIRS }, connect);
    expect(connect.mock.calls.map(([config]) => config)).toMatchObject([
      { url: 'https://kv.upstash.io', token: 'kv', retry: { retries: 1 } },
      { url: 'https://eu1.upstash.io', token: 'up', retry: { retries: 1 } },
    ]);
  });

  it('keeps a preview and development in memory with either pair set, production on Upstash', async () => {
    const connect = vi.fn((_config: unknown) => ({}) as never);
    const KV = { KV_REST_API_URL: 'https://kv.upstash.io', KV_REST_API_TOKEN: 'kv' };
    const UPSTASH = { UPSTASH_REDIS_REST_URL: 'https://eu1.upstash.io', UPSTASH_REDIS_REST_TOKEN: 'up' };
    for (const VERCEL_ENV of ['preview', 'development']) {
      for (const pair of [KV, UPSTASH, BOTH_PAIRS]) {
        const store = storeFromEnv({ ...pair, VERCEL_ENV }, connect);
        await store.set('key', 'value');
        expect(await store.get('key')).toBe('value');
      }
    }
    expect(connect).not.toHaveBeenCalled();
    storeFromEnv({ ...BOTH_PAIRS, VERCEL_ENV: 'production' }, connect);
    expect(connect.mock.calls.map(([config]) => config)).toMatchObject([{ url: 'https://eu1.upstash.io' }]);
  });
});

const BOTH_PAIRS = {
  UPSTASH_REDIS_REST_URL: 'https://eu1.upstash.io',
  UPSTASH_REDIS_REST_TOKEN: 'up',
  KV_REST_API_URL: 'https://kv.upstash.io',
  KV_REST_API_TOKEN: 'kv',
};

describe('the counts’ store (ADR-0063 decision 3)', () => {
  it('counts a fixed field in memory, the hash expiring a lifetime after its first field', async () => {
    let t = 0;
    const store = memoryStore(() => t);
    await store.count('count:2026-12-10', 'keep', 60);
    t = 30_000;
    await store.count('count:2026-12-10', 'keep', 60);
    await store.count('count:2026-12-10', 'prices', 60);
    expect(await store.counts('count:2026-12-10')).toEqual({ keep: 2, prices: 1 });
    t = 59_999;
    expect(await store.counts('count:2026-12-10')).toEqual({ keep: 2, prices: 1 });
    t = 90_000;
    expect(await store.counts('count:2026-12-10')).toEqual({});
  });

  it('sends HINCRBY, then EXPIRE only when it returns 1, and never HLEN or HEXISTS', async () => {
    const redis = {
      hincrby: vi.fn(async () => 1),
      expire: vi.fn(async () => 1 as const),
      hlen: vi.fn(async () => 0),
      hexists: vi.fn(async () => 0),
    };
    const store = upstashStore(redis as never);
    await store.count('count:2026-12-10', 'door:bitpanda', 63_072_000);
    redis.hincrby.mockResolvedValueOnce(2);
    await store.count('count:2026-12-10', 'door:bitpanda', 63_072_000);
    expect(redis.hincrby).toHaveBeenCalledTimes(2);
    expect(redis.hincrby).toHaveBeenCalledWith('count:2026-12-10', 'door:bitpanda', 1);
    expect(redis.expire).toHaveBeenCalledTimes(1);
    expect(redis.expire).toHaveBeenCalledWith('count:2026-12-10', 63_072_000);
    expect(redis.hlen).not.toHaveBeenCalled();
    expect(redis.hexists).not.toHaveBeenCalled();
  });

  it('uses Upstash in production only, UPSTASH before KV, with no retry', () => {
    const log = { error: vi.fn() };
    const connect = vi.fn((_config: unknown) => ({}) as never);
    for (const VERCEL_ENV of [undefined, 'preview', 'development']) {
      countStoreFromEnv({ ...BOTH_PAIRS, VERCEL_ENV }, log, connect);
    }
    expect(connect).not.toHaveBeenCalled();
    countStoreFromEnv({ ...BOTH_PAIRS, VERCEL_ENV: 'production' }, log, connect);
    countStoreFromEnv(
      { KV_REST_API_URL: 'https://kv.upstash.io', KV_REST_API_TOKEN: 'kv', VERCEL_ENV: 'production' },
      log,
      connect,
    );
    expect(connect.mock.calls.map(([config]) => config)).toEqual([
      { url: 'https://eu1.upstash.io', token: 'up', automaticDeserialization: false, retry: { retries: 0 } },
      { url: 'https://kv.upstash.io', token: 'kv', automaticDeserialization: false, retry: { retries: 0 } },
    ]);
    expect(log.error).not.toHaveBeenCalled();
  });

  it('counts a preview with a pair set into memory', async () => {
    const store = countStoreFromEnv({ ...BOTH_PAIRS, VERCEL_ENV: 'preview' }, { error: vi.fn() });
    await store.count('count:2026-12-10', 'keep', 60);
    expect(await (store as ReturnType<typeof memoryStore>).counts('count:2026-12-10')).toEqual({ keep: 1 });
  });

  it('writes one error line per instance in production with neither pair, at the first count', async () => {
    const log = { error: vi.fn() };
    const store = countStoreFromEnv(
      { VERCEL_ENV: 'production', UPSTASH_REDIS_REST_URL: 'https://eu1.upstash.io' },
      log,
    );
    expect(log.error).not.toHaveBeenCalled();
    await store.count('count:2026-12-10', 'keep', 60);
    await store.count('count:2026-12-10', 'prices', 60);
    expect(log.error).toHaveBeenCalledTimes(1);
    expect(String(log.error.mock.calls[0]?.[0])).not.toContain('https://');
  });

  it('counts nothing and says why once when the client cannot be built, a malformed URL among them', async () => {
    const url = 'https://eu1-example.upstash.io ';
    for (const connect of [
      undefined,
      () => {
        throw new TypeError(`bad ${url}`);
      },
    ]) {
      const log = { error: vi.fn() };
      const env = { VERCEL_ENV: 'production', UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: 'secret-token' };
      const store = countStoreFromEnv(env, log, connect);
      await store.count('count:2026-12-10', 'keep', 60);
      await store.count('count:2026-12-10', 'prices', 60);
      expect(log.error).toHaveBeenCalledTimes(1);
      const line = String(log.error.mock.calls[0]?.[0]);
      expect(line).toMatch(/Error/);
      expect(line).not.toContain('upstash.io');
      expect(line).not.toContain('secret-token');
    }
  });
});
