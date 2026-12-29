// The navigations the worker answers from a precached document (ADR-0045 §5): the product's routes from the planner's,
// `/app` and what is below it from the new app's (ADR-0071 item 2), and never a public page under PUBLIC_PREFIXES, which is a prerendered file of its own (ADR-0045 Deviations of 2026-11-15 and
// 2026-12-09).
import { PUBLIC_PREFIXES } from '../lib/site/indexing';

/** The product's routes, a path or a query after them, as vercel.json rewrites them to the shell (§1). */
export const shellRoutes = (routes: readonly string[]): RegExp => new RegExp(`^/(?:${routes.join('|')})(?:[/?]|$)`);

/** The new app's paths, `/app` and everything under it, as vercel.json rewrites them to its document. */
export const APP_PATHS = /^\/app(?:\/|$)/;

/** The public pages under /en/ and /pt/: the worker's denylist, which Serwist reads before the allowlist. */
export const PUBLIC_PAGES = new RegExp(`^/(?:${PUBLIC_PREFIXES.map((prefix) => prefix.slice(1, -1)).join('|')})/`);

/** The counted doors and the price page of both languages, which the worker leaves to the network (lib/counts). */
export const COUNTED_PAGES = /^\/(?:en|pt)\/(?:door|price)(?:\/|$)/;
