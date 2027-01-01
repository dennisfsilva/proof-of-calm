import { type Age, addDays, ageOn, type CalendarDate, dateParts, epochDay, parseCalendarDate } from '@proofofcalm/core';
import { scriptStrip } from '@proofofcalm/ui/lib/script-strip';
import { euros } from './day-standing';
import type { CountTo } from './landing-today';
import { fillPlaces, startReadout } from './readout';

// The strips of the landing page (docs/UX.md §3 and §10): drawn again at their real width, and read by a finger, a mouse
// or the keys. The purchases and the sentences are the page's own (landing/strip-data.tsx).

const NO_BREAK_SPACE = String.fromCharCode(0xa0);

/** What a page's template says of a strip, on the strip's own day or else on `page`, the page's. */
export function readStripData(data: HTMLTemplateElement, page: CalendarDate, say: (age: Age) => string) {
  const { strip = '[]', locale, raised = null, words = '[]' } = data.dataset;
  const today = parseCalendarDate(data.dataset.today ?? '') ?? page;
  const faces = JSON.parse(words);
  const coins = [...data.content.querySelectorAll('[data-coin]')].map(({ textContent }) => textContent ?? '');
  const days = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });

  let date = '1970-01-01' as CalendarDate;
  const purchases = (JSON.parse(strip) as [number, number, number, number][]).map(([after, coin, paid, cost]) => {
    date = addDays(date, after);
    return { date, coin, paid, cost, age: ageOn(date, today) };
  });
  const all = purchases.reduce((sum, { cost }) => sum + cost, 0);
  const stripes = purchases.map(({ date, age: { years }, cost }, index) => ({
    id: String(index),
    year: dateParts(date).year,
    years,
    share: cost / all,
    words: faces[index] ?? undefined,
  }));

  /** The words of one stripe, each for its place in a sentence. */
  const fill = (index: number): Record<string, string> => {
    const { coin, age, date, paid } = purchases[index] ?? {};
    if (!age || !date || coin === undefined || paid === undefined) throw new Error(`the strip has no stripe ${index}`);
    return {
      coin: coins[coin] ?? '',
      age: say(age),
      day: days.format(new Date(date)).replaceAll(' ', NO_BREAK_SPACE),
      paid: money.format(euros(paid)),
    };
  };

  /** The sentence of one stripe with its words: the page's own element, filled anew for each. */
  const sentence = (index: number): Element => {
    const when = purchases[index]?.age.total === 0 ? 'today' : 'purchase';
    const words = data.content.querySelector(`[data-say="${when}"]`);
    if (!words) throw new Error(`the page has no sentence for a stripe: ${when}`);
    fillPlaces(words, fill(index));
    return words;
  };

  /** How many had been bought by a day, counted from 1970: the strip's own order is that of the days. */
  const boughtBy = (day: number) => purchases.filter(({ date }) => epochDay(date) <= day).length;

  return { raised, stripes, fill, say: sentence, boughtBy };
}

function startStrip(data: HTMLTemplateElement, page: CalendarDate, say: (age: Age) => string): CountTo {
  const root = data.previousElementSibling as HTMLElement | null;
  const place = data.parentElement?.querySelector<HTMLElement>('[data-readout]');
  if (!root || !place) throw new Error('the page has no strip for its data');
  let drawn: ReturnType<typeof scriptStrip> | undefined;
  let boughtBy = (_day: number) => 0;
  // A day read on the sample's chart veils what had not been bought by then.
  const readout = startReadout(
    place,
    'stripe',
    () => drawn?.rest(),
    (day) => drawn?.veil(day === null ? null : boughtBy(day)),
  );
  const count: CountTo = (today) => {
    const read = readStripData(data, today, say);
    // Puts a stripe that is being read to rest: what it says was true on the day before.
    drawn?.destroy();
    // A sample's names are on its own day already; the others age with the reader's.
    if (!data.dataset.today)
      root.querySelectorAll('li > *').forEach((name, index) => {
        const { textContent } = read.say(index);
        if (name.textContent !== textContent) name.textContent = textContent;
      });
    boughtBy = read.boughtBy;
    drawn = scriptStrip(root, {
      stripes: read.stripes,
      raised: read.raised,
      bare: root.querySelector('[data-slot="strip-years"]') === null,
      show(index) {
        if (index === null) return readout(null);
        const fill = read.fill(index);
        // Shown, the day may break between its words: its box keeps it on a line that holds it.
        readout({
          sentence: read.say(index),
          fill: { ...fill, day: fill.day?.replaceAll(NO_BREAK_SPACE, ' ') ?? '' },
        });
      },
    });
  };
  count(page);
  return count;
}

/** Starts the first strip, which is on the page's day, and each sample, on its own day for good, in a task after it. */
export function startStrips(today: CalendarDate, say: (age: Age) => string): CountTo {
  const [first, ...samples] = document.querySelectorAll<HTMLTemplateElement>('template[data-strip]');
  const count = first && startStrip(first, today, say);
  for (const sample of samples) setTimeout(() => startStrip(sample, today, say));
  // A press anywhere else puts a strip to rest (docs/UX.md §10), and so does another sample, and a sheet of paper. The
  // field for one date, which changes at every digit, does not.
  const rest = () => document.dispatchEvent(new Event('pointerdown'));
  for (const choice of document.querySelectorAll('input[name="sample"]')) choice.addEventListener('change', rest);
  window.addEventListener('beforeprint', rest);
  return (day) => count?.(day);
}
