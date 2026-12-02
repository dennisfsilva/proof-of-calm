// The publish switch: one flag per question the owner's reply put to Kraken (ADR-0036, Reading of
// 2026-11-27, questions 1 to 4). Kraken answered all four yes (ADR-0036, Reading of 2026-11-30); a flag
// turns on only by a pull request that cites that yes once the work behind it is ready, and until then
// nothing writes or shows what it covers (README.md).
export const PUBLISH = Object.freeze({
  /** 1: the reference closes shown to anyone (charts, simulator, holdings' value, history pages). On:
   * ADR-0036, Reading of 2026-11-30, question 1 ("this is permitted"). */
  display: true,
  /** 2: a person's CSV of their own holdings valued at the reference closes on a few dates. On: ADR-0036,
   * Reading of 2026-11-30, question 2 ("Same as above"). */
  csv: true,
  /** 3: the reference closes as a downloadable file in the public repository. On: ADR-0036, Reading of
   * 2026-11-30, question 3 ("Same as above."). */
  repository: true,
  /** 4: days or coins where Kraken's is the only close, so the reference close is Kraken's own. On:
   * ADR-0036, Reading of 2026-11-30, question 4 ("That is fine to include those dates."). */
  krakenOnly: true,
} as const);
