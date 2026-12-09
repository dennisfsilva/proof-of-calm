// The keep page's record file (docs/DOMAIN.md §3.11 and §3.13): the tab's record as the core's page backup. Plain
// TypeScript with no React, so the keep island bundles it (apps/web/scripts/bundle-islands.test.ts).
import {
  type Coin,
  CountryCodeSchema,
  EntityIdSchema,
  HoldingRuleSchema,
  type Instant,
  ok,
  type PageBackup,
  type PageBackupError,
  type PagePurchase,
  pageBackup,
  type Result,
} from '@proofofcalm/core';
import * as z from 'zod/mini';
import type { PageRecord, Purchase } from './record';

/** The venue a file's purchase is stored under: the names the app's own exchange import stores (settings). */
export const KEEP_VENUES = { kraken: 'Kraken', 'trade-republic': 'Trade Republic' } as const;

const KeepCountrySchema = z.strictObject({
  code: CountryCodeSchema,
  ruleVersion: z.int().check(z.minimum(0)),
  holdingRule: HoldingRuleSchema,
});
/** Portugal's profile and the generic one, which a country of other or none restores under; written at build time. */
export const KeepCountriesSchema = z.strictObject({ PT: KeepCountrySchema, XX: KeepCountrySchema });
export type KeepCountries = z.infer<typeof KeepCountriesSchema>;

/** The purchase as the core takes it, or null when the file cannot hold it: an id the app refuses, or a coin it lacks. */
function pagePurchase(purchase: Purchase, coins: readonly Coin[]): PagePurchase | null {
  const id = EntityIdSchema.safeParse(purchase.id);
  if (!id.success || !coins.some((coin) => coin.id === purchase.coin)) return null;
  return {
    id: id.data,
    coin: purchase.coin,
    date: purchase.date,
    paid: purchase.paid,
    units: purchase.units,
    estimated: purchase.estimated,
    fee: purchase.fee ?? null,
    venue: purchase.from === undefined ? null : KEEP_VENUES[purchase.from],
  };
}

/**
 * The tab's record as the record file: Portugal's rules when the record page's country is Portugal, else the generic
 * profile's; `leftOut` counts every purchase the file does not hold, those without units included.
 */
export function keepFile(
  record: PageRecord,
  coins: readonly Coin[],
  countries: KeepCountries,
  now: Instant,
): Result<PageBackup, PageBackupError> {
  const purchases = record.purchases
    .map((purchase) => pagePurchase(purchase, coins))
    .filter((each): each is PagePurchase => each !== null);
  const country = record.country === 'pt' ? countries.PT : countries.XX;
  const result = pageBackup({ purchases, country, coins, now });
  if (!result.ok) return result;
  return ok({ ...result.value, leftOut: result.value.leftOut + record.purchases.length - purchases.length });
}
