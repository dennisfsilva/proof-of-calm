import { abs, type CalendarDate, isPositive, isZero, type Money, monthKey, type Percent } from '@proofofcalm/core';
import type { Formatters } from '../format';
import { euros, longDay, type WorthTranslator } from './words';

/** A sentence in the order it is read; `bold` and `after` are '' where nothing is bold. */
export type Said = { readonly before: string; readonly bold: string; readonly after: string };
export type Readout = { readonly above: string; readonly worth: string; readonly below: Said };

/** How many purchases had been made, and how many of them were still held, in whole or in part. */
export type PurchaseCounts = { readonly bought: number; readonly held: number };

type Compared = {
  readonly value: Money;
  readonly difference: Money;
  /** Null when nothing was paid. */
  readonly percent: Percent | null;
};

/** Reads one of the three messages of a sentence, in which `<b>` holds how much less or more. */
function compared(
  t: WorthTranslator,
  format: Formatters,
  sentence: 'standing' | 'dayStanding',
  { difference, percent }: Compared,
  values: Readonly<Record<string, string>>,
): Said {
  const way = isZero(difference) ? 'same' : isPositive(difference) ? 'more' : 'less';
  const text = t.markup(`${sentence}.${way}`, {
    ...values,
    difference: euros(format, abs(difference)),
    percent: percent === null ? 'none' : format.percent(percent, { signed: true }),
    b: (bold) => `<b>${bold}</b>`,
  });
  const [before = '', bold = '', after = ''] = text.split(/<\/?b>/);
  return { before, bold, after };
}

/**
 * Where the record stands: a few words, the figure, one sentence. `since` is the first purchase's day, and null in the
 * record's first month. Null for a record of one purchase and for one with fewer than two left: their words come with Home, for a
 * person's own record, as those for one coin and for hidden amounts do.
 */
export function standingText(
  t: WorthTranslator,
  format: Formatters,
  record: Compared & PurchaseCounts & { readonly invested: Money; readonly since: CalendarDate | null },
): Readout | null {
  const { value, invested, bought, held, since } = record;
  if (held < 2) return null;
  return {
    above: t('standing.above'),
    worth: euros(format, value),
    below: compared(t, format, 'standing', record, {
      invested: euros(format, invested),
      sold: held < bought ? 'yes' : 'no',
      held: format.count(held),
      bought: format.count(bought),
      since: since === null ? 'none' : format.month(monthKey(since)),
    }),
  };
}

/** The end of a past day's sentence, "over 14 purchases". Null when one is left of several, or none: those words come with Home. */
export function dayTail(t: WorthTranslator, format: Formatters, { bought, held }: PurchaseCounts): string | null {
  if (held === 1 && bought === 1) return t('dayTail.one');
  if (held < 2) return null;
  return t(held < bought ? 'dayTail.held' : 'dayTail.over', { held: format.count(held) });
}

/** The same for a past day of a record that has more than one purchase by now. Null where `dayTail` is. */
export function dayStandingText(
  t: WorthTranslator,
  format: Formatters,
  day: Compared & PurchaseCounts & { readonly date: CalendarDate; readonly against: Money },
): Readout | null {
  const tail = dayTail(t, format, day);
  if (tail === null) return null;
  return {
    above: t('dayStanding.above', { day: longDay(t, format, day.date) }),
    worth: euros(format, day.value),
    below: compared(t, format, 'dayStanding', day, { invested: euros(format, day.against), tail }),
  };
}
