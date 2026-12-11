// The record page's pure half, exported as `@proofofcalm/app/features/record/site/island` for the page's script
// (.claude/rules/record-page.md): no React and no other feature, so the island's bundle carries none. The closes are
// read from the host's own origin (`lib/closes`), and dates are written through the one formatting layer (ADR-0023).
import type { CoinId } from '@proofofcalm/core';
import { loadReferenceCloses, pageClosesPath } from '../../../lib/closes/reference-closes';

export { deviceTimeZone, todayIn } from '../../../lib/adapters/clock';
export { toPriceHistory } from '../../../lib/closes/reference-closes';

/**
 * A coin's closes as the page fetches every one of them: at `/data/p/`, the path the measurement record counts
 * (ADR-0063), rewritten to the file under `/data/prices/`, where the app's own fetches stay.
 */
export const loadPageCloses = (coin: CoinId, fetcher: typeof fetch = fetch) =>
  loadReferenceCloses(coin, fetcher, undefined, pageClosesPath);

export { createDateFormatter, createFormatters, createNumberInput } from '../../../lib/format';
export { createAxisDateFormatter } from '../../../lib/format/axis-date';
export { type Locales, localesFor, UI_LANGUAGES, type UiLanguage } from '../../../lib/i18n/locale';
export { chartCredit, closeFor, pageCredit, pricedPurchase } from './closes';
export {
  type ComboboxStep,
  type CreditSentence,
  comboboxKey,
  creditSentence,
  dateBounds,
  firstEnding,
  gapYields,
  matchCoins,
  type NamedCoin,
  type PageCoin,
  pageCoins,
  publishedEnd,
  readCoinNames,
  readCoinOption,
  recordableCoins,
} from './coins';
export { type EntryHint, type EntryRead, readEntry, readUnits } from './entry';
// The file read itself is the lazy chunk `./file`, loaded on "Read a file"; only its caps and a type come here.
export type { LeftOutGroup } from './file';
export { type KeepCountries, KeepCountriesSchema, keepFile } from './keep-file';
export { type KeepState, keepState, readKept, writeKept } from './kept';
export { PAGE_FILE_MAX_BYTES, PAGE_MAX_PURCHASES } from './limits';
export { daysHeld, estimateUnits, type HoldingLine, holdingLine, type LineView, lineView } from './line';
export {
  chartGeometry,
  gap,
  noWorthReason,
  percent,
  putInOn,
  putInSteps,
  tickDecimals,
  worthSeries,
} from './long-view';
export {
  addPurchase,
  type PageCountry,
  type PageRecord,
  PageRecordSchema,
  type Purchase,
  PurchaseSchema,
  RECORD_KEY,
  readRecord,
  removePurchase,
  setUnits,
  writeRecord,
} from './record';
export { decodePageRule, encodePageRule, type HoldingRules } from './rules';
export { type StatusFill, statusFill } from './status';
