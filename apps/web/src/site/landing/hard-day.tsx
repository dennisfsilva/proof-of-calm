import { HARD_DAY, HARD_DAYS, SAMPLE_DAY, type SampleName } from '@proofofcalm/app/lib/sample';
import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { longDate } from '../long-date';
import { unbroken } from '../long-text';
import type { SiteData } from '../site-data';
import { Part } from './part';
import { Sample } from './sample';
import { SampleChoice } from './sample-choice';

export type PartProps = { language: PageLanguage; data: SiteData };

const SAMPLES = ['weeks', 'threeYears', 'elevenYears'] as const satisfies readonly SampleName[];

/** What a sample says of its day. The two long ones share the hard day, and each of its two days has its own words. */
function sayOf(name: SampleName, language: PageLanguage): string {
  const t = siteTranslator('landing', language);
  const date = longDate(language)(SAMPLE_DAY[name]);
  if (name === 'weeks' || HARD_DAY !== HARD_DAYS.approved) return t(`hard.say.${name}`, { date });
  return t(`hard.sayApproved.${name}`, { date });
}

/**
 * The three samples, each on the day it is told of (docs/UX.md §3). What belongs to one of them carries `data-sample`, and
 * a rule in src/next.css shows the chosen one's.
 */
export function HardDay({ language, data: { closes } }: PartProps) {
  if (closes === undefined) throw new Error('the samples of the landing page need the closes of both coins');
  const t = siteTranslator('landing', language);
  return (
    <Part id="h-hard" title={t('hard.title')}>
      <div className="wrap-break-word text-pretty px-pad text-[length:1.125rem] leading-[1.42] min-[56.25rem]:@min-[49rem]/page:row-start-2">
        <p className="mt-3">
          {SAMPLES.map((name) => [
            <span key={name} data-sample={name}>
              {unbroken(sayOf(name, language))}
            </span>,
            ' ',
          ])}
          {t('hard.purpose')}
        </p>
        <p className="mt-3">{t('hard.stripes')}</p>
        <SampleChoice
          label={t('hard.label')}
          options={SAMPLES.map((value) => ({ value, label: t(`hard.names.${value}`) }))}
        />
      </div>
      {/* Over as many rows as leave the heading's its own height: a grid shares out evenly what is taller than they are. */}
      <div className="mt-1 min-[56.25rem]:@min-[49rem]/page:col-start-2 min-[56.25rem]:@min-[49rem]/page:row-[1/span_200] min-[56.25rem]:@min-[49rem]/page:mt-0 min-[56.25rem]:@min-[49rem]/page:mr-pad">
        {SAMPLES.map((name) => (
          <div key={name} data-sample={name} className="min-[56.25rem]:@min-[49rem]/page:[--pad:0px]">
            <Sample name={name} language={language} closes={closes} />
          </div>
        ))}
      </div>
    </Part>
  );
}
