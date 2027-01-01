import { localesFor } from '@proofofcalm/app/lib/i18n';
import { actionClasses } from '@proofofcalm/ui/components/action-button';
import { APP_OPENS, openingDayFile } from '../../lib/site/opening';
import type { PageLanguage } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';
import { together } from './page';

// The day the app opens, to put in a calendar: a plain link to a small file that the build writes (lib/site/opening.ts),
// and what to do with it. A browser that saves files saves it, and one that has a calendar may offer to add it. In a column
// narrower than the button would be, the button takes the column.

export function OpeningDay({ language }: { language: PageLanguage }) {
  const t = siteTranslator('opening', language);
  const locale = localesFor(language, null).ui;
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  return (
    <div>
      <a
        href={openingDayFile(language)}
        className={`${actionClasses({ variant: 'plain' })} min-w-[min(17.5rem,100%)] max-[56.25rem]:w-full`}
      >
        {/* No-break spaces, as in `longDate`: the day and its month stay on one line. */}
        {t('add', { day: day.format(new Date(APP_OPENS)).replaceAll(' ', '\u00a0') })}
      </a>
      <p className="wrap-break-word mt-2 text-pretty text-ink-2 text-small">{t.rich('file', { nw: together })}</p>
    </div>
  );
}
