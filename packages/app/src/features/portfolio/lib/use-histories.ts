import { type CoinId, type CurrencyCode, compareInstants, type Instant, type PriceHistories } from '@proofofcalm/core';
import { startTransition, useEffect, useState } from 'react';
import { useReopens } from '../../../lib/navigation';
import type { ApiFailure } from '../../../lib/ports';
import { useServices } from '../../../lib/services';
import { type Holding, listedForPlan } from '../../../lib/services/catalogue';

// The daily closes the value chart needs (ADR-0036: the device keeps them at most 24 hours): one read per
// coin through the history source, ready only once every coin has its closes, since a value without one
// of the coins would be a partial sum (docs/DOMAIN.md §3.6). The time is the oldest fetch, as the prices
// line's is. An answer that arrives after the coins or the currency changed is dropped. A coin outside the
// catalogue (an imported page file may carry one, docs/DOMAIN.md §3.13) is never asked for: the history route
// serves the catalogue only (ADR-0036), so it has no closes, which the chart says, rather than a failed read.
// After a failure, pressing Portfolio's own tab reads again, as the failure line says (`useReopens`);
// such a press while loading or ready reads nothing. That read loads with `afterFailure` until it settles, so
// what said nothing after the failure can go on saying nothing (january-value); the value chart ignores it.
// The answer renders as a transition, which React splits into slices that yield to the browser, so the
// drawn chart and its table never mount in one long task (docs/ENGINEERING.md §4).

export type HistoriesState =
  | { readonly status: 'loading'; readonly afterFailure?: true }
  | { readonly status: 'ready'; readonly histories: PriceHistories; readonly fetchedAt: Instant }
  | { readonly status: 'failed'; readonly failure: ApiFailure };

const LOADING: HistoriesState = { status: 'loading' };
const RETRYING: HistoriesState = { status: 'loading', afterFailure: true };

/**
 * Whether the history route serves the plan's coin's closes: the coin catalogue is the route's allow-list
 * (ADR-0036), and a plan coin stored with another CoinGecko id than the catalogue's for its ticker is not its coin.
 */
export function servesHistory(plan: Holding, coin: CoinId): boolean {
  return listedForPlan(plan, coin);
}

/** Stays loading for no coins in the catalogue: there is nothing to read. */
export function useHistories(plan: Holding, coins: readonly CoinId[], currency: CurrencyCode): HistoriesState {
  const { history } = useServices();
  // The inputs as one value, so a new array of the same served coins reads nothing again.
  const key = `${currency} ${coins.filter((coin) => servesHistory(plan, coin)).join(' ')}`;
  const [state, setState] = useState<{
    readonly key: string;
    readonly attempt: number;
    readonly value: HistoriesState;
  }>({ key, attempt: 0, value: LOADING });
  // The reads so far for the same inputs: a reopen after a failure starts another, which drops the answers
  // of the one before it.
  const reopens = useReopens();
  const [retry, setRetry] = useState({ reopens, attempt: 0 });
  const { attempt } = retry;
  // The same inputs' failure from an attempt before this one: the read again after it is still loading.
  const waiting = state.key === key && state.value.status === 'failed' ? RETRYING : LOADING;
  const shown = state.key === key && state.attempt === attempt ? state.value : waiting;
  if (retry.reopens !== reopens) {
    setRetry({ reopens, attempt: shown.status === 'failed' ? attempt + 1 : attempt });
  }

  useEffect(() => {
    // No coins leaves a trailing space, which splits into one empty id: drop it.
    const [wanted, ...served] = key.split(' ').filter((part) => part !== '') as [CurrencyCode, ...CoinId[]];
    if (served.length === 0) return;
    let current = true;
    void Promise.all(served.map((coin) => history.closes(coin, wanted))).then((results) => {
      if (!current) return;
      const failed = results.find((result) => !result.ok);
      if (failed !== undefined && !failed.ok) {
        startTransition(() => setState({ key, attempt, value: { status: 'failed', failure: failed.error } }));
        return;
      }
      const loaded = results.flatMap((result) => (result.ok ? [result.value] : []));
      const fetchedAt = loaded
        .map((each) => each.fetchedAt)
        .reduce((oldest, each) => (compareInstants(each, oldest) < 0 ? each : oldest));
      const histories: PriceHistories = {
        currency: wanted,
        coins: Object.fromEntries(loaded.map((each) => [each.coin, each.closes])),
      };
      startTransition(() => setState({ key, attempt, value: { status: 'ready', histories, fetchedAt } }));
    });
    return () => {
      current = false;
    };
  }, [history, key, attempt]);

  return shown;
}
