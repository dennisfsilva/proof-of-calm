import { HoldingRuleOverrideSchema, HoldingRuleSchema } from '@proofofcalm/core';
import * as z from 'zod/mini';

// The holding rule the prerendered markup hands the record page's script, as JSON in an attribute. Learn's
// holding-date tool has its own pair, but a feature meets another only through its index
// (`features-meet-through-index`), and that index carries screens the page must not load.

const HoldingRulesSchema = z.strictObject({ rule: HoldingRuleSchema, overrides: z.array(HoldingRuleOverrideSchema) });
/** A country's holding rule and its enacted overrides, as its profile holds them (docs/JURISDICTIONS.md §2). */
export type HoldingRules = z.infer<typeof HoldingRulesSchema>;

export function encodePageRule(rules: HoldingRules): string {
  return JSON.stringify({ rule: rules.rule, overrides: rules.overrides });
}

/** The attribute read back through the core's schemas; null for anything else. */
export function decodePageRule(text: string): HoldingRules | null {
  try {
    const parsed = HoldingRulesSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
