// The record page's pure half, exported as `@proofofcalm/app/features/record/site/island` for the page's script
// (.claude/rules/record-page.md): no React and no other feature, so the island's bundle carries none. The closes are
// read from the host's own origin (`lib/closes`), and dates are written through the one formatting layer (ADR-0023).
export { deviceTimeZone, todayIn } from '../../../lib/adapters/clock';
export { loadReferenceCloses, toPriceHistory } from '../../../lib/closes/reference-closes';
export { createDateFormatter, createFormatters, createNumberInput } from '../../../lib/format';
export { chartCredit, closeFor, pageCredit, pricedPurchase } from './closes';
export {
  type ComboboxStep,
  comboboxKey,
  dateBounds,
  matchCoins,
  type PageCoin,
  pageCoins,
  readCoinOption,
} from './coins';
export { type EntryHint, type EntryRead, readEntry, readUnits } from './entry';
export { daysHeld, estimateUnits, type HoldingLine, holdingLine, type LineView, lineView } from './line';
export {
  chartGeometry,
  closesEnd,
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
