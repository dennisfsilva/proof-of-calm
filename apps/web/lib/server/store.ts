import 'server-only';
import { Redis } from '@upstash/redis';

// The small key-value store the route handlers share (.env.example): Upstash Redis in eu-central-1 when
// both variables are set, otherwise memory, which is per function instance and empties on a cold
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
  counts(key: string): Promise<Record<string, number>>;
}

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
    counts: async (key) => {
      const hash = (await redis.hgetall<Record<string, unknown>>(key)) ?? {};
      return Object.fromEntries(Object.entries(hash).map(([field, count]) => [field, Number(count)]));
    },
  };
}

/** Upstash when it is configured, memory otherwise; a route module creates one per instance. */
export function storeFromEnv(env: Readonly<Record<string, string | undefined>> = process.env): KeyValueStore {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return memoryStore();
  // Strings in, strings out, and one quick retry: the store is a fallback, never a wait.
  return upstashStore(
    new Redis({ url, token, automaticDeserialization: false, retry: { retries: 1, backoff: () => 50 } }),
  );
}
