import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { decimal, type Money } from '@proofofcalm/core';
import { Fold } from '@proofofcalm/ui/components/fold';
import type { ReactNode } from 'react';
import { APP_OPENS } from '../../lib/site/opening';
import type { PageLanguage } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { SiteFrame } from './frame';
import { longDate } from './long-date';
import { unbroken } from './long-text';
import { HYPHENS } from './page';
import { YearDocument } from './year-document';

// Pricing before the app opens (docs/UX.md §3): what is free, the one thing there may be to buy, a sample of it, and four
// questions. Nothing is sold here. The page lays itself out, two offers side by side from 900 px.

/** What Plus may cost once, in euros: the one figure of ADR-0068, said as "about", here and on the landing page. */
export const PLUS_PRICE = decimal<Money>('39');

const FREE = ['entries', 'strip', 'days', 'import', 'backup', 'months'] as const;
const PLUS = ['year', 'all'] as const;
/** The first is what a visitor asks while there is no app: it stands open. */
const QUESTIONS = ['free', 'never', 'subscription', 'devices'] as const;

/** As the title of every page (`page.tsx`), a size larger: at most 11.4 % of the window until the reader's own text is large. */
const TITLE =
  'wrap-break-word -ml-[0.03em] text-balance text-[length:min(3.25rem,max(11.4vw,min(1.9rem,12vw)))] leading-[1.02] tracking-[-0.034em] min-[56.25rem]:text-[length:min(4.875rem,11.4vw)] print:break-inside-avoid print:break-after-avoid print:text-[26pt]';

/**
 * A part of the page under its large heading: beside it from 900 px, while the page is 42rem wide in its own text size. The
 * page is the window without its two sides of 3.5rem, so that is the landing page's 49rem (`landing/part.tsx`). On
 * paper the room over it is a margin, which the browser drops where a new sheet begins; the 4 px in the heading's
 * own box are for the accent of «É justo perguntar», which would stay on the sheet before.
 */
const Part = ({
  id,
  title,
  beside,
  children,
}: {
  id: string;
  title: string;
  beside?: boolean;
  children: ReactNode;
}) => (
  <section
    aria-labelledby={id}
    className={`pt-16 min-[56.25rem]:pt-26 print:mt-15 print:pt-0 ${beside ? 'min-[56.25rem]:@min-[42rem]/page:grid min-[56.25rem]:@min-[42rem]/page:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]' : ''}`}
  >
    <h2
      id={id}
      className="wrap-break-word text-balance text-[length:min(var(--type-display),10vw)] leading-(--type-display-leading) tracking-(--type-display-tracking) min-[56.25rem]:text-[length:min(2.875rem,10vw)] print:break-inside-avoid print:break-after-avoid print:pt-1"
    >
      {title}
    </h2>
    {children}
  </section>
);

const Check = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mt-0.5 size-[min(1.25rem,6vw)]"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

type OfferProps = {
  title: string;
  price: string;
  /** How often the price is paid: small, after it, and on a phone under it. */
  often?: string;
  items: readonly string[];
  /** The line at the foot of the card. */
  children: ReactNode;
};

