import { buttonVariants } from '@proofofcalm/ui/components/button';
import { useTranslations } from 'use-intl';
import { type FileProblem, LEFT_OUT_GROUPS } from './file';

// The record page's file part, prerendered hidden: the page's island removes `hidden` once it has wired the input, so
// a page with no script never shows a dead control. Every word the island shows after a read is a template here, so
// the banned-words lint reads it; a slot is a `<span data-slot>` the island fills, as in the page's own templates.
// The group names are the page's file read's (`site/file.ts`), in its display order, and file-part.test.tsx holds
// one problem template for each code the island can show.

/** Each refusal's code, as the island names its template, and its message key. */
const PROBLEMS = [
  ['too-large', 'tooLarge'],
  ['zip-no-csv', 'zipNoCsv'],
  ['zip-several-csv', 'zipSeveral'],
  ['zip-unsupported', 'zipUnsupported'],
  ['zip-too-large', 'zipTooLarge'],
  ['not-recognised', 'notRecognised'],
  ['kraken-trades', 'krakenTrades'],
  ['columns', 'columns'],
  ['no-rows', 'noRows'],
  ['too-many', 'tooMany'],
  ['failed', 'failed'],
] as const satisfies readonly (readonly [FileProblem, string])[];

const NOTE = 'text-13 text-ink-2';
// The secondary button, since Write down holds the form's one accent fill (DESIGN §3). The input is visually hidden
// inside its label, so the label shows the focus ring the chips show (ADR-0043: one utility per property beside the
// button's own classes, which set no outline).
const PICK = `${buttonVariants({ variant: 'secondary' })} self-start has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-offset-2`;
const slot = (name: string) => () => <span data-slot={name} className="nums" />;

/** The file part: the picker in its label, the formats line, the live result, the rows left out and the door. */
export function FilePart({ otherAssets }: { otherAssets: string }) {
  const t = useTranslations('record.page.file');
  const max = slot('max');
  const count = slot('count');
  return (
    <section hidden id="record-file" className="flex flex-col gap-stack-xs">
      {/* No script opens the picker: the label does, as a chip's label checks its radio. No select is involved. */}
      <label className={PICK}>
        <input type="file" id="record-file-input" accept=".csv,.zip" className="sr-only" />
        {t('read')}
      </label>
      <p className={NOTE}>{t('formats')}</p>
      {/* An output, whose implicit role is status: the island today takes the form's first [role="status"] as the
          record's status line, so an explicit role here would take its place. */}
      <output id="record-file-result" aria-live="polite" className="flex flex-col gap-stack-xs text-16">
        <template data-file-reading="">{t('reading')}</template>
        {PROBLEMS.map(([code, key]) => (
          <template key={code} data-file-problem={code}>
            {t.rich(`problem.${key}`, { max, count })}
          </template>
        ))}
        <template data-file-summary="">
          {t.rich('summary', { exchange: slot('exchange'), added: slot('added'), already: slot('already') })}
        </template>
        <template data-exchange="kraken">{t('kraken')}</template>
        <template data-exchange="trade-republic">{t('tradeRepublic')}</template>
        <template data-file-zone="">{t.rich('zone', { zone: slot('zone') })}</template>
      </output>
      <details hidden id="record-file-left" className="flex flex-col gap-stack-xs">
        {/* The summary keeps the browser's display, a list item, so the browser draws its disclosure marker, which
            turns when it opens: a flex summary draws none, and the island replaces its children, so no icon would
            stay inside it. align-content centres the words in the 44 px row of a block. */}
        <summary className="min-h-target cursor-pointer content-center text-16 text-ink-2 hover:text-ink" />
        <template data-left-count="">{t.rich('leftOut', { count })}</template>
        <ul className={`flex flex-col gap-stack-xs ${NOTE}`} />
        <template data-left-item="one">{t.rich('item.one', { label: slot('label'), lines: slot('lines') })}</template>
        <template data-left-item="other">
          {t.rich('item.other', { label: slot('label'), lines: slot('lines') })}
        </template>
        {LEFT_OUT_GROUPS.map((group) => (
          <template key={group} data-left-group={group}>
            {t(`group.${group}`)}
          </template>
        ))}
        <template data-left-more="">{t.rich('more', { count })}</template>
        {/* The list's spacing above the note: the details' children past the summary sit in its content box, not
            in its flex row, so its gap does not reach them. */}
        <p hidden data-sales-note="" className={`mt-stack-xs ${NOTE}`}>
          {t('salesNote')}
        </p>
      </details>
      {/* The door is an own-origin page at a fixed address, so it opens in the same tab with no query (LEGAL §9). */}
      <p hidden id="record-file-other" className="text-16">
        {t.rich('otherAssets', { count })}{' '}
        <a href={otherAssets} className="underline underline-offset-4">
          {t('otherAssetsDoor')}
        </a>
      </p>
    </section>
  );
}
