import { localesFor } from '@proofofcalm/app/lib/i18n';
import type { CalendarDate } from '@proofofcalm/core';
import { actionClasses } from '@proofofcalm/ui/components/action-button';
import { TickRow } from '@proofofcalm/ui/components/tick-row';
import type { ReactNode } from 'react';
import { APP_OPENS } from '../../lib/site/opening';
import { type PageLanguage, pageLink } from '../../lib/site/pages';
import { PRINT_BUTTON } from '../../lib/site/print-button';
import { siteTranslator } from '../../lib/site-messages';
import { SiteFrame } from './frame';
import { OpeningDay } from './opening-day';
import { ACROSS, PageMain, together } from './page';
import { SharesQuestion } from './question';

// What to keep for crypto tax in Portugal (docs/UX.md §12): a list to tick, on the browser's own checkboxes, so it works
// without a script, but for the button that prints it (islands/print.ts). On paper it is the list alone, on two sheets
// of A4. Nothing is stored: the boxes turn autocomplete off (TickRow), so a reload, or a tab closed and opened again,
// finds them empty. While the tab is open the way back can find the ticks, in a page the browser kept in memory.
// The app's opening is told as it stands before that day.

/**
 * A day with the whole name of its month, as this page's approved words write it in both languages; elsewhere English
 * takes the short name (docs/CONTENT-STYLE.md §4). It never breaks across lines.
 */
const longDate = (language: PageLanguage) => {
  const days = new Intl.DateTimeFormat(localesFor(language, null).ui, { dateStyle: 'long', timeZone: 'UTC' });
  return (date: CalendarDate) => days.format(new Date(date)).replaceAll(' ', '\u00a0');
};

/** Each group and its rows, in the order of the page; the names are the message keys. */
const GROUPS = [
  { group: 'exchange', rows: ['history', 'csv', 'past', 'company'] },
  { group: 'purchase', rows: ['day', 'paid', 'fee', 'units', 'place'] },
  { group: 'sale', rows: ['facts', 'spent'] },
  { group: 'transfer', rows: ['facts', 'fee'] },
  { group: 'swap', rows: ['coins', 'value'] },
  { group: 'received', rows: ['facts'] },
] as const;

type Group = (typeof GROUPS)[number];
/** The message of each row, its key checked against its own group's. */
type RowKey = { [G in Group as G['group']]: `${G['group']}.${G['rows'][number]}` }[Group['group']];

const STEPS = [
  { name: 'Kraken', key: 'kraken' },
  { name: 'Trade Republic', key: 'tradeRepublic' },
] as const;

/** A group's heading, never wider than a tenth of the window, as `text-chapter` is: a long word fits a small phone. */
const HEADING =
  'wrap-break-word mb-3 text-balance text-[length:min(var(--text-head),10vw)] leading-(--type-head-leading) tracking-(--type-head-tracking) min-[56.25rem]:mb-0 min-[56.25rem]:pt-2.25 min-[56.25rem]:pr-16 print:mb-1.5 print:break-after-avoid print:p-0 print:text-[14pt]';

/** The two sentences after the list, a step under the lead, and no larger than it in large text. */
const CLOSING =
  'wrap-break-word max-w-[27em] text-pretty font-serif text-[length:min(1.25rem,12vw)] leading-[1.4] tracking-[-0.012em] min-[56.25rem]:text-[1.375rem]';

/**
 * Its place is kept from the start, so nothing moves when the island shows it; until then no finger and no screen reader
 * finds it. A browser with its scripts off gives the place back.
 */
const PRINT = `${actionClasses({ variant: 'plain' })} invisible data-ready:visible noscript:hidden`;

const AFTER_STEPS = 'mt-2.75 max-w-[36em] text-pretty print:mt-1 print:max-w-none';

