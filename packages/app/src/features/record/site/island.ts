// The record page's pure half, exported as `@proofofcalm/app/features/record/site/island` for the page's script
// (.claude/rules/record-page.md): no React and no other feature, so the island's bundle carries none. The closes are
// read from the host's own origin (`lib/closes`), and dates are written through the one formatting layer (ADR-0023).
export { loadReferenceCloses, toPriceHistory } from '../../../lib/closes/reference-closes';
export { createDateFormatter } from '../../../lib/format';
export { closeFor, pageCredit } from './closes';
export { dateBounds, matchCoins, type PageCoin } from './coins';
export { daysHeld, estimateUnits, type HoldingLine, holdingLine } from './line';
export { chartGeometry, gap, putInSteps, worthSeries } from './long-view';
export {
  addPurchase,
  type PageCountry,
  type PageRecord,
  PageRecordSchema,
  type Purchase,
  PurchaseSchema,
  RECORD_KEY,
  readRecord,
  writeRecord,
} from './record';
export { decodePageRule, encodePageRule, type HoldingRules } from './rules';
