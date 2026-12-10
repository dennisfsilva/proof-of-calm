// The measurement record's fixed fields and the paths that pick them (ADR-0063 decisions 1 to 3;
// docs/research/measurement-2026-12.md §1 and §4). A path only picks one of these strings: no field is
// built from request data. The door and offer pages, the record page and the weekly report import the
// slugs, the offers and the key from here; nothing here reads the clock or the request.
import type { CalendarDate } from '@proofofcalm/core';

/** The six doors, in the order of docs/ROADMAP.md M3 Done when 11 (ADR-0063, Readings of 2026-12-10). */
export const DOOR_SLUGS = [
  'bitcoin-address',
  'bitpanda',
  'other-assets',
  'my-exchange',
  'tax-figures',
  'projection',
] as const;
export type DoorSlug = (typeof DOOR_SLUGS)[number];

/** The price page's three offers, one a week in this order (offerOfWeek). */
export const OFFERS = ['yearly-pass', 'after-60-days', 'once'] as const;
export type Offer = (typeof OFFERS)[number];

/** The eleven fields of a day's hash. */
export type CountField = `door:${DoorSlug}` | `price:${Offer}` | 'prices' | 'keep';

const LANGUAGES = ['en', 'pt'] as const;
const exact = (path: string) => new RegExp(`^${path}$`);

/**
 * The counted paths besides the price page, each with its field; a path outside the table counts
 * nothing. `apps/web/middleware.ts`'s matcher lists exactly these paths and the price page's
 * (`fields.test.ts`).
 */
export const COUNTED: readonly { readonly pattern: RegExp; readonly field: CountField }[] = [
  ...DOOR_SLUGS.flatMap((slug) =>
    LANGUAGES.map((lang) => ({ pattern: exact(`/${lang}/door/${slug}`), field: `door:${slug}` as const })),
  ),
  ...LANGUAGES.map((lang) => ({ pattern: exact(`/${lang}/keep`), field: 'keep' as const })),
  // The page's closes files under the rewrite to /data/prices/; the coin picks nothing and is not kept.
  { pattern: /^\/data\/p\/[A-Z0-9]+-EUR\.json$/, field: 'prices' },
];

/** The price page, rewritten to the week's offer page and counted under that offer's field. */
export const PRICE_PAGE = /^\/(en|pt)\/price$/;

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
/** Monday 1970-01-05 00:00 UTC, the start of week 0. */
const FIRST_MONDAY_MS = 4 * DAY_MS;

/** Whole weeks since Monday 1970-01-05 00:00 UTC, modulo 3: by the date alone, so a 53-week year breaks nothing. */
export function offerOfWeek(epochMs: number): Offer {
  const week = Math.floor((epochMs - FIRST_MONDAY_MS) / WEEK_MS);
  return OFFERS[((week % OFFERS.length) + OFFERS.length) % OFFERS.length] ?? OFFERS[0];
}

/** The hash of one UTC day. */
export function countKey(day: CalendarDate): string {
  return `count:${day}`;
}

/** 24 months, as the CSP counts keep theirs (lib/csp-report/report.ts). */
export const COUNT_TTL_SECONDS = 730 * 86_400;
