import 'server-only';
import { memoryStore, type SharedCache } from './store';

// The cache the prices handler was to share across the function's instances (ADR-0045 §2), today memory
// per warm instance (below). The design is Vercel's regional Runtime Cache, read and written through `getCache()` from `@vercel/functions` (`get(key)`,
// `set(key, value, { ttl })`, https://vercel.com/docs/caching/runtime-cache, read 2026-10-19).
// `@vercel/functions` is not in the catalog: pnpm's `trustPolicy: no-downgrade` refused 3.10.1 ("high-risk
// trust downgrade", the release carries no provenance), and the owner answered no to an entry in
// `trustPolicyExclude` on 2026-10-30 (ADR-0025; ADR-0045, corrections of 2026-12-04), so the Runtime Cache
// store is not built and only a new answer reopens it. The seam stays memory per instance, as
// the Next route handler's copy was: ADR-0006's one call per TTL holds per instance and behind the CDN,
// not across instances. The handler and its tests do not change when it lands.
export function runtimeCacheStore(): SharedCache {
  return memoryStore();
}
