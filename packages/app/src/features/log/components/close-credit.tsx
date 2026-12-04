import { useTranslations } from 'use-intl';
import type { DayClose } from '../../../lib/closes/file-closes';
import type { ClosesCredit } from '../../../lib/closes/reference-closes';

/**
 * The credit for the closes the form filled in (packages/data/DATA-LICENSE.md, Credit): one line, chosen by the
 * coin-days filled, as `creditOn` chooses a file's: Kraken's when every one is Kraken's close alone, mixed when some
 * are, the mean when none are; none when no price is a close. A close converted at the ECB's rate, out of euros or from
 * Kraken's US dollar close, adds its FX part.
 */
function closesCredit(days: readonly DayClose[]): ClosesCredit | null {
  if (days.length === 0) return null;
  const kraken = days.filter((day) => day.krakenOnly).length;
  if (kraken === 0) return 'mean';
  return kraken === days.length ? 'kraken' : 'mixed';
}

export type CloseLinesProps = {
  /** Main's earlier-date line, for a failed read or none asked. */
  readonly earlier: string | null;
  /** The close lines after a good read (`useFormLines`), and the coin-days their closes come from. */
  readonly lines: readonly string[];
  readonly days: readonly DayClose[];
  /** While the closes are read: the close line's place is held, unseen and unheard, so nothing moves when it shows. */
  readonly waiting: boolean;
};

/**
 * The lines an earlier date shows under the rows, with no live role (the status after Save repeats them), then the
 * closes' credit, unlinked, at text-14 (ADR-0050, docs/CONTENT-STYLE.md §3).
 */
export function CloseLines({ earlier, lines, days, waiting }: CloseLinesProps) {
  const t = useTranslations();
  const sources = closesCredit(days);
  const shown = earlier === null ? lines : [earlier];
  return (
    <>
      {waiting && (
        <p aria-hidden="true" className="invisible text-13 text-ink-2">
          {t('log.form.closeType')}
        </p>
      )}
      {shown.map((line) => (
        <p key={line} data-form-line className="text-13 text-ink-2">
          {line}
        </p>
      ))}
      {sources !== null && (
        <p className="text-14 text-ink-2">
          {t('log.form.closeCredit', {
            sources,
            fx: days.some((day) => day.converted || day.fromUsd) ? 'ecb' : 'none',
          })}
        </p>
      )}
    </>
  );
}
