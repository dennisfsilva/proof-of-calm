import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import {
  SAMPLE_DAY,
  type SampleCloses,
  type SampleFigures,
  type SampleName,
  sampleFigures,
} from '@proofofcalm/app/lib/sample';
import {
  ageLineText,
  calendarWords,
  chartWords,
  creditText,
  keyText,
  standingText,
  stripeText,
  stripeWords,
  weeksText,
} from '@proofofcalm/app/lib/worth';
import { Choice } from '@proofofcalm/ui/components/choice';
import { FirstWeeks } from '@proofofcalm/ui/components/first-weeks';
import { Strip } from '@proofofcalm/ui/components/strip';
import { WorthChart } from '@proofofcalm/ui/components/worth-chart';
import { Fragment } from 'react';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { whole } from '../page';
import { ChartData, chartDays, samplePurchasesOf, widestDays } from './chart-data';
import { Readout, SaidLines, StripData, stripeFills, widestStripes } from './strip-data';

// One sample on its day, as the app shows a record: what it is worth, its stripes and their ages, and what it has been
// worth over time, or the calendar of a record in its first month. The strip and the chart answer a finger
// (islands/landing-strips.ts and landing-charts.ts), and the chart goes as far back as somebody presses.

type SampleProps = { name: SampleName; language: PageLanguage; closes: SampleCloses };

/** The figure at its size, or smaller where nine characters, or the twelve of the longest, would not fit beside it. */
const figureSize = (figure: string) =>
  figure.length > 9 ? 'text-[length:min(var(--type-figure),15.3cqi)]' : 'text-[length:min(var(--type-figure),19.6cqi)]';

/** A text whose month and year, and a number and the word it counts, stay on one line wherever a line holds the two. */
const joined = (text: string) =>
  text
    .split(/(\p{L}+\s(?:de\s)?\d{4}(?![\d,])\.?|\d+\u00a0\p{L}{2,}\.?)/u)
    .map((words, index) =>
      index % 2 === 0 ? words : <Fragment key={words}>{whole(words.split(/\s/).join(' '))}</Fragment>,
    );

export function Sample({ name, language, closes }: SampleProps) {
  const t = siteTranslator('landing', language);
  const worth = appTranslator('worth', language);
  const locales = localesFor(language, null);
  const format = createFormatters(locales.numbers, locales.ui);

  const figures = sampleFigures(name, SAMPLE_DAY[name], closes);
  const { day, strip, line, weeks, bought, invested, ranges } = figures;
  const days = chartDays(ranges, samplePurchasesOf(name));
  const { stripes } = strip;
  const first = stripes[0]?.date;
  const { value, difference, percent } = figures.worth;
  const standing =
    first !== undefined && line.kind === 'aged' && value !== null && difference !== null
      ? standingText(worth, format, {
          ...{ value, difference, percent, invested, bought },
          held: line.count,
          since: weeks === null ? first : null,
        })
      : null;
  if (first === undefined || standing === null) throw new Error(`nothing to say of the sample ${name} on ${day}`);
  const faces = weeks === null ? [] : stripeWords(worth, format, stripes, day);
  const fillOf = stripeFills(language);
  return (
    <>
      <h3 className="mt-8 px-pad font-strong supports-[selector(:has(*))]:hidden">{t(`hard.names.${name}`)}</h3>
      <div className="@container break-inside-avoid px-pad print:[container-type:normal]">
        <p className="wrap-break-word pb-2 text-ink-2 text-small">
          {siteTranslator('pricing', language)('sheet.sample')}
        </p>
        <Readout
          rest={
            <>
              <p className="text-lead leading-6.5">{standing.above}</p>
              <p
                className={`${figureSize(standing.worth)} -ml-[0.03em] whitespace-nowrap font-serif font-strong lining-nums leading-(--type-figure-leading) tracking-(--type-figure-tracking)`}
              >
                {standing.worth}
              </p>
              <p className="wrap-break-word text-pretty font-serif text-[length:1.125rem] lining-nums leading-7 tracking-[-0.012em] min-[56.25rem]:text-balance">
                {standing.below.before}
                <b className="font-strong">{standing.below.bold}</b>
                {joined(standing.below.after)}
              </p>
            </>
          }
          said={{
            stripe: widestStripes(stripes.map((stripe) => fillOf(stripe, day))).map((fill) => (
              <SaidLines key={Object.values(fill).join()} language={language} fill={fill} />
            )),
            ...(weeks === null && { day: widestDays(days, language) }),
          }}
        />
      </div>
      <Strip
        plain
        bare={weeks !== null}
        stripes={stripes.map((stripe, index) => ({
          ...stripe,
          share: Number(stripe.share),
          name: () => stripeText(worth, format, stripe, day).aloud,
          ...(faces[index] && { words: faces[index] }),
        }))}
        label={t('hard.strip', { sample: t(`hard.names.${name}`) })}
        className="[--strip-height:6rem] min-[56.25rem]:[--strip-height:6.5rem] print:break-inside-avoid"
        line={
          <div className="wrap-break-word leading-5.5">
            <p className="pb-0.75 font-semibold text-[length:1rem]">
              {ageLineText(worth, format, line).map((sentence) => (
                <Fragment key={sentence}>{whole(sentence)} </Fragment>
              ))}
            </p>
            <p className="text-pretty text-[length:0.9375rem] text-ink-2 leading-5.25">
              {keyText(worth, strip.monthly)}
            </p>
          </div>
        }
      />
      <StripData stripes={stripes} today={day} language={language} {...(weeks && { words: faces })} />
      <OverTime name={name} figures={figures} first={first} language={language} />
      {weeks === null && (
        <>
          <ChartData days={days} ranges={ranges} today={day} language={language} />
          <HowFarBack ranges={ranges} language={language} />
        </>
      )}
      <p className="wrap-break-word mt-3.5 text-balance px-pad text-[length:0.875rem] text-ink-2 leading-[1.4]">
        {creditText(worth, figures.credit)}
      </p>
    </>
  );
}

