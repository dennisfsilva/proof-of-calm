import { CATALOGUE_REVIEWED } from '@proofofcalm/content';
import type { CalendarDate } from '@proofofcalm/core';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@proofofcalm/ui/components/collapsible';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';
import { COIN_REQUEST_ADDRESS } from '../../../lib/contact';
import { createDateFormatter } from '../../../lib/format';
import { isUiLanguage, localesFor } from '../../../lib/i18n';

// "Missing a coin?" (ADR-0052): the rule the coin list follows, behind a disclosure, its last sentence dated once a
// review ran, and an email link only once a request address is set. Its trigger says what a tap does, `Show the rule` or
// `Hide the rule`, as the coin editor's list of coins does. Under the coin editor's results, and once under the exchange
// import's left-out list when a coin there is outside the list.

/** The review's date as copy writes one in the UI language, `5 Jan 2027` (docs/CONTENT-STYLE.md §4). */
const reviewDate = (locale: string, date: string) =>
  createDateFormatter(localesFor(isUiLanguage(locale) ? locale : 'en', null).ui)(date as CalendarDate);

export type CoinRuleProps = {
  /** What the person looked for, for the request's subject: the search, or the file's code. */
  readonly query: string;
  /** Where to ask for a coin; no email link while null (`lib/contact.ts`). */
  readonly requestAddress?: string | null | undefined;
  /** The catalogue's last quarterly review, which the rule's last sentence dates; undated while null. */
  readonly reviewed?: string | null | undefined;
};

export function CoinRule({
  query,
  requestAddress = COIN_REQUEST_ADDRESS,
  reviewed = CATALOGUE_REVIEWED,
}: CoinRuleProps) {
  const t = useTranslations('plan.coins');
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const subject = query === '' ? t('subject.empty') : t('subject.query', { query });
  return (
    <div className="flex flex-col gap-stack-xs">
      <Collapsible className="gap-stack-xs" open={open} onOpenChange={setOpen}>
        <p className="text-14 text-ink-2">{t('missing')}</p>
        <CollapsibleTrigger>{open ? t('rule.hide') : t('rule.show')}</CollapsibleTrigger>
        <CollapsibleContent>
          <p className="text-14 text-ink-2">
            {t('rule.text')}{' '}
            {reviewed === null ? t('rule.review') : t('rule.reviewed', { date: reviewDate(locale, reviewed) })}
          </p>
        </CollapsibleContent>
      </Collapsible>
      {requestAddress !== null && (
        <a
          href={`mailto:${requestAddress}?subject=${encodeURIComponent(subject)}`}
          className="inline-flex min-h-target w-fit items-center text-16 text-ink underline underline-offset-4 hover:text-ink-2"
        >
          {t('email', { address: requestAddress })}
        </a>
      )}
    </div>
  );
}
