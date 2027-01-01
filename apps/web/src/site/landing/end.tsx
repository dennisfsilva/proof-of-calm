import { TextLink } from '@proofofcalm/ui/components/text-link';
import { Children, type ReactNode } from 'react';
import { APP_OPENS } from '../../../lib/site/opening';
import { type PageLanguage, pageLink } from '../../../lib/site/pages';
import { siteTranslator } from '../../../lib/site-messages';
import { WhatLeaves } from '../leaves';
import { longDate } from '../long-date';
import { OpeningDay } from '../opening-day';
import type { PartProps } from './hard-day';
import { Part } from './part';

// How the landing page ends (docs/UX.md §3): what stays on the device and what leaves it, who makes the app, and, over
// the whole width, the day it opens and what works before that day.

/** What a part holds beside its heading. */
const BESIDE =
  'wrap-break-word px-pad pt-3.5 min-[56.25rem]:@min-[49rem]/page:px-0 min-[56.25rem]:@min-[49rem]/page:pt-1.5';
/**
 * The first sentence of a part: what somebody takes from it who reads no further. Beside its heading it follows the
 * heading's column, the same `100cqi/2.4-4.96rem` as in `HEADING` of `part.tsx`, divided by 11 where the heading has
 * 9.6, so that it is always the smaller of the two.
 */
const LARGE =
  'text-pretty font-serif text-[length:min(1.3125rem,10vw)] leading-[1.38] tracking-[-0.014em] min-[56.25rem]:text-[length:min(1.6875rem,10vw)] min-[56.25rem]:@min-[49rem]/page:text-[length:min(1.6875rem,(100cqi/2.4-4.96rem)/11)] min-[56.25rem]:leading-[1.32]';
/** The sentence straight under it, in the size of running text. */
const UNDER = 'mt-3.5 max-w-[36em] text-pretty min-[56.25rem]:text-lead';

/** The two sentences a part opens with, on one sheet of paper: the second says what the first leaves out. */
function Opening({ first, second }: { first: ReactNode; second: string }) {
  return (
    <div className="print:break-inside-avoid">
      <p className={LARGE}>{first}</p>
      <p className={UNDER}>{second}</p>
    </div>
  );
}

function Topic({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div>
      <h3 className="font-sans font-strong text-body tracking-normal print:break-inside-avoid print:break-after-avoid">
        {title}
      </h3>
      <div className="mt-1 [&>p+p]:mt-2.5 [&>p]:text-pretty">{children}</div>
    </div>
  );
}

function Private({ language }: { language: PageLanguage }) {
  const t = siteTranslator('landing', language);
  return (
    <Part id="h-private" title={t('private.title')}>
      <div className={BESIDE}>
        <Opening
          first={<span className="block text-balance">{t.rich('private.p1', { br: () => <br /> })}</span>}
          second={t('private.p2')}
        />
        <div className="mt-6 grid gap-4.5 min-[56.25rem]:@min-[49rem]/page:grid-cols-2 min-[56.25rem]:@min-[49rem]/page:gap-12">
          <Topic title={t('private.leaves')}>
            <WhatLeaves page="landing" language={language} />
          </Topic>
          <Topic title={t('private.asks.title')}>
            <p>{t('private.asks.text')}</p>
          </Topic>
        </div>
      </div>
    </Part>
  );
}

function Maker({ language }: { language: PageLanguage }) {
  const t = siteTranslator('landing', language);
  const about = pageLink('about', language);
  return (
    <Part id="h-maker" title={t('maker.title')}>
      <div className={BESIDE}>
        <Opening first={t('maker.p1')} second={t('maker.p2')} />
        {about && (
          <p className="mt-3.5">
            <TextLink href={about}>{t('maker.who')}</TextLink>
          </p>
        )}
      </div>
    </Part>
  );
}

/**
 * The size of the page's last line, which breaks between its two halves and nowhere else. The longer half takes 9.53 times
 * its size in English and 10.5 in Portuguese, so the size is at most the line divided by a little more than that. Where
 * that is less than running text, on a phone with letters twice as large, it is as large as the text and takes more lines.
 */
