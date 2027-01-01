import {
  type CalendarDate,
  HoldingRuleOverrideSchema,
  HoldingRuleSchema,
  holdingStatus,
  leapYearBefore,
  ruleFor,
} from '@proofofcalm/core';
import * as z from 'zod/mini';

// What changes with the date in Portugal's rule (rule.tsx), for the server that renders it and the page's script
// (islands/landing-rule.ts). No React and no words.

/** What `data-rule` holds of a country's profile. */
export const RulesSchema = z.strictObject({
  holdingRule: HoldingRuleSchema,
  holdingRuleOverrides: z.array(HoldingRuleOverrideSchema),
});
export type Rules = z.infer<typeof RulesSchema>;

/** The day the rule counts to, whether it has come, and the leap year that made it come a day early. */
export function ruleLines(date: CalendarDate, today: CalendarDate, rules: Rules) {
  const applied = ruleFor(date, rules.holdingRule, rules.holdingRuleOverrides);
  const held = holdingStatus(date, applied);
  const from = held.kind === 'dated' ? held.from : null;
  return {
    from,
    past: from !== null && from <= today,
    ahead: from !== null && from > today,
    leap: applied.kind === 'days' ? leapYearBefore(date, applied.days) : null,
  };
}
