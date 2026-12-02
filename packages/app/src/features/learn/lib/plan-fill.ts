import { isPositive, MINOR_UNITS, type Plan } from '@proofofcalm/core';
import type { NumberInput } from '../../../lib/format';
import { type CoinSplitValue, splitValueOf } from './split';

// `Fill in from your plan` (docs/EDUCATION.md §7, the verdict V1 of #14): what the simulator's form takes from the
// person's own plan. The core simulates no starting amount, pauses or skips, and the closes begin later than most
// plans, so the fill takes the split, the buy day and the amount, which the simulator runs in the plan's currency, and
// no date: the type holds none, so a fill cannot set one. It reads the plan and writes nothing.

/** The fill's line: the plan has no monthly amount. */
type PlanFillLine = 'no-monthly';

export type PlanFill = {
  /** The plan's coins in its order, each share written in the formatting locale. */
  readonly split: CoinSplitValue;
  readonly buyDay: number;
  /** The monthly amount written in the formatting locale, or null when the fill leaves the amount as it is. */
  readonly amount: string | null;
  readonly line: PlanFillLine | null;
};

export function fillFromPlan(plan: Plan, numberInput: NumberInput): PlanFill {
  const filled = { split: splitValueOf(plan, numberInput), buyDay: plan.buyDay };
  if (!isPositive(plan.monthlyAmount)) return { ...filled, amount: null, line: 'no-monthly' };
  return { ...filled, amount: numberInput.format(plan.monthlyAmount, MINOR_UNITS[plan.payCurrency]), line: null };
}
