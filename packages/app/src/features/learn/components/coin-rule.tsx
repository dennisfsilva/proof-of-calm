import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@proofofcalm/ui/components/collapsible';
import { useTranslations } from 'use-intl';
import { COIN_REQUEST_ADDRESS } from '../../../lib/contact';

// "Missing a coin?" (ADR-0052): the rule the coin list follows, behind a disclosure, and an email link only once a
// request address is set. Under the coin editor's results, and under the exchange import's line for a coin outside
// the list.

export type CoinRuleProps = {
  /** What the person looked for, for the request's subject: the search, or the file's code. */
  readonly query: string;
  /** Where to ask for a coin; no email link while null (`lib/contact.ts`). */
  readonly requestAddress?: string | null | undefined;
};

export function CoinRule({ query, requestAddress = COIN_REQUEST_ADDRESS }: CoinRuleProps) {
  const t = useTranslations('plan.coins');
  const subject = query === '' ? t('subject.empty') : t('subject.query', { query });
  return (
    <div className="flex flex-col gap-stack-xs">
      <Collapsible className="gap-stack-xs">
        <p className="text-14 text-ink-2">{t('missing')}</p>
        <CollapsibleTrigger>{t('rule.show')}</CollapsibleTrigger>
        <CollapsibleContent>
          <p className="text-14 text-ink-2">{t('rule.text')}</p>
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
