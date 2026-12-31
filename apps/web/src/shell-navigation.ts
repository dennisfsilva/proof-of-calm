// The navigations the worker answers from a precached document (ADR-0045 §5): the product's routes from the planner's,
// `/app` and what is below it from the new app's (ADR-0071 item 2), and never a public page under /en/ or /pt/, which
// is a prerendered file of its own (ADR-0045 Deviations of 2026-11-15 and 2026-12-09).

/** The product's routes, a path or a query after them, as vercel.json rewrites them to the shell (§1). */
export const shellRoutes = (routes: readonly string[]): RegExp => new RegExp(`^/(?:${routes.join('|')})(?:[/?]|$)`);

/** The new app's paths, `/app` and everything under it, as vercel.json rewrites them to its document. */
export const APP_PATHS = /^\/app(?:\/|$)/;

/** The public pages under /en/ and /pt/: the worker's denylist, which Serwist reads before the allowlist. */
export const PUBLIC_PAGES = /^\/(?:en|pt)\//;

/**
 * The landing page, the counted doors, the old price page and Pricing in both languages, and the two answers about shares
 * and ETFs, which are in Portuguese alone: the worker leaves them to the network, so each opening is counted (lib/counts).
 * Nobody needs a price offline. Three counted pages are not here and keep their copy: "Keep this record" (/en/keep,
 * /pt/keep), What to keep, and the guide to tax, because a list and a guide are worth more offline than one opening in
 * the count (ADR-0045, Deviations recorded on 2026-12-10 and 2026-12-31).
 */
export const COUNTED_PAGES =
  /^\/(?:(?:en|pt)\/?$|(?:(?:en|pt)\/(?:door|price)|en\/pricing|pt\/preco|pt\/acoes-e-etfs\/(?:sim|nao))(?:\/|$))/;
