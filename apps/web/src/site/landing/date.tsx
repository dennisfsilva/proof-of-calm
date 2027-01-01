import { HOLDING_MIN } from '@proofofcalm/app/features/learn/site/tool';
import { TextField } from '@proofofcalm/ui/components/text-field';
import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import type { SiteData } from '../site-data';
import { Answer } from './answer';
import { LEAST } from './answer-lines';
import { EXAMPLE, ExampleLine } from './example';
import { Part } from './part';
import { RulePart, ruleOn } from './rule';

type DateSectionProps = { language: PageLanguage; data: Pick<SiteData, 'portugal' | 'today'> };

/**
 * One date, how old its purchase is on the day of the build and, once Portugal's rule has its words, the day it turns
 * 365 days old (docs/UX.md §3). The date is the example's until the reader gives another in the field, which waits
 * unseen for its script (islands/landing-date.ts); every word that the script shows is here.
 */
export function DateSection({ language, data: { portugal, today } }: DateSectionProps) {
  const t = siteTranslator('landing', language);
  const profile = portugal[language];
  const rule = ruleOn(profile, today);
  return (
    <Part id="h-date" title={t('date.title')}>
      <div>
        <p className="mt-3 text-pretty px-pad text-[length:1.125rem] leading-[1.42]">
          {t('date.lead')}
          {rule.kind === 'shown' && ` ${t('date.leadRule')}`}
        </p>
        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] px-pad">
          <div
            data-tried=""
            className="peer invisible col-start-1 row-start-1 data-ready:visible noscript:hidden print:hidden"
          >
            <TextField
              id="tried"
              type="date"
              label={t('date.field')}
              min={HOLDING_MIN}
              max={today}
              defaultValue={EXAMPLE}
              autoComplete="off"
            />
          </div>
          <ExampleLine language={language} />
        </div>
      </div>
      <div className="mt-5 min-[56.25rem]:@min-[49rem]/page:col-start-2 min-[56.25rem]:@min-[49rem]/page:row-span-2 min-[56.25rem]:@min-[49rem]/page:row-start-1 min-[56.25rem]:@min-[49rem]/page:mt-0">
        {/* As tall as what has stood in it, and the answer fills it: no part under it moves (islands/room.ts). While a
            sentence stands for a date without an answer (`data-unanswered`), paper keeps the last answer, and its rule. */}
        <div data-room="" className="peer/room not-print:data-unanswered:*:data-bought:hidden flex flex-col">
          <Answer language={language} date={EXAMPLE} today={today} />
          {/* On the screen in place of the answer to a date that has none. */}
          <p
            id="tried-none"
            role="alert"
            className={`${LEAST} grow text-balance bg-age-0/26 px-pad pt-5.5 font-serif font-strong text-[length:min(1.625rem,9vw)] leading-[1.2] tracking-[-0.018em] empty:hidden min-[56.25rem]:@min-[49rem]/page:px-8 print:hidden`}
          />
        </div>
        <RulePart language={language} rule={rule} date={EXAMPLE} today={today} profile={profile} />
        <template data-tried-none="">
          {(['empty', 'ahead', 'before'] as const).map((kind) => (
            <span key={kind} data-none={kind}>
              {t(`date.none.${kind}`)}
            </span>
          ))}
        </template>
      </div>
    </Part>
  );
}
