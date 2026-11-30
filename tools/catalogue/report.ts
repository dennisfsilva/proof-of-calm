// The review's lines for the operator (review.ts): each change with its position, never a price,
// market value or volume.
import type { Proposal } from './propose.ts';

const decimals = (count: number) => (count === 1 ? '1 decimal' : `${count} decimals`);

export function report(proposal: Proposal): string[] {
  return [
    ...proposal.enter.map(({ position, coin, bitstamp }) => {
      const beside = bitstamp === undefined ? '' : `, Bitstamp "${bitstamp}"`;
      return `enter ${position} ${coin.id} "${coin.name}" ${coin.geckoId}, ${decimals(coin.decimals)}${beside}`;
    }),
    ...proposal.restore.map(({ id, position }) => `restore ${position} ${id}`),
    ...proposal.retire.map(({ id, date, why }) => `retire ${id} ${date}: ${why}`),
    ...proposal.drift.map((line) => `drift ${line}`),
    ...proposal.needsHuman.map((line) => `needs a human: ${line}`),
  ];
}
