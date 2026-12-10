// The measurement record's counter (ADR-0063; docs/research/measurement-2026-12.md §4), run by Vercel's
// Routing Middleware in front of the counted paths only (apps/web/middleware.ts, its matcher). It reads
// the method, the path and the clock, nothing else of the request: no header, no address, no query
// string, no cookie, and it sets none. A count is one HINCRBY on the UTC day's hash, after the response,
// and its failure is lost: the response never waits for or depends on the store.
import { fromEpochDay } from '@proofofcalm/core';
import { type CountStore, countStoreFromEnv } from '../server/store';
import { COUNT_TTL_SECONDS, COUNTED, type CountField, countKey, offerOfWeek, PRICE_PAGE } from './fields';

export interface CountContext {
  waitUntil(promise: Promise<unknown>): void;
}

export interface CountDeps {
  readonly store: CountStore;
  readonly now: () => number;
}

// The Routing Middleware's answers (as @vercel/functions' next() and rewrite() build them): an empty
// response whose header tells the platform to serve the path, or another path of the same deployment.
const next = (): Response => new Response(null, { headers: { 'x-middleware-next': '1' } });
const rewrite = (url: string): Response => new Response(null, { headers: { 'x-middleware-rewrite': url } });

// Only a GET counts. The price page's rewrite serves HEAD as well, or a link checker's HEAD would find no
// file at /en/price and answer 404; every other method passes through unchanged.
export function handleCount(request: Request, context: CountContext, deps: CountDeps): Response {
  const counts = request.method === 'GET';
  if (!counts && request.method !== 'HEAD') return next();
  const url = new URL(request.url);
  const now = deps.now();
  const tally = (field: CountField) => {
    if (!counts) return;
    const key = countKey(fromEpochDay(Math.floor(now / 86_400_000)));
    // Async, so a store that throws at once rejects here too; the rejection is swallowed.
    context.waitUntil((async () => deps.store.count(key, field, COUNT_TTL_SECONDS))().catch(() => undefined));
  };
  const price = PRICE_PAGE.exec(url.pathname);
  if (price !== null) {
    const offer = offerOfWeek(now);
    tally(`price:${offer}`);
    return rewrite(`${url.origin}/${price[1]}/price/${offer}`);
  }
  const counted = COUNTED.find(({ pattern }) => pattern.test(url.pathname));
  if (counted !== undefined) tally(counted.field);
  return next();
}

let store: CountStore | undefined;

/** The middleware itself: one store per instance, made at the first request (bundled by scripts/bundle-api.ts). */
export default function countMiddleware(request: Request, context: CountContext): Response {
  store ??= countStoreFromEnv(process.env, console);
  return handleCount(request, context, { store, now: Date.now });
}