/**
 * The ranges of a sample's chart, in the order of the chart's data. Only a script changes a picture, so the row keeps
 * its room unseen until one drives it (islands/landing-ranges.ts), and has none where no script runs, nor on paper.
 */
function HowFarBack({ ranges, language }: Pick<SampleFigures, 'ranges'> & { language: PageLanguage }) {
  const t = appTranslator('worth', language);
  return (
    <div data-ranged="" className="invisible mt-2 px-pad data-ready:visible noscript:hidden print:hidden">
      <Choice
        even
        aria-label={t('ranges.name')}
        options={ranges.map(({ range }) => ({
          value: range,
          label: (
            <>
              {t(`ranges.short.${range}`)}
              {/* Begins with what is seen, so that it also answers to who says that aloud. No comma parts the two: a
                  browser puts a space before words that are hidden this way, and so before the comma. */}
              {range !== 'all' && <span className="sr-only"> {t(`ranges.long.${range}`)}</span>}
            </>
          ),
        }))}
      />
    </div>
  );
}

type OverTimeProps = {
  name: SampleName;
  figures: SampleFigures;
  first: SampleFigures['day'];
  language: PageLanguage;
};

function OverTime({ name, figures: { day, strip, weeks, ranges }, first, language }: OverTimeProps) {
  const t = siteTranslator('landing', language);
  const worth = appTranslator('worth', language);
  const locales = localesFor(language, null);
  const format = createFormatters(locales.numbers, locales.ui);
  if (weeks !== null) {
    const title = weeksText(worth, format, first, day);
    const purchases = strip.stripes.flatMap(({ date, coin, paid }) =>
      coin === null || paid === null ? [] : [{ date, coin, paid }],
    );
    return (
      <div className="px-pad pt-4 print:break-inside-avoid">
        <h3 className="wrap-break-word font-serif font-strong text-[length:min(1.25rem,9vw)] leading-tight tracking-[-0.01em]">
          {joined(title)}
        </h3>
        <FirstWeeks label={title} {...calendarWords(worth, format, weeks, purchases)} className="mt-2" />
      </div>
    );
  }
  const all = ranges.find(({ range }) => range === 'all');
  if (all === undefined) throw new Error(`no chart of the whole record on ${day}`);
  const label = t('hard.chart', { sample: t(`hard.names.${name}`) });
  // A picture with a name until the script makes it a slider with the same one, and takes the name off this box.
  return (
    <div role="img" aria-label={label} className="print:break-inside-avoid">
      <WorthChart
        shape={all.drawing.shape}
        words={chartWords(worth, format, all.drawing, all.view.from)}
        className="h-[12.875rem] min-[56.25rem]:h-[15.75rem]"
        // The script reads it by its own functions, and nothing calls these in a page that is only written down.
        reading={{ label, day: String, say: String, onShow() {} }}
      />
    </div>
  );
}
