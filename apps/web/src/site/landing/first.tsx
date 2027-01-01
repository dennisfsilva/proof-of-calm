import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { samplePurchases } from '@proofofcalm/app/lib/sample';
import { stripeText } from '@proofofcalm/app/lib/worth';
import type { CalendarDate } from '@proofofcalm/core';
import { actionClasses } from '@proofofcalm/ui/components/action-button';
import { Strip } from '@proofofcalm/ui/components/strip';
import { Children } from 'react';
import { appTranslator } from '../../../lib/app-messages';
import { APP_OPENS } from '../../../lib/site/opening';
import type { PageLanguage } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { Motto } from '../frame';
import { longDate } from '../long-date';
import { unbroken } from '../long-text';
import { together, whole } from '../page';

// The first screen of the landing page (docs/UX.md §3): what it is, one button, and eleven years of a sample's purchases
// to the end of the window, one of them raised and spoken of. Every age is counted to the day of the build.

/** The purchase that stands up, by its day, as drawn. */
const RAISED = '2020-03-13';

/**
 * The headline's size, for its longest line: a part of the window on a phone; beside the second column a part of what
 * is left of the page, which is `100cqi` without both sides, the column, its gap and 10 px of air (35.625rem). Larger
 * text leaves it no smaller than the lead.
 */
const HEADLINE = {
  en: 'text-[length:min(3.125rem,max(11vw,min(1.9rem,12vw)))] leading-[1.04] min-[56.25rem]:@min-[49rem]/page:text-[length:clamp(2.5rem,(100cqi-35.625rem)/11.5,5.25rem)] min-[56.25rem]:@min-[49rem]/page:leading-none',
  'pt-PT':
    'text-[length:min(3.75rem,max(13.2vw,min(1.9rem,12vw)))] leading-none min-[56.25rem]:@min-[49rem]/page:text-[length:clamp(2.75rem,(100cqi-35.625rem)/9,6rem)] min-[56.25rem]:@min-[49rem]/page:leading-[0.98]',
};

const longest = (texts: readonly string[]) => texts.reduce((long, text) => (text.length > long.length ? text : long));

type FirstScreenProps = { language: PageLanguage; today: CalendarDate };

