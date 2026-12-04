import type { CoinId, CurrencyCode } from '@proofofcalm/core';
import { useEffect, useRef, useState } from 'react';
import type { DayCloses } from '../../../lib/closes/file-closes';
import { loadNamespace } from '../../../lib/i18n';
import type { Holding } from '../../../lib/services/catalogue';
import { type CloseOn, follows } from '../lib/dated';
import type { FormState } from '../lib/form';

export type LoadDayCloses = (
  plan: Holding,
  coins: readonly CoinId[],
  currency: CurrencyCode,
) => Promise<DayCloses | 'failed' | 'off'>;
type DateClosesStatus = 'idle' | 'loading' | 'ready' | 'failed' | 'off';
export type DateCloses = { readonly closes: DayCloses | null; readonly status: DateClosesStatus };

// Loaded on demand, as the tax-year file loads them: a static import would put the closes reader, which the simulator
// shares, in a chunk of its own whose name Today's entry then lists (docs/ENGINEERING.md §4). The catalogue's filter
// runs there too: imported here, the catalogue would leave its chunk for one more name in that list. The closes'
// namespace, with the line on a close converted from US dollars, loads with it, so the line is there with the fill.
const loadFromSite: LoadDayCloses = async (plan, coins, currency) => {
  const [closes] = await Promise.all([import('../../../lib/closes/file-closes'), loadNamespace('closes')]);
  return closes.loadDayCloses(plan, coins, currency);
};

/** The closes as the price fill reads them (`withDate`): the close alone, without its source. */
export const pricesOf = (closes: DayCloses | null): CloseOn | undefined =>
  closes === null ? undefined : (coin, date) => closes(coin, date)?.close ?? null;

type Answer = { readonly status: 'ready' | 'failed' | 'off'; readonly closes: DayCloses | null; readonly at: string };

export type DateClosesInput = {
  readonly date: string;
  readonly initial: FormState;
  /** The plan, whose coins the catalogue must list (`listedForPlan`) for their closes to be read. */
  readonly plan: Holding;
  /** The form's coins; the closes are read for those the catalogue lists for the plan. */
  readonly coins: readonly CoinId[];
  readonly currency: CurrencyCode;
  readonly load?: LoadDayCloses | undefined;
};

/**
 * The reference closes a new purchase's earlier date fills from (docs/DOMAIN.md §6, Fill a form row): read once per
 * open form, at its first full date before the opening day, and kept for the form's life whichever render asked; a
 * failure is not kept, so the next full date change asks again.
 */
export function useDateCloses({
  date,
  initial,
  plan,
  coins,
  currency,
  load = loadFromSite,
}: DateClosesInput): DateCloses {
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
    load(plan, coins, currency).then(settle, () => settle('failed'));
  }, [ask, plan, coins, currency, date, load]);
  if (ask) return { closes: null, status: 'loading' };
  return answer === null ? { closes: null, status: 'idle' } : { closes: answer.closes, status: answer.status };
}
