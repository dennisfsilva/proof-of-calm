import type { CalendarDate } from '@proofofcalm/core';
import { buttonVariants } from '@proofofcalm/ui/components/button';
import { DateInput, Input, NumericInput } from '@proofofcalm/ui/components/input';
import type { ReactNode } from 'react';
import { IntlProvider, useTranslations } from 'use-intl';
import { createDateFormatter } from '../../../lib/format';
import { localesFor } from '../../../lib/i18n';
import type { CountryCardModel } from '../../../lib/services';
import { RecordChart } from './chart';
import { dateBounds, type PageCoin } from './coins';
import { FilePart } from './file-part';
import { OTHER_LANGUAGE, type PageLanguage, RECORD_MESSAGES } from './language';
import { encodePageRule, type HoldingRules } from './rules';

// The public record page's markup, prerendered with no script: the form is hidden
// where script is off and posts nowhere (`method="dialog"`), so a page whose script fails never puts an input in a
// query. Every word is in the markup or in a `<template>` the page's script clones and fills (.claude/rules/
// record-page.md), so the banned-words lint reads it all; dates go through the one formatting layer.

/** A door the not-built list can link: one with a label in the page's messages. */
type DoorSlug = keyof (typeof RECORD_MESSAGES)['en']['doors']['label'];

/**
 * The site's paths the page links; `apps/web` owns the values, under the page's language prefix. `otherAssets` is the
 * file part's door, `doors` the not-built list's, which shows exactly these in this order (the web host gives them in
 * the order of docs/ROADMAP.md M3, Done when 11), `price` the price page, which shows no price here, and
 * `otherLanguage` this page in the other page language, which the top of the page links.
 */
export type RecordLinks = {
  readonly risk: string;
  readonly otherAssets: string;
  readonly keep: string;
  readonly doors: readonly { readonly slug: DoorSlug; readonly href: string }[];
  readonly price: string;
  readonly otherLanguage: string;
};

export type SiteRecordPageProps = {
  coins: readonly PageCoin[];
  /** Portugal's rule and card; null when no profile loads, and the page then offers Another country only. */
  portugal: { rules: HoldingRules; card: CountryCardModel } | null;
  /** The build's day: the date field's max, which the page's script replaces with the device's day. */
  today: CalendarDate;
  links: RecordLinks;
  /** The page's language, which its address gives (/en/ or /pt/): its words and its dates. */
  language: PageLanguage;
};

const HINT = 'text-16';
const NOTE = 'text-13 text-ink-2';
const LABEL = 'font-semibold text-16';
const CHIP =
  'inline-flex min-h-target cursor-pointer items-center rounded-md border border-line-2 px-4 text-16 text-ink peer-checked:border-ink peer-checked:bg-surface-2 peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-focus-visible:outline-offset-2';
const LINK = 'inline-flex min-h-target items-center text-16 text-ink underline underline-offset-4 hover:text-ink-2';
const slot = (name: string) => () => <span data-slot={name} className="nums" />;

/** One country chip: a radio only a screen reader sees, and its label drawn as a chip. */
function Chip({ value, label, rule }: { value: string; label: string; rule?: string | undefined }) {
  return (
    <label className="flex">
      <input type="radio" name="country" value={value} data-rule={rule} className="peer sr-only" />
      <span className={CHIP}>{label}</span>
    </label>
  );
}