export function FirstScreen({ language, today }: FirstScreenProps) {
  const t = siteTranslator('landing', language);
  const worth = appTranslator('worth', language);
  const locales = localesFor(language, null);
  const format = createFormatters(locales.numbers, locales.ui);
  const day = longDate(language);

  const stripes = samplePurchases('elevenYears', today).strip.stripes.map((stripe) => {
    const { coin, date, paid } = stripe;
    if (coin === null || paid === null)
      throw new Error(`the sample's stripe of ${date} is not one purchase with a cost`);
    const { age, aloud } = stripeText(worth, format, stripe, today);
    // In Portuguese these words leave out that it is a purchase, since the two sentences before them say so. Anywhere else,
    // as in a list, on a shared picture or in a spoken name, they are «compra de {day}».
    const purchase = { coin: worth('coin', { coin, ticker: coin }), day: day(date), paid: format.money(paid, 'EUR') };
    return {
      ...stripe,
      share: Number(stripe.share),
      name: () => aloud,
      age: t('first.age', { age }),
      purchase,
      bought: t.markup('first.bought', { ...purchase, piece: (words) => words }),
    };
  });
  const raised = stripes.find(({ date }) => date === RAISED);
  if (raised === undefined) throw new Error(`the sample has no purchase of ${RAISED}`);

  const longestBought = longest(stripes.map(({ bought }) => bought));
  const room = stripes.find(({ bought }) => bought === longestBought) ?? raised;
  const lines = [
    { ...raised, hidden: false },
    // Out of sight, for its height alone: whichever stripe is spoken of, the strip stays where it is.
    { age: longest(stripes.map(({ age }) => age)), purchase: room.purchase, hidden: true },
  ];
  return (
    <div className="flex min-h-[min(100svh-3.75rem,58rem)] flex-col min-[56.25rem]:min-h-[min(100svh-5.25rem,56.25rem)] print:min-h-0">
      <div className="wrap-break-word px-pad pt-4.5 min-[56.25rem]:@min-[49rem]/page:grid min-[56.25rem]:@min-[49rem]/page:grid-cols-[minmax(0,1fr)_25rem] min-[56.25rem]:@min-[49rem]/page:items-start min-[56.25rem]:@min-[49rem]/page:gap-x-12 min-[56.25rem]:pt-3.5">
        <h1
          className={`${HEADLINE[language]} -ml-[0.03em] font-serif font-strong tracking-[-0.034em] min-[56.25rem]:pb-[0.22em]`}
        >
          {t.rich('first.title', { br: () => <br /> })}
        </h1>
        <div>
          <p className="mt-3.5 text-balance text-[length:min(1.125rem,12vw)] leading-[1.42] min-[56.25rem]:mt-3.25">
            {t('first.lead')}
          </p>
          <p className="mt-4.5">
            <a
              href="#h-hard"
              className={`${actionClasses()} w-full min-[37.5rem]:w-auto min-[37.5rem]:min-w-70 min-[56.25rem]:min-w-57.5`}
            >
              {t('first.sample')}
            </a>
          </p>
          <p className="flex min-h-target flex-wrap content-center gap-x-[0.28em] pt-3.5 pb-4.5 font-medium leading-[1.38] min-[56.25rem]:pt-2 min-[56.25rem]:pb-0.75">
            {t.rich('first.opens', { date: day(APP_OPENS), nw: together })} {together(t('first.joke'))}
          </p>
        </div>
      </div>
      <div className="mt-2 flex grow flex-col">
        <div className="grid grid-cols-[100%] items-end px-pad pb-1.25 min-[56.25rem]:pb-2">
          {lines.map(({ age, purchase, hidden }) => (
            <p
              key={String(hidden)}
              aria-hidden={hidden || undefined}
              className={`${hidden ? 'invisible' : 'not-print:motion-safe:[&>.is-one]:animate-tell'} col-start-1 row-start-1 grid text-[length:1rem] leading-5.5 min-[56.25rem]:flex min-[56.25rem]:flex-wrap min-[56.25rem]:gap-x-2 min-[56.25rem]:text-[1.0625rem] min-[56.25rem]:leading-6.5`}
            >
              <span>{t.rich('first.each', { piece: whole })}</span> <b className="is-one font-strong">{age}</b>{' '}
              <span className="is-one">
                {Children.map(t.rich('first.bought', { ...purchase, piece: whole }), (part) =>
                  typeof part === 'string' ? unbroken(part) : part,
                )}
              </span>
            </p>
          ))}
        </div>
        <Strip
          stripes={stripes}
          raised={raised.id}
          label={t('first.purchases')}
          className="flex grow flex-col [--strip-height:114px] *:data-[slot=strip-picture]:grow not-print:motion-safe:*:data-[slot=strip-picture]:animate-unveil min-[56.25rem]:[--strip-height:190px]"
          line={
            <div className="pb-4.5 min-[56.25rem]:flex min-[56.25rem]:flex-wrap min-[56.25rem]:items-baseline min-[56.25rem]:justify-between min-[56.25rem]:gap-x-5 min-[56.25rem]:pt-0.5 min-[56.25rem]:pb-5.5">
              <Motto className="text-[length:1.1875rem] leading-[1.3] tracking-[-0.012em] min-[56.25rem]:text-[length:1.625rem]" />
              <p className="mt-0.75 text-[length:0.96875rem] text-ink-2 min-[56.25rem]:mt-0 min-[56.25rem]:text-[length:1.03125rem]">
                {t('first.foot')}
              </p>
            </div>
          }
        />
      </div>
    </div>
  );
}