const SAY = {
  en: 'text-[length:max(var(--type-body),min(2.125rem,(100cqi-2.5rem)/10.1))] min-[56.25rem]:@min-[49rem]/page:text-[length:min(4rem,(58cqi-7rem)/10.1)] min-[56.25rem]:text-[length:min(2.875rem,(100cqi-7rem)/10.1)]',
  'pt-PT':
    'text-[length:max(var(--type-body),min(2.125rem,(100cqi-2.5rem)/11.1))] min-[56.25rem]:@min-[49rem]/page:text-[length:min(4rem,(58cqi-7rem)/11.1)] min-[56.25rem]:text-[length:min(2.875rem,(100cqi-7rem)/11.1)]',
} as const satisfies Record<PageLanguage, string>;

/** What already works: each page that is built, with what it is for. */
function Works({ language }: { language: PageLanguage }) {
  const t = siteTranslator('landing', language);
  const site = siteTranslator('site', language);
  return (
    <>
      <h2 className="mt-6 font-sans font-semibold text-[length:1rem] text-ink-2 leading-[1.4] tracking-normal print:break-after-avoid">
        {t('end.works')}
      </h2>
      <ul className="mt-0.5 grid gap-2.5">
        {(['keep', 'guide'] as const).map((name) => {
          const href = pageLink(name, language);
          return (
            href && (
              <li key={name} className="print:break-inside-avoid">
                <TextLink href={href} className="text-[length:1.125rem]">
                  {site(`frame.${name}`)}
                </TextLink>
                <p className="max-w-[32em] text-pretty">{t(`end.${name}`)}</p>
              </li>
            )
          );
        })}
      </ul>
    </>
  );
}

/**
 * The sentence with the day. Its date stays on one line, but for a page under 13.5em wide: there the sentence is as large as
 * the text, no line holds the whole date, and the year goes to the next one. A word of one letter, as «a», stays with the
 * date at any width, so that it never has a line of its own: together they take 10.1 times the size of the sentence, which
 * is at most its column divided by 10.6.
 */
function Opens({ language }: { language: PageLanguage }) {
  const date = longDate(language)(APP_OPENS).replace(/\u00a0(?=(?:de\u00a0)?\d{4}$)/, ' ');
  const words = siteTranslator('landing', language).rich('first.opens', {
    date,
    nw: (day) => <span className="@max-[13.5em]/page:whitespace-normal whitespace-nowrap">{day}</span>,
  });
  return Children.map(words, (part) => (typeof part === 'string' ? part.replace(/ (\p{L}) $/u, ' $1\u00a0') : part));
}

export function Ending({ language }: PartProps) {
  const t = siteTranslator('landing', language);
  return (
    <>
      <Private language={language} />
      <Maker language={language} />
      <div className="wrap-break-word mt-18 min-[56.25rem]:mt-28 min-[56.25rem]:@min-[49rem]/page:grid min-[56.25rem]:@min-[49rem]/page:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] print:mt-10 print:break-inside-avoid">
        {/* As a strip with no purchase in it: the first shade, pale by day, and by night the shade itself with its ink. */}
        <div className="flex min-h-44 items-end bg-field px-pad py-4.5 min-[56.25rem]:@min-[49rem]/page:min-h-70 min-[56.25rem]:@min-[49rem]/page:pb-6.5 print:min-h-0 print:px-5 text-on-age-0">
          <p
            className={`${SAY[language]} text-balance font-serif font-strong leading-[1.1] tracking-[-0.026em] min-[56.25rem]:@min-[49rem]/page:leading-[1.02]`}
          >
            {t.rich('end.say', { br: () => <br /> })}
          </p>
        </div>
        <div className="px-pad min-[56.25rem]:@min-[49rem]/page:self-end min-[56.25rem]:@min-[49rem]/page:pb-6.5 min-[56.25rem]:@min-[49rem]/page:pl-12">
          <p className="text-balance pt-5 pb-3.5 font-serif font-strong text-[length:max(var(--type-body),min(1.375rem,(100cqi-2.5rem)/10.6))] leading-tight tracking-[-0.014em] min-[56.25rem]:@min-[49rem]/page:text-[length:min(1.375rem,(100cqi/2.4-6.5rem)/10.6)]">
            <Opens language={language} />
          </p>
          {/* A sheet of paper opens no calendar; the day itself is in the sentence above. */}
          <div className="print:hidden">
            <OpeningDay language={language} />
          </div>
          <Works language={language} />
        </div>
      </div>
    </>
  );
}
