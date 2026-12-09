// The record page's "Read a file" (docs/DOMAIN.md §3.11, the record page's file read), bundled into the record island
// like record-chart.ts. The exchange readers and the ZIP reader are the island's lazy chunk, loaded on the first read
// (ADR-0045 Deviations of 2026-12-09, the split build), so the page's first script carries none of them. The file is
// read on the device; every word shown is a template of the prerendered file part (file-part.tsx), filled through
// textContent, so no text of the file can become markup. No style attribute is ever set.
import type { FileProblem, PageFileRead } from '@proofofcalm/app/features/record/site/file';
import {
  type createFormatters,
  PAGE_FILE_MAX_BYTES,
  type PageRecord,
  writeRecord,
} from '@proofofcalm/app/features/record/site/island';
import type { CalendarDate } from '@proofofcalm/core';

export type RecordFileDeps = {
  getRecord: () => PageRecord;
  setRecord: (record: PageRecord) => void;
  /** Draws the record again: its lines, its status and its long view, which loads the closes of its coins. */
  render: () => void;
  format: ReturnType<typeof createFormatters>;
  fill: (template: HTMLTemplateElement | null, slots: Record<string, string>) => HTMLElement;
  place: (holder: HTMLElement, ...filled: (Node | null)[]) => void;
  today: CalendarDate;
  timeZone: string;
  /** The tickers the page lists. */
  listed: ReadonlySet<string>;
};

/** The row numbers a group names before "<n> more". */
const SHOWN_ROWS = 10;
const MB = 1_000_000;

export function recordFile(form: HTMLFormElement, deps: RecordFileDeps): void {
  const part = form.querySelector<HTMLElement>('#record-file');
  const input = form.querySelector<HTMLInputElement>('#record-file-input');
  const result = form.querySelector<HTMLElement>('#record-file-result');
  const left = form.querySelector<HTMLDetailsElement>('#record-file-left');
  const other = form.querySelector<HTMLElement>('#record-file-other');
  const summary = left?.querySelector<HTMLElement>('summary');
  const items = left?.querySelector<HTMLUListElement>('ul');
  const sales = left?.querySelector<HTMLElement>('[data-sales-note]');
  if (!part || !input || !result || !left || !other || !summary || !items || !sales) return;
  const { fill, place } = deps;
  const template = (root: ParentNode, selector: string) => root.querySelector<HTMLTemplateElement>(selector);
  const words = (root: ParentNode, selector: string) => template(root, selector)?.content.textContent ?? '';
  const say = (selector: string, slots: Record<string, string> = {}) =>
    place(result, fill(template(result, selector), slots));
  const refuse = (code: FileProblem, slots: Record<string, string> = {}) =>
    say(`template[data-file-problem="${code}"]`, slots);

  /** The rows left out, by group: the first ten row numbers of each, then how many more. */
  const leaveOut = (read: PageFileRead) => {
    left.hidden = read.leftOutRows === 0;
    place(summary, fill(template(left, 'template[data-left-count]'), { count: deps.format.count(read.leftOutRows) }));
    items.replaceChildren(
      ...read.leftOut.map(({ group, lines }) => {
        const rows = lines.slice(0, SHOWN_ROWS).map(String);
        if (lines.length > SHOWN_ROWS)
          rows.push(
            fill(template(left, 'template[data-left-more]'), { count: deps.format.count(lines.length - SHOWN_ROWS) })
              .textContent,
          );
        const item = document.createElement('li');
        item.append(
          fill(template(left, `template[data-left-item="${lines.length === 1 ? 'one' : 'other'}"]`), {
            label: words(left, `template[data-left-group="${group}"]`),
            lines: deps.format.list(rows),
          }),
        );
        return item;
      }),
    );
    sales.hidden = !read.leftOut.some((item) => item.group === 'sales');
  };

  /** Writes the read's record down, then says what it added, what it left out and what else the file holds. */
  const show = (read: PageFileRead) => {
    writeRecord(sessionStorage, read.record);
    deps.setRecord(read.record);
    deps.render();
    const exchange = words(result, `template[data-exchange="${read.exchange}"]`);
    const counts = { exchange, added: deps.format.count(read.added), already: deps.format.count(read.already) };
    place(
      result,
      fill(template(result, 'template[data-file-summary]'), counts),
      read.added > 0 ? fill(template(result, 'template[data-file-zone]'), { zone: deps.timeZone }) : null,
    );
    leaveOut(read);
    other.hidden = read.otherBuys === 0;
    const count = other.querySelector<HTMLElement>('[data-slot="count"]');
    if (count) count.textContent = deps.format.count(read.otherBuys);
  };

  part.hidden = false;
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (file === undefined) return;
    left.hidden = true;
    other.hidden = true;
    const max = deps.format.count(PAGE_FILE_MAX_BYTES / MB);
    try {
      if (file.size > PAGE_FILE_MAX_BYTES) return refuse('too-large', { max });
      say('template[data-file-reading]');
      const { readFileText, readPageFile } = await import('@proofofcalm/app/features/record/site/file');
      const text = await readFileText(file, PAGE_FILE_MAX_BYTES);
      if (!text.ok) return refuse(text.error.code, { max });
      const { listed, today, timeZone } = deps;
      const read = readPageFile(text.value, { listed, record: deps.getRecord(), timeZone, today });
      if (read.ok) return show(read.value);
      const { error } = read;
      refuse(
        error.code,
        error.code === 'too-many' ? { count: deps.format.count(error.count), max: deps.format.count(error.max) } : {},
      );
    } catch {
      // A chunk that did not load, a file the device could not read, a full storage: the record stays as it was.
      refuse('failed');
    } finally {
      input.value = '';
    }
  });
}
