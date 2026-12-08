// The record page the web host prerenders as static HTML, exported as `@proofofcalm/app/features/record/site`; its
// script takes the pure half from `./island` instead, so the island's bundle carries no React.
export type { PageCoin } from './coins';
export { type RecordLinks, SiteRecordPage, type SiteRecordPageProps } from './page';
export type { HoldingRules } from './rules';
