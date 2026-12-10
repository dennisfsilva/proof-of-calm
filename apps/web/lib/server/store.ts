import 'server-only';
import { Redis, type RedisConfigNodejs } from '@upstash/redis';
import type { CountField } from '../counts/fields';

// The small key-value store the route handlers share (.env.example): Upstash Redis in eu-central-1 when
// both variables of one pair are set (pairFromEnv), otherwise memory, which is per function instance and empties on a cold
// start. Callers treat every failure as "nothing stored": a store problem never fails a response.
export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  /** Stores `value` at `key`; with `ttlSeconds`, the value expires that long after this write. */
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  /**
   * Adds one to `field` of the hash at `key`, which expires `ttlSeconds` after its last increment; once
   * the hash holds `cap.maxFields` fields, a field it does not hold counts under `cap.overflow` instead.
   */
  increment(key: string, field: string, ttlSeconds: number, cap: FieldCap): Promise<void>;
  /**
   * Adds one to a fixed field of the hash at `key` (the measurement record, ADR-0063): the field set is
   * closed, so no cap; the hash expires `ttlSeconds` after the increment that created its first field.
   */
  count(key: string, field: CountField, ttlSeconds: number): Promise<void>;
  counts(key: string): Promise<Record<string, number>>;
}

/** What the counting middleware writes through. */
export type CountStore = Pick<KeyValueStore, 'count'>;

/** Bounds a counting hash whose field names come from outside: at most `maxFields` + 1 fields. */
export type FieldCap = { readonly maxFields: number; readonly overflow: string };

/** What the prices handler shares across the function's instances (ADR-0045 §2): a value with a time to live. */
export type SharedCache = Pick<KeyValueStore, 'get' | 'set'>;

/** `now` is injectable for tests; it decides when a value's time to live has passed. */
export function memoryStore(now: () => number = Date.now): KeyValueStore {
  const values = new Map<string, { readonly value: string; readonly expiresAt: number }>();
  const hashes = new Map<string, { readonly fields: Map<string, number>; expiresAt: number }>();
  const liveHash = (key: string) => {
    const stored = hashes.get(key);
    if (stored === undefined || now() < stored.expiresAt) return stored;
    hashes.delete(key);
    return undefined;
  };
  return {
    get: async (key) => {
      const stored = values.get(key);
      if (stored === undefined) return null;
      if (now() < stored.expiresAt) return stored.value;
      values.delete(key);
      return null;
    },
    set: async (key, value, ttlSeconds) => {
      values.set(key, {
        value,
        expiresAt: ttlSeconds === undefined ? Number.POSITIVE_INFINITY : now() + ttlSeconds * 1000,
      });
    },
    increment: async (key, field, ttlSeconds, cap) => {
      const hash = liveHash(key) ?? { fields: new Map<string, number>(), expiresAt: 0 };
      const counted = hash.fields.has(field) || hash.fields.size < cap.maxFields ? field : cap.overflow;
      hash.fields.set(counted, (hash.fields.get(counted) ?? 0) + 1);
      hash.expiresAt = now() + ttlSeconds * 1000;
      hashes.set(key, hash);
    },
    count: async (key, field, ttlSeconds) => {
      const hash = liveHash(key) ?? { fields: new Map<string, number>(), expiresAt: Number.POSITIVE_INFINITY };
      const value = (hash.fields.get(field) ?? 0) + 1;
      hash.fields.set(field, value);
      if (value === 1) hash.expiresAt = now() + ttlSeconds * 1000;
      hashes.set(key, hash);
    },
    counts: async (key) => Object.fromEntries(liveHash(key)?.fields ?? []),
  };
}

type RedisCommands = Pick<Redis, 'get' | 'set' | 'hincrby' | 'expire' | 'hgetall' | 'hlen' | 'hexists'>;