/** What one can have, its price and what it holds; the one that is not sold yet has the lighter frame. No sheet of paper cuts it that holds it whole. */
const Offer = ({ title, price, often, items, children }: OfferProps) => (
  <div
    className={`wrap-break-word flex flex-col items-start gap-3.5 rounded-[0.75rem] border-[1.5px] px-[min(1.25rem,6vw)] pt-5.5 pb-6 min-[56.25rem]:px-8 min-[56.25rem]:pt-7.5 min-[56.25rem]:pb-8 print:break-inside-avoid ${often ? 'border-line-2' : 'border-ink'}`}
  >
    <h2 className="max-w-full text-[length:min(1.5rem,10vw)] leading-[1.2]">{title}</h2>
    {/* One line from 1200 px: its track grows with it, so only at the usual size of text, and from 1440 px it has the room. */}
    <p
      className={`max-w-full font-serif font-strong leading-none tracking-[-0.034em] min-[75rem]:max-[90rem]:@min-[66rem]/page:whitespace-nowrap min-[37.5rem]:text-[length:min(2.875rem,10vw)] min-[56.25rem]:text-[length:min(3.875rem,4.85vw)] ${often ? 'max-[37.5rem]:text-[length:min(2.5rem,11vw)]' : 'max-[37.5rem]:text-hero'}`}
    >
      {price}
      {often && (
        <>
          {' '}
          <small className="font-medium font-sans text-[length:min(1.0625rem,8vw)] text-ink-2 leading-none tracking-[0] max-[37.5rem]:mt-2 max-[37.5rem]:block min-[37.5rem]:inline-block">
            {often}
          </small>
        </>
      )}
    </p>
    {/* Two columns from 900 px, and only where the list has room for them in its own text size, which no window width says. */}
    <div className="@container w-full">
      <ul className={`grid gap-x-7 gap-y-2.25 ${often ? '' : 'min-[56.25rem]:@min-[19rem]:grid-cols-2'}`}>
        {items.map((item) => (
          <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] gap-[min(0.625rem,2.6vw)]">
            <Check />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
    {children}
  </div>
);

export function PricingPage(): ReactNode {
  const language: PageLanguage = useSiteLanguage() === 'pt-PT' ? 'pt-PT' : 'en';
  const t = siteTranslator('pricing', language);
  const locales = localesFor(language, null);
  const f = createFormatters(locales.numbers, locales.ui);
  const euros = (amount: Money) => f.money(amount, 'EUR', { decimals: 0 });
  return (
    <SiteFrame page="pricing" language={language} motto source>
      {/* A sheet is a fraction of a pixel narrower than the page laid out on it: one pixel less, and it cuts no card's edge. */}
      <main id="main" className={`${HYPHENS} flex-1 px-pad pt-7.5 min-[56.25rem]:pt-10 print:mr-px print:p-0`}>
        <h1 className={TITLE}>{t('title')}</h1>
        <p className="wrap-break-word mt-3.5 text-balance text-[length:min(1.125rem,12vw)] leading-[1.42] min-[56.25rem]:mt-7.5 min-[56.25rem]:max-w-[34em] min-[56.25rem]:text-[length:min(1.3125rem,12vw)]">
          {t('lead')}
        </p>
        {/* Side by side as the other parts of the page are: from 900 px, while the page is 42rem wide in its own text size. */}
        <div className="grid grid-cols-1 gap-3.5 pt-7.5 min-[56.25rem]:@min-[42rem]/page:grid-cols-[1fr_1fr] min-[56.25rem]:gap-6 min-[56.25rem]:pt-10 print:block print:[&>*+*]:mt-3.5">
          <Offer
            title={t('offer.free')}
            price={euros(decimal<Money>('0'))}
            items={FREE.map((item) => t(`free.${item}`))}
          >
            <p className="mt-auto max-w-full text-balance pt-1.5 font-serif font-strong text-[length:min(1.1875rem,9vw)] leading-tight tracking-[-0.016em]">
              {unbroken(t('opens', { date: longDate(language)(APP_OPENS) }))}
            </p>
          </Offer>
          <Offer
            title={t('offer.plus')}
            price={t('about', { price: euros(PLUS_PRICE) })}
            often={t('once')}
            items={PLUS.map((item) => t(`plus.${item}`))}
          >
            <p className="mt-auto max-w-full pt-1.5 text-ink-2">{t('notYet')}</p>
          </Offer>
        </div>
        <Part id="plus" title={t('inside.title')}>
          <div className="wrap-break-word pt-6.5 min-[56.25rem]:@min-[42rem]/page:grid min-[56.25rem]:@min-[42rem]/page:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[56.25rem]:@min-[42rem]/page:gap-14 min-[56.25rem]:pt-10 print:block">
            <div className="mb-4 min-[56.25rem]:@min-[42rem]/page:mb-0 print:mb-4">
              <h3 className="text-balance text-[length:min(1.375rem,9vw)] print:break-inside-avoid print:break-after-avoid">
                {t('inside.document')}
              </h3>
              <p className="mt-1.5 text-pretty">{t('inside.p1')}</p>
            </div>
            <YearDocument language={language} />
          </div>
        </Part>
        <Part id="questions" title={t('questions.title')} beside>
          <div className="wrap-break-word mt-3.5 min-[56.25rem]:@min-[42rem]/page:mt-0">
            {QUESTIONS.map((question, index) => (
              <Fold key={question} title={unbroken(t(`questions.${question}.title`))} open={index === 0}>
                <p>{t(`questions.${question}.p1`)}</p>
              </Fold>
            ))}
          </div>
        </Part>
      </main>
    </SiteFrame>
  );
}
