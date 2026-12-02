import type { CoinId, CurrencyCode } from '@proofofcalm/core';
import { useEffect, useRef, useState } from 'react';
import type { DayCloses } from '../../../lib/closes/file-closes';
import { type CloseOn, follows } from '../lib/dated';
import type { FormState } from '../lib/form';

export type LoadDayCloses = (coins: readonly CoinId[], currency: CurrencyCode) => Promise<DayCloses | 'failed' | 'off'>;
export type DateClosesStatus = 'idle' | 'loading' | 'ready' | 'failed' | 'off';
export type DateCloses = { readonly closes: DayCloses | null; readonly status: DateClosesStatus };

// Loaded on demand, as the tax-year file loads them: a static import would put the closes reader, which the simulator
// shares, in a chunk of its own whose name Today's entry then lists (docs/ENGINEERING.md §4).
const loadFromSite: LoadDayCloses = async (coins, currency) =>
  (await import('../../../lib/closes/file-closes')).loadDayCloses(coins, currency);

/** The closes as the price fill reads them (`withDate`): the close alone, without its source. */
export const pricesOf = (closes: DayCloses | null): CloseOn | undefined =>
  closes === null ? undefined : (coin, date) => closes(coin, date)?.close ?? null;

type Answer = { readonly status: 'ready' | 'failed' | 'off'; readonly closes: DayCloses | null; readonly at: string };

export type DateClosesInput = {
  readonly date: string;
  readonly initial: FormState;
  /** The coins whose closes to read: the form's coins the catalogue lists for the plan (`listedForPlan`). */
  readonly coins: readonly CoinId[];
  readonly currency: CurrencyCode;
  readonly load?: LoadDayCloses | undefined;
};

/**
 * The reference closes a new purchase's earlier date fills from (docs/DOMAIN.md §6, Fill a form row): read once per
 * open form, at its first full date before the opening day, and kept for the form's life whichever render asked; a
 * failure is not kept, so the next full date change asks again.
 */
export function useDateCloses({ date, initial, coins, currency, load = loadFromSite }: DateClosesInput): DateCloses {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const asking = useRef(false);
  const earlier = coins.length > 0 && follows(initial, date) && date < initial.date;
  const kept = answer !== null && answer.status !== 'failed';
  const ask = earlier && !kept && answer?.at !== date;
  useEffect(() => {
    if (!ask || asking.current) return;
    asking.current = true;
    const settle = (result: DayCloses | 'failed' | 'off') => {
      asking.current = false;
      setAnswer(
        typeof result === 'function'
          ? { status: 'ready', closes: result, at: date }
          : { status: result, closes: null, at: date },
      );
    };
    load(coins, currency).then(settle, () => settle('failed'));
  }, [ask, coins, currency, date, load]);
  if (ask) return { closes: null, status: 'loading' };
  return answer === null ? { closes: null, status: 'idle' } : { closes: answer.closes, status: answer.status };
}
