// The files a review writes (review.ts): with `--write`, coins.json and pairs.json from the proposal, and
// coins-review.json set to the review's date, which dates the picker's rule (docs/CONTENT-STYLE.md, "Coins &
// split"); a dry run writes none of them.
import type { ContentCoin } from '@proofofcalm/content';
import { apply, type Proposal } from './propose.ts';

export const COINS = new URL('../../packages/content/coins.json', import.meta.url);
export const PAIRS = new URL('../data/pairs.json', import.meta.url);
export const REVIEWED = new URL('../../packages/content/coins-review.json', import.meta.url);

// One line per coin, as the files hold them; Biome wraps a line past 120 characters (`pnpm lint:fix`).
const inline = (value: unknown): string =>
  typeof value === 'object' && value !== null
    ? `{ ${Object.entries(value)
        .map(([key, child]) => `${JSON.stringify(key)}: ${inline(child)}`)
        .join(', ')} }`
    : JSON.stringify(value);

/** Each file `--write` sets, with its text; none on a dry run. */
export function reviewFiles(
  write: boolean,
  current: readonly ContentCoin[],
  proposal: Proposal,
  today: string,
): [URL, string][] {
  if (!write) return [];
  const ids = Object.keys(proposal.pairs).sort();
  return [
    [COINS, `[\n  ${apply(current, proposal).map(inline).join(',\n  ')}\n]\n`],
    [PAIRS, `{\n  ${ids.map((id) => `"${id}": ${inline(proposal.pairs[id])}`).join(',\n  ')}\n}\n`],
    [REVIEWED, `${inline({ reviewed: today })}\n`],
  ];
}
