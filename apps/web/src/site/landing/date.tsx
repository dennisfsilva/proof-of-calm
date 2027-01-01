import { siteTranslator } from '../../../lib/site-messages';
import { Answer } from './answer';
import { EXAMPLE, ExampleLine } from './example';
import type { PartProps } from './hard-day';
import { Part } from './part';
import { RulePart, ruleOn } from './rule';

/**
 * One date, how old its purchase is on the day of the build and, once Portugal's rule has its words, the day it turns
 * 365 days old (docs/UX.md §3). The date is the example's: the field for the reader's own one belongs to a script.
 */
export function DateSection({ language, data: { portugal, today } }: PartProps) {
  const t = siteTranslator('landing', language);
  const profile = portugal[language];
  const rule = ruleOn(profile, today);
  return (
    <Part id="h-date" title={t('date.title')}>
      <div>
        <p className="mt-3 text-pretty px-pad text-[length:1.125rem] leading-[1.42] min-[56.25rem]:@min-[49rem]/page:pr-0">
          {t('date.lead')}
          {rule.kind === 'shown' && ` ${t('date.leadRule')}`}
        </p>
        <ExampleLine language={language} />
      </div>
      {/* Beside the heading and the text. `Part` names no rows, and a tall part over two of them would push the text away
          from its heading by half of what is left; over a hundred the heading's row takes a hundredth. */}
      <div className="mt-5 min-[56.25rem]:@min-[49rem]/page:col-start-2 min-[56.25rem]:@min-[49rem]/page:row-[1/span_100] min-[56.25rem]:@min-[49rem]/page:mt-0 min-[56.25rem]:@min-[49rem]/page:pr-pad">
        <Answer language={language} date={EXAMPLE} today={today} />
        <RulePart language={language} rule={rule} date={EXAMPLE} today={today} profile={profile} />
      </div>
    </Part>
  );
}