/** Portugal's lines, shown once on the page in LEGAL §4's order; under review only the page form of its date line. */
function Portugal({
  rules,
  card,
  date,
}: {
  rules: HoldingRules;
  card: CountryCardModel;
  date: (day: CalendarDate) => string;
}) {
  const t = useTranslations('record.page');
  if (card.underReview)
    return (
      <section hidden data-portugal="" className="flex flex-col gap-stack-xs">
        <p className={NOTE}>{t('underReview', { date: date(card.lastReviewed) })}</p>
      </section>
    );
  // LEGAL §4's words name a rule in days; a rule of another kind needs its own words before the page shows it.
  if (rules.rule.kind !== 'days') throw new Error(`Portugal's rule is ${rules.rule.kind}, not days`);
  const { days } = rules.rule;
  const [first, ...rest] = card.holdingRuleConditions;
  const source = card.ruleSources.holdingRule;
  return (
    <section hidden data-portugal="" className="flex flex-col gap-stack-xs">
      <p className="text-16">{t('meaning', { days })}</p>
      {first !== undefined && <p className={NOTE}>{first}</p>}
      {rest.length > 0 && (
        <details className="flex flex-col gap-stack-xs">
          <summary className="min-h-target cursor-pointer content-center text-16 text-ink-2 hover:text-ink">
            {t('more', { count: rest.length })}
          </summary>
          <ul className={`flex flex-col gap-stack-xs ${NOTE}`}>
            {rest.map((condition) => (
              <li key={condition}>{condition}</li>
            ))}
          </ul>
        </details>
      )}
      <p className={NOTE}>{t('computedFrom', { rule: t('rulePortugal', { days }), date: date(card.lastReviewed) })}</p>
      {source !== null && (
        <a href={source} target="_blank" rel="noopener noreferrer" aria-label={t('sourcesName')} className={LINK}>
          {t('sources')}
        </a>
      )}
    </section>
  );
}

/**
 * The template the page's script clones for each purchase: the slots it fills and the forms it chooses between, and the
 * line's two buttons. It holds no id: the script names each line's field, hint and panel from its purchase.
 */
function LineTemplate() {
  const t = useTranslations('record.page.line');
  const secondary = buttonVariants({ variant: 'secondary' });
  // Each button names its purchase to a screen reader only, so a list's buttons differ; the script fills the slots.
  const purchase = {
    hidden: (chunks: ReactNode) => <span className="sr-only">{chunks}</span>,
    coin: slot('coin'),
    date: slot('date'),
  };
  return (
    <template data-line="">
      <li className="flex flex-col gap-stack-xs border-line border-b py-stack-xs">
        <p className="flex flex-wrap gap-x-target-gap font-semibold text-16">
          <span data-coin="" />
          <time data-bought="" className="nums" />
          <span data-paid="" className="nums" />
        </p>
        <p data-units="" className="text-16" />
        <template data-units="estimate">{t.rich('estimate', { units: slot('units') })}</template>
        <template data-units="typed">{t.rich('typed', { units: slot('units') })}</template>
        <template data-units="kraken">{t.rich('kraken', { units: slot('units') })}</template>
        <template data-units="trade-republic">{t.rich('tradeRepublic', { units: slot('units') })}</template>
        <template data-units="none">{t.rich('closeNone', { coin: slot('coin'), date: slot('date') })}</template>
        <p data-held="" className="text-16" />
        <template data-held="one">{t.rich('heldOne', { count: slot('count') })}</template>
        <template data-held="other">{t.rich('heldOther', { count: slot('count') })}</template>
        <p hidden data-holding="" className="text-16">
          {t.rich('holding', { date: () => <time data-from="" className="nums" /> })}
        </p>
        <div className="flex flex-wrap gap-target-gap">
          <button type="button" aria-expanded="false" data-edit="" className={secondary}>
            {t.rich('typeUnits', purchase)}
          </button>
          <button type="button" data-remove="" className={secondary}>
            {t.rich('remove', purchase)}
          </button>
        </div>
        <div hidden data-units-form="" className="flex flex-col gap-stack-xs">
          {/* biome-ignore lint/a11y/noLabelWithoutControl: the page's script sets each clone's htmlFor from its purchase */}
          <label className={LABEL}>{t('units')}</label>
          <NumericInput className="max-w-60" />
          <p hidden data-units-hint="" className={HINT}>
            {t.rich('unitsInvalid', { places: slot('places') })}
          </p>
          <button type="button" data-save="" className={`${buttonVariants()} self-start`}>
            {t.rich('saveUnits', purchase)}
          </button>
        </div>
      </li>
    </template>
  );
}

