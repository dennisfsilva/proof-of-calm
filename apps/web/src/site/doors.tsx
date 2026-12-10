// The counted doors and the price page's offers (docs/ROADMAP.md M3, Done when 11; ADR-0060's Reading of 2026-12-10):
// one static page per door and per offer, in English under /en/ and in pt-PT under /pt/, each saying that it is not
// built yet and what is counted: a door the visits to it, an offer the visits to the price page, since an offer's own
// address counts nothing (ADR-0063 decision 2). No island, no script and no field: the middleware counts the request
// before the page is served (lib/counts), and /en/price and /pt/price answer with the week's offer page.

import { type PageLanguage, RECORD_MESSAGES } from '@proofofcalm/app/features/record/site';
import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { decimal, type Money } from '@proofofcalm/core';
import type { ReactNode } from 'react';
import { createTranslator } from 'use-intl';
import type { DOOR_SLUGS, Offer } from '../../lib/counts/fields';
import { SiteLayout, SiteMain } from './layout';
import { PAGE_PREFIX } from './record';

type DoorSlug = (typeof DOOR_SLUGS)[number];
type DoorRendered = { title: string; body: ReactNode };

/** Each offer's one final price in euros (ADR-0060's Reading of 2026-12-10): no VAT words beside it (docs/LEGAL.md §4). */
const PRICES: Readonly<Record<Offer, Money>> = {
  'yearly-pass': decimal<Money>('29'),
  'after-60-days': decimal<Money>('49'),
  once: decimal<Money>('79'),
};

/** The counted line of every door and offer page: body size in the secondary ink. */
const COUNTED_LINE = 'text-16 text-ink-2';
const LINK = 'inline-flex min-h-target items-center text-16 text-ink underline underline-offset-4 hover:text-ink-2';

const doorsOf = (language: PageLanguage) =>
  createTranslator({
    locale: language,
    messages: { record: RECORD_MESSAGES[language] },
    namespace: 'record',
  });

/** The page's frame: the site layout with its foot, the heading, the lines, and the way back to the record page. */
function frame(language: PageLanguage, heading: string, lines: ReactNode): ReactNode {
  const t = doorsOf(language);
  return (
    <SiteLayout>
      <SiteMain>
        <div className="flex flex-col gap-stack-md">
          <h1 className="text-28">{heading}</h1>
          {lines}
          <a href={`${PAGE_PREFIX[language]}record`} className={LINK}>
            {t('keep.back')}
          </a>
        </div>
      </SiteMain>
    </SiteLayout>
  );
}

/** A door's page: its label, then the counted line, which opens with "Not built yet". */
export function doorPage({ slug, language }: { slug: DoorSlug; language: PageLanguage }): DoorRendered {
  const t = doorsOf(language);
  const label = t(`doors.label.${slug}`);
  return { title: label, body: frame(language, label, <p className={COUNTED_LINE}>{t('doors.counted')}</p>) };
}

/** An offer's page: the price and "not built yet" in one element (the offer's message places the marker), that there
 * is nothing to buy, and the counted line. */
export function offerPage({ offer, language }: { offer: Offer; language: PageLanguage }): DoorRendered {
  const t = doorsOf(language);
  const locales = localesFor(language, null);
  const price = createFormatters(locales.numbers, locales.ui).money(PRICES[offer], 'EUR', { decimals: 0 });
  const title = t('doors.price.title');
  const lines = (
    <>
      <p data-offer={offer} className="text-16">
        {t(`doors.price.offer.${offer}`, { price, notBuilt: t('doors.notBuilt') })}
      </p>
      <p className="text-16">{t('doors.price.nothing')}</p>
      <p className={COUNTED_LINE}>{t('doors.price.counted', { path: `${PAGE_PREFIX[language]}price` })}</p>
    </>
  );
  return { title, body: frame(language, title, lines) };
}