/** Where each exchange keeps the file, under the first row and outside its label, so a press here ticks nothing. */
function FileSteps({ language }: { language: PageLanguage }) {
  const t = siteTranslator('keep', language);
  // The names each company shows in English are marked for a screen reader on the Portuguese page (CONTENT-STYLE §9).
  const marks = {
    b: (chunks: ReactNode) => <b className="font-semibold text-ink">{chunks}</b>,
    en: (name: ReactNode) => (language === 'en' ? name : <span lang="en">{name}</span>),
  };
  return (
    <div className="wrap-break-word mt-0.5 mb-5 pl-[38px] text-[1rem] text-ink-2 print:mt-0 print:mb-2 print:break-inside-avoid print:pl-[30px] print:text-[10pt]">
      <h3 className="text-ink">{t('steps.title')}</h3>
      <dl className="mt-1.5 border-line border-b print:mt-0.5">
        {STEPS.map(({ name, key }) => (
          <div
            key={key}
            className="flex flex-col gap-0.5 border-line border-t pt-2.75 pb-3 min-[56.25rem]:grid min-[56.25rem]:grid-cols-[10rem_minmax(0,1fr)] print:grid print:grid-cols-[110px_minmax(0,1fr)] print:py-0.75"
          >
            <dt className="font-strong text-ink">{name}</dt>
            <dd>{t.rich(`steps.${key}`, marks)}</dd>
          </div>
        ))}
      </dl>
      <p className={AFTER_STEPS}>{t('steps.start')}</p>
      <p className={AFTER_STEPS}>{t('steps.other')}</p>
    </div>
  );
}

function KeepGroup({ group, rows, language }: Group & { language: PageLanguage }) {
  const t = siteTranslator('keep', language);
  return (
    <section aria-labelledby={group} className={`mt-10 print:mt-4.5 print:block print:break-inside-avoid ${ACROSS}`}>
      <h2 id={group} className={HEADING}>
        {t(`${group}.title`)}
      </h2>
      <ul
        // biome-ignore lint/a11y/noRedundantRoles: Safari takes it from a list without markers
        role="list"
        className="border-line border-b"
      >
        {rows.map((row) => {
          const key = `${group}.${row}` as RowKey;
          return (
            <li key={row}>
              <TickRow
                id={`${group}-${row}`}
                name={t(`${key}.name`)}
                detail={t(`${key}.why`)}
                className="text-lead print:text-[11pt]"
              />
              {key === 'exchange.history' && <FileSteps language={language} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

type KeepPageProps = {
  language: PageLanguage;
  /** The day the Portuguese country profile, which the list's reasons come from, was last reviewed. */
  reviewed: CalendarDate;
};

/** In Portuguese or in English, the two languages of the public site. */
export function KeepPage({ language, reviewed }: KeepPageProps) {
  const t = siteTranslator('keep', language);
  const date = longDate(language);
  const guide = pageLink('guide', language);
  return (
    <SiteFrame page="keep" language={language}>
      <PageMain
        wide
        title={t('title')}
        lead={
          <>
            {t('lead')} <span className="mt-2.5 block">{t('warm')}</span>
          </>
        }
        note={
          <p className="wrap-break-word text-pretty text-ink-2 text-small print:text-[10pt]">
            {t('checked', { date: date(reviewed) })}
          </p>
        }
      >
        <div className="grid gap-3.5 min-[56.25rem]:col-start-2 min-[56.25rem]:grid-cols-[1fr_auto] min-[56.25rem]:items-center min-[56.25rem]:gap-8 print:hidden">
          <p className="wrap-break-word max-w-[34em] text-pretty text-[1rem]">{t.rich('ticks', { nw: together })}</p>
          <button type="button" {...{ [PRINT_BUTTON]: true }} className={PRINT}>
            {t('print')}
          </button>
        </div>
        {GROUPS.map((each) => (
          <KeepGroup key={each.group} {...each} language={language} />
        ))}
        <div className="mt-10 flex flex-col gap-3 border-line border-t pt-5 min-[56.25rem]:col-start-2 print:hidden">
          <p className={CLOSING}>{t('app', { date: date(APP_OPENS) })}</p>
          <div className="mt-1">
            <OpeningDay language={language} />
          </div>
          {guide !== null && (
            <p className={`mt-4 ${CLOSING}`}>
              {t.rich('guide', {
                link: (chunks) => (
                  <a href={guide} className="font-semibold underline underline-offset-[0.24em]">
                    {chunks}
                  </a>
                ),
              })}
            </p>
          )}
        </div>
        {language === 'pt-PT' && <SharesQuestion />}
      </PageMain>
    </SiteFrame>
  );
}