/**
 * The Keep bar under the credit line, hidden while the record holds no purchase: one template per state the page's
 * script shows (`keepState`), never kept, kept and unchanged since, changed since. Not a live region: it changes only
 * with the record the status line already says, or on a return from the keep page. Each state's words are block
 * paragraphs, so the link and its sentence read as two sentences with no message text changed.
 */
function KeepBar({ keep }: { keep: string }) {
  const t = useTranslations('record.page.keep');
  const at = (name: string) => () => <time data-slot={name} className="nums" />;
  return (
    <section hidden data-keep-bar="" className="flex flex-col gap-stack-xs text-16">
      <template data-keep="never">
        <p>
          <a href={keep} className={LINK}>
            {t('link')}
          </a>
        </p>
        <p>{t('erases')}</p>
      </template>
      <template data-keep="current">
        <p>{t.rich('handed', { time: at('time'), date: at('date') })}</p>
      </template>
      <template data-keep="changed">
        <p>{t('changed')}</p>
        <p>
          <a href={keep} className={LINK}>
            {t('again')}
          </a>
        </p>
      </template>
    </section>
  );
}

function Page({ coins, portugal, today, links, language }: SiteRecordPageProps) {
  const t = useTranslations('record.page');
  const date = createDateFormatter(localesFor(language, null).ui);
  const { min, max } = dateBounds(today);
  const rule = portugal === null || portugal.card.underReview ? undefined : encodePageRule(portugal.rules);
  const other = OTHER_LANGUAGE[language];
  return (
    <div className="flex flex-col gap-stack-md">
      {/* The same page in the other language, named and marked in that language (the owner's choice of 2026-12-11). */}
      <a href={links.otherLanguage} lang={other} hrefLang={other} className={`${LINK} self-end`}>
        {t('otherLanguage')}
      </a>
      <h1 className="text-28">{t('title')}</h1>
      <p className="text-16">
        {t('door')}{' '}
        <a href={links.risk} className="underline underline-offset-4">
          {t('risk')}
        </a>
      </p>
      <form method="dialog" className="flex noscript:hidden flex-col gap-stack-md">
        {/* Above the fields: after Write down the cursor goes back to Coin, and a phone's keyboard covers what is below. */}
        <div role="status" aria-live="polite" className="text-16">
          {/* Said once, right after a Remove, before the remaining total; the next render leaves it out. */}
          <template data-removed="">{t.rich('status.removed', { coin: slot('coin'), date: slot('date') })}</template>
          <template data-count="one">
            {t.rich('status.one', { count: slot('count'), paid: slot('paid'), date: slot('date') })}
          </template>
          <template data-count="day">
            {t.rich('status.day', { count: slot('count'), paid: slot('paid'), date: slot('date') })}
          </template>
          <template data-count="other">
            {t.rich('status.other', {
              count: slot('count'),
              paid: slot('paid'),
              first: slot('first'),
              last: slot('last'),
            })}
          </template>
        </div>
        {/* No field names its hint here: the page's script sets aria-describedby only while the hint shows (accname 2A). */}
        <div className="flex flex-col gap-stack-xs">
          <label htmlFor="record-coin" className={LABEL}>
            {t('coin')}
          </label>
          <Input
            id="record-coin"
            name="coin"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-controls="record-coins"
            aria-expanded="false"
          />
          {/* The field keeps the focus and the script sets its aria-activedescendant, so no option is focusable. */}
          <div hidden id="record-coins" role="listbox" aria-label={t('coins')} className="flex flex-col">
            {coins.map((coin) => (
              // biome-ignore lint/a11y/useFocusableInteractive: an option of a combobox is reached through aria-activedescendant
              <div
                key={coin.id}
                id={`record-coin-${coin.id}`}
                role="option"
                aria-selected="false"
                data-coin={coin.id}
                data-name={coin.name}
                data-first={coin.first}
                data-last={coin.last}
                data-decimals={coin.decimals}
                className="flex min-h-target cursor-pointer items-center px-3 text-16"
              >
                {t('option', { name: coin.name, id: coin.id })}
              </div>
            ))}
          </div>
          <p hidden id="record-no-coin" className={HINT}>
            {t('noCoin')}
          </p>
        </div>
        <div className="flex flex-col gap-stack-xs">
          <label htmlFor="record-paid" className={LABEL}>
            {t('paid')}
          </label>
          <NumericInput id="record-paid" name="paid" className="max-w-60" />
          <p hidden id="record-amount" className={HINT}>
            {t('amount')}
          </p>
        </div>
        <div className="flex flex-col gap-stack-xs">
          <label htmlFor="record-date" className={LABEL}>
            {t('date')}
          </label>
          {/* 15 rem: a native date field's text and its picker icon, kept from stretching across the column. */}
          <DateInput id="record-date" name="date" min={min} max={max} className="max-w-60" />
          <p hidden id="record-range" data-today={max} className={HINT}>
            {t.rich('dateRange', { min: date(min), max: () => <span data-max="">{date(max)}</span> })}
          </p>
        </div>
        {/* No aria-describedby here: a hidden node named by it is still read, so the page's script sets it while the hint shows. */}
        <button type="submit" className={`${buttonVariants()} self-start`}>
          {t('submit')}
        </button>
        <p hidden id="record-file-failed" className={HINT}>
          {t('fileFailed')}
        </p>
        <FilePart otherAssets={links.otherAssets} />
        <fieldset className="flex flex-col gap-stack-xs">
          <legend className={LABEL}>{t(portugal?.card.underReview === true ? 'countryUnderReview' : 'country')}</legend>
          <div className="flex flex-wrap gap-target-gap">
            {portugal !== null && <Chip value="pt" label={t('portugal')} rule={rule} />}
            <Chip value="other" label={t('other')} />
          </div>
        </fieldset>
        {portugal !== null && <Portugal rules={portugal.rules} card={portugal.card} date={date} />}
        <RecordChart />
        {/* The day every line's days held count to: the script fills it from the same day, in the same pass. */}
        <p hidden data-held-to="" className={NOTE}>
          {t.rich('heldTo', { date: () => <time className="nums" /> })}
        </p>
        <ol className="flex flex-col" />
        <LineTemplate />
        <p hidden data-credit-line="" className={NOTE}>
          <template data-credit="mean">{t('credit.mean')}</template>
          <template data-credit="kraken">{t('credit.kraken')}</template>
          <template data-credit="mixed">{t('credit.mixed')}</template>
          <template data-credit-fx="">{t('credit.fx')}</template>
          <template data-credit-sentence="">
            {t.rich('creditLine', { credit: () => <span data-slot="credit" />, last: slot('last') })}
          </template>
          {/* No one day ends every coin's closes, or a coin is no longer listed: the credit words and their full stop. */}
          <template data-credit-only="">{t.rich('creditOnly', { credit: () => <span data-slot="credit" /> })}</template>
        </p>
        <KeepBar keep={links.keep} />
      </form>
      <NotBuilt links={links} />
    </div>
  );
}

/** The doors and the price page that are not built yet: plain links in the same tab, each counted where it lands. */
function NotBuilt({ links }: { links: RecordLinks }) {
  const t = useTranslations('record.doors');
  return (
    <section data-doors="" aria-labelledby="doors-title" className="flex flex-col gap-stack-xs">
      <h2 id="doors-title" className="text-20">
        {t('title')}
      </h2>
      <ul className="flex flex-col gap-target-gap">
        {links.doors.map(({ slug, href }) => (
          <li key={slug}>
            <a href={href} className={LINK}>
              {t(`label.${slug}`)}
            </a>
          </li>
        ))}
        <li>
          <a href={links.price} className={LINK}>
            {t('price.link')}
          </a>
        </li>
      </ul>
    </section>
  );
}

/**
 * The record page: the headline and the door line, then the form: the status line first, the fields and their hints, the file part,
 * the country chips, Portugal's block, the list and its templates, the closes' credit and the Keep bar, in the language its address
 * gives.
 */
export function SiteRecordPage(props: SiteRecordPageProps) {
  return (
    <IntlProvider locale={props.language} messages={{ record: RECORD_MESSAGES[props.language] }} timeZone="UTC">
      <Page {...props} />
    </IntlProvider>
  );
}
