import { type CountryProfile, countryRules } from '@proofofcalm/content';
import { type CalendarDate, holdingStatus, leapYearBefore, ruleFor } from '@proofofcalm/core';
import { Fold } from '@proofofcalm/ui/components/fold';
import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { longDate } from '../long-date';
import { unbroken } from '../long-text';

// What Portugal's rule says of a purchase's date (docs/LEGAL.md §4): the day it turns 365 days old, the rule and its
// conditions. The law's words are the country profile's, in the page's language, and stand in no message.

export type Rule =
  /** The profile has no words for its rule: the page shows the age alone. */
  | { readonly kind: 'absent' }
  /** Nobody has checked the words since their review was due: the day stays, as the calendar's. */
  | { readonly kind: 'overdue'; readonly checked: CalendarDate }
  | {
      readonly kind: 'shown';
      readonly sentence: string;
      readonly conditions: readonly string[];
      readonly checked: CalendarDate;
    };

export function ruleOn({ holdingRuleWords: words, status }: CountryProfile, today: CalendarDate): Rule {
  if (words === undefined) return { kind: 'absent' };
  const checked = words.checked as CalendarDate;
  if (today > status.nextReviewDue) return { kind: 'overdue', checked };
  return { kind: 'shown', sentence: words.sentence, conditions: words.conditions, checked };
}

type RulePartProps = {
  language: PageLanguage;
  rule: Rule;
  /** The day of the purchase. */
  date: CalendarDate;
  today: CalendarDate;
  profile: CountryProfile;
};

export function RulePart({ language, rule, date, today, profile }: RulePartProps) {
  if (rule.kind === 'absent') return null;
  const t = siteTranslator('landing', language);
  const day = longDate(language);
  const rules = countryRules(profile);
  const applied = ruleFor(date, rules.holdingRule, rules.holdingRuleOverrides);
  const held = holdingStatus(date, applied);
  const leap = applied.kind === 'days' ? leapYearBefore(date, applied.days) : null;
  return (
    <div className="mx-pad border-line border-t pt-3 text-[length:0.96875rem] leading-[1.45] min-[56.25rem]:@min-[49rem]/page:mx-0">
      {held.kind === 'dated' && (
        <p className="text-pretty pb-1.5 font-semibold">
          {unbroken(t(held.from <= today ? 'date.past' : 'date.ahead', { day: day(held.from) }))}
        </p>
      )}
      {rule.kind === 'overdue' ? (
        <p className="text-pretty">{unbroken(t('date.overdue', { day: day(rule.checked) }))}</p>
      ) : (
        <>
          <p className="text-pretty pb-1">{rule.sentence}</p>
          <Fold shape="small" title={t('date.conditions')}>
            {leap !== null && <p>{t('date.leap', { year: String(leap) })}</p>}
            {rule.conditions.map((condition) => (
              <p key={condition}>{condition}</p>
            ))}
            <p>{unbroken(t('date.checked', { day: day(rule.checked) }))}</p>
          </Fold>
        </>
      )}
    </div>
  );
}
