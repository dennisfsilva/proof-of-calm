// The record page's Keep bar (docs/DOMAIN.md §3.11, the kept stamp), bundled into the record island like
// record-chart.ts: under the credit line, it shows the state `keepState` reads from the tab's record, never kept, kept
// and unchanged since, or changed since, from the prerendered bar's templates (page.tsx). The time and the date the
// keep page handed the file are written through the one formatting layer in the device's zone, with textContent only.
// It writes no storage; the keep page's island writes the stamp. No style attribute is ever set.
import { type createFormatters, keepState, type PageRecord } from '@proofofcalm/app/features/record/site/island';

export type KeepBarDeps = { format: ReturnType<typeof createFormatters>; timeZone: string };

/** The bar's drawer: shows the state of `record`, its templates kept for the next draw. */
export function keepBar(bar: HTMLElement, { format, timeZone }: KeepBarDeps): (record: PageRecord) => void {
  return (record) => {
    const state = keepState(record);
    bar.hidden = state.kind === 'hidden';
    const template = bar.querySelector<HTMLTemplateElement>(`:scope > template[data-keep="${state.kind}"]`);
    const shown = template === null ? [] : [template.content.cloneNode(true)];
    if (state.kind === 'current') {
      const filled = shown[0] as DocumentFragment | undefined;
      const slots = { time: format.time(state.at, timeZone), date: format.instantDate(state.at, timeZone) };
      for (const time of filled?.querySelectorAll<HTMLTimeElement>('time[data-slot]') ?? []) {
        time.dateTime = state.at;
        time.textContent = slots[time.dataset.slot as keyof typeof slots] ?? '';
      }
    }
    bar.replaceChildren(...bar.querySelectorAll(':scope > template'), ...shown);
  };
}
