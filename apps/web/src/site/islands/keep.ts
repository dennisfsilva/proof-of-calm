// The keep page's island (ADR-0045 Deviations of 2026-12-09, the keep island; .claude/rules/record-page.md): shows
// the download control, and on its press writes the tab's record as the record file with the coins and countries the
// page carries, hands it to the browser as a download and says so in the status. It reads the tab's record and, once
// the file is handed and holds every purchase, writes the kept stamp under its own key (docs/DOMAIN.md §3.11) for the
// record page's Keep bar, never the record; it sends nothing, and every word comes from the page's templates, filled
// through lib/format.
import {
  createFormatters,
  deviceTimeZone,
  KeepCountriesSchema,
  keepFile,
  readRecord,
  todayIn,
  writeKept,
} from '@proofofcalm/app/features/record/site/island';
import { BRAND } from '@proofofcalm/app/lib/brand';
import { CoinSchema, exportFileName, instantFromEpochMs } from '@proofofcalm/core';
import * as z from 'zod/mini';
import { keptUrl } from './keep-url';
import { pageLocales } from './page-locale';

/** The page's locales, as its <html lang> gives them: English on /en/keep, pt-PT on /pt/keep. */
const LOCALES = pageLocales();

const root = document.querySelector<HTMLElement>('[data-coins][data-countries]');
const control = document.querySelector<HTMLElement>('#keep-file-control');
const save = document.querySelector<HTMLButtonElement>('#keep-save');
const status = document.querySelector<HTMLOutputElement>('#keep-status');
const noScript = document.querySelector<HTMLElement>('[data-keep-noscript]');

/** A clone of the status template `name` with each slot's text set; textContent only, never markup. */
function fill(name: string, slots: Readonly<Record<string, string>> = {}): HTMLSpanElement {
  const filled = document.createElement('span');
  const template = status?.querySelector<HTMLTemplateElement>(`template[data-keep-status="${name}"]`);
  if (template) filled.append(template.content.cloneNode(true));
  for (const slot of filled.querySelectorAll<HTMLElement>('[data-slot]'))
    slot.textContent = slots[slot.dataset.slot ?? ''] ?? '';
  return filled;
}

/** The status's lines in place of the last press's, its templates kept. */
function say(status: HTMLOutputElement, lines: readonly HTMLSpanElement[]) {
  for (const child of [...status.children]) if (!(child instanceof HTMLTemplateElement)) child.remove();
  status.append(...lines);
}

/** The current file's URL, kept until the next press or the page is left (keep-url.ts). */
const fileUrl = keptUrl(URL, window);

/** Hands `json` to the browser as a download named `name`, through a link it never shows. */
function download(json: string, name: string) {
  const link = document.createElement('a');
  link.href = fileUrl.make(new Blob([json], { type: 'application/json' }));
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
}

const coins = z.array(CoinSchema).safeParse(JSON.parse(root?.dataset.coins ?? 'null'));
const countries = KeepCountriesSchema.safeParse(JSON.parse(root?.dataset.countries ?? 'null'));

if (control && save && status && coins.success && countries.success) {
  const format = createFormatters(LOCALES.numbers, LOCALES.ui);
  control.hidden = false;
  if (noScript) noScript.hidden = true;
  save.addEventListener('click', () => {
    const nowMs = Date.now();
    const now = instantFromEpochMs(nowMs);
    const timeZone = deviceTimeZone();
    const record = readRecord(sessionStorage);
    if (record.purchases.length === 0) return say(status, [fill('empty')]);
    const result = keepFile(record, coins.data, countries.data, now);
    // No purchase the file can hold: no file is written, so the none line shows and no handed line.
    if (!result.ok) return say(status, [fill('none')]);
    const name = exportFileName(BRAND.slug, 'backup', todayIn(nowMs, timeZone));
    download(`${JSON.stringify(result.value.file, null, 2)}\n`, name);
    const handed = fill('handed', {
      file: name,
      time: format.time(now, timeZone),
      date: format.instantDate(now, timeZone),
    });
    const { leftOut } = result.value;
    say(status, leftOut > 0 ? [handed, fill('left-out', { count: format.count(leftOut) })] : [handed]);
    // Once the file is handed and said, the stamp, when and the record's digest, goes under its own key for the record
    // page's Keep bar, but only when the file holds every purchase (writeKept skips it otherwise, so an earlier stamp
    // stays); the record itself is never written back.
    writeKept(sessionStorage, record, now, leftOut);
  });
}