export function upstashStore(redis: RedisCommands): KeyValueStore {
  return {
    get: async (key) => {
      const value = await redis.get<unknown>(key);
      return typeof value === 'string' ? value : null;
    },
    set: async (key, value, ttlSeconds) => {
      await (ttlSeconds === undefined ? redis.set(key, value) : redis.set(key, value, { ex: ttlSeconds }));
    },
    // At most three commands, the hash never read whole: HLEN, then below the cap HINCRBY and EXPIRE;
    // at the cap HEXISTS and HINCRBY of the field or the overflow, with no EXPIRE, since the increments
    // that filled the hash set it. Concurrent increments can pass the cap by the requests in flight.
    increment: async (key, field, ttlSeconds, cap) => {
      if ((await redis.hlen(key)) < cap.maxFields) {
        await redis.hincrby(key, field, 1);
        await redis.expire(key, ttlSeconds);
        return;
      }
      const known = (await redis.hexists(key, field)) === 1;
      await redis.hincrby(key, known ? field : cap.overflow, 1);
    },
    // One command, two when the field is new: HINCRBY, then EXPIRE only when it returns 1. A lost
    // EXPIRE leaves the day's key without an end, which the weekly report prints.
    count: async (key, field, ttlSeconds) => {
      if ((await redis.hincrby(key, field, 1)) === 1) await redis.expire(key, ttlSeconds);
    },
    counts: async (key) => {
      const hash = (await redis.hgetall<Record<string, unknown>>(key)) ?? {};
      return Object.fromEntries(Object.entries(hash).map(([field, count]) => [field, Number(count)]));
    },
  };
}

type Env = Readonly<Record<string, string | undefined>>;

/** The store's REST pair: the UPSTASH names first, then the ones Vercel's Marketplace sets (.env.example). */
function pairFromEnv(env: Env): { readonly url: string; readonly token: string } | null {
  for (const [url, token] of [
    [env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN],
    [env.KV_REST_API_URL, env.KV_REST_API_TOKEN],
  ]) {
    if (url && token) return { url, token };
  }
  return null;
}

const connectRedis = (config: RedisConfigNodejs): RedisCommands => new Redis(config);

/**
 * Upstash when it is configured, memory otherwise; a route module creates one per instance. A Vercel
 * preview or development environment always gets memory, so a pair set there never reaches the
 * production store; production and a run outside Vercel (no `VERCEL_ENV`) read the pair.
 */
export function storeFromEnv(env: Env = process.env, connect = connectRedis): KeyValueStore {
  if (env.VERCEL_ENV === 'preview' || env.VERCEL_ENV === 'development') return memoryStore();
  const pair = pairFromEnv(env);
  if (pair === null) return memoryStore();
  // Strings in, strings out, and one quick retry: the store is a fallback, never a wait.
  return upstashStore(connect({ ...pair, automaticDeserialization: false, retry: { retries: 1, backoff: () => 50 } }));
}

/**
 * The counts' store (ADR-0063 decision 3): Upstash only in Vercel's production environment, so a
 * preview, `pnpm dev` and the e2e runs count into memory whatever variables they hold. With no retry:
 * a failed count is lost, never retried in the request's `waitUntil`. Production with neither pair
 * writes one error line per instance at its first count and counts nothing; so does a pair the client
 * refuses (a malformed URL), named by the error's name alone, since its message quotes the URL.
 */
export function countStoreFromEnv(env: Env, log: Pick<Console, 'error'>, connect = connectRedis): CountStore {
  if (env.VERCEL_ENV !== 'production') return memoryStore();
  const pair = pairFromEnv(env);
  let why = 'no store pair is set (.env.example)';
  if (pair !== null) {
    try {
      return upstashStore(connect({ ...pair, automaticDeserialization: false, retry: { retries: 0 } }));
    } catch (error) {
      why = `the store client refused its pair (${error instanceof Error ? error.name : 'unknown error'})`;
    }
  }
  let told = false;
  return {
    count: async () => {
      if (told) return;
      told = true;
      log.error(`counts: VERCEL_ENV is production and ${why}; nothing is counted`);
    },
  };
}
