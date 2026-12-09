import type { Coin } from '@proofofcalm/core';
import { buttonVariants } from '@proofofcalm/ui/components/button';
import { IntlProvider, useTranslations } from 'use-intl';
import type { KeepCountries } from './keep-file';
import { type PageLanguage, RECORD_MESSAGES } from './language';

// The keep page's markup (docs/ROADMAP.md M3 Done when 8), prerendered: the record file first, then installing, then
// restoring, since on an iPhone the installed app keeps its own storage and a restore made in Safari before
// installing is lost. The download control and its status sit hidden until the page's script runs, and the noScript
// line shows until it does; every word is in the markup or a `<template>` the script clones and fills
// (.claude/rules/record-page.md). The owner's iPhone row changes only `KeepInstall` and `record.keep.install`.

/** The site's paths the page links; `apps/web` owns the values. */
export type KeepLinks = { readonly risk: string; readonly record: string; readonly app: string };
/** The page's props: its links, the coins and countries the script writes the file with, built at build time, and its language. */
type KeepProps = { links: KeepLinks; coins: readonly Coin[]; countries: KeepCountries; language: PageLanguage };

const TEXT = 'text-16';
const NOTE = 'text-13 text-ink-2';
const LINK =
  'inline-flex min-h-target items-center self-start text-16 text-ink underline underline-offset-4 hover:text-ink-2';
const SECTION = 'flex flex-col gap-stack-xs';
const slot = (name: string) => () => <span data-slot={name} className="nums" />;

/** Step 1: what the file is, its export line, the download control and its status, hidden until the script runs. */
function KeepFile({ record: recordPath }: { record: string }) {
  const t = useTranslations('record.keep.file');
  const noScript = useTranslations('record.keep');
  return (
    <section aria-labelledby="keep-file" className={SECTION}>
      <h2 id="keep-file" className="text-20">
        {t('heading')}
      </h2>
      <p className={TEXT}>{t('text')}</p>
      <p className={NOTE}>{t('line')}</p>
      <div hidden id="keep-file-control" className={SECTION}>
        <button type="button" id="keep-save" className={`${buttonVariants()} self-start`}>
          {t('save')}
        </button>
        <output id="keep-status" aria-live="polite" className={`${SECTION} ${TEXT}`}>
          <template data-keep-status="handed">
            {t.rich('handed', {
              // A file name has no break point at 360 px, so it wraps anywhere rather than scroll the page.
              file: () => <span data-slot="file" className="wrap-anywhere" />,
              time: slot('time'),
              date: slot('date'),
            })}
          </template>
          <template data-keep-status="left-out">{t.rich('leftOut', { count: slot('count') })}</template>
          <template data-keep-status="none">{t('none')}</template>
          <template data-keep-status="empty">
            {t('empty')}{' '}
            <a href={recordPath} className="underline underline-offset-4">
              {t('add')}
            </a>
          </template>
        </output>
      </div>
      <p data-keep-noscript="" className={TEXT}>
        {noScript('noScript')}
      </p>
    </section>
  );
}

/** Step 2: installing the app; the only part the owner's iPhone row changes. */
function KeepInstall() {
  const t = useTranslations('record.keep.install');
  return (
    <section aria-labelledby="keep-install" className={SECTION}>
      <h2 id="keep-install" className="text-20">
        {t('heading')}
      </h2>
      <p className={TEXT}>{t('iphone')}</p>
      <p className={TEXT}>{t('other')}</p>
      <p className={TEXT}>{t('storage')}</p>
    </section>
  );
}

/** Step 3: restoring the file in the app, its labels the app's own. */
function KeepRestore({ app }: { app: string }) {
  const t = useTranslations('record.keep.restore');
  return (
    <section aria-labelledby="keep-restore" className={SECTION}>
      <h2 id="keep-restore" className="text-20">
        {t('heading')}
      </h2>
      <p className={TEXT}>{t('text')}</p>
      <a href={app} className={LINK}>
        {t('open')}
      </a>
    </section>
  );
}

function Page({ links, coins, countries }: KeepProps) {
  const t = useTranslations('record');
  return (
    <div
      className="flex flex-col gap-stack-md"
      data-coins={JSON.stringify(coins)}
      data-countries={JSON.stringify(countries)}
    >
      <h1 className="text-28">{t('keep.title')}</h1>
      <p className={TEXT}>{t('keep.lead')}</p>
      <p className={TEXT}>
        {t('page.door')}{' '}
        <a href={links.risk} className="underline underline-offset-4">
          {t('page.risk')}
        </a>
      </p>
      <KeepFile record={links.record} />
      <KeepInstall />
      <KeepRestore app={links.app} />
      <a href={links.record} className={LINK}>
        {t('keep.back')}
      </a>
    </div>
  );
}

/** The keep page: the title, the lead and the door line, then the file, installing and restoring, and the way back. */
export function SiteKeepPage(props: KeepProps) {
  return (
    <IntlProvider locale={props.language} messages={{ record: RECORD_MESSAGES[props.language] }} timeZone="UTC">
      <Page {...props} />
    </IntlProvider>
  );
}
