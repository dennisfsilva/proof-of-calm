// The records in the stories of the chart of value over time, worked out by the real core from purchases that nobody
// made and closes that are invented. A page gives the chart the same: a shape, and words in its own language.
import {
  addDays,
  addMonthsClamped,
  ageBands,
  type CalendarDate,
  dateParts,
  daysBetween,
  heldRecord,
  type LastCloses,
  type Price,
  type PriceHistories,
  type WorthRange,
  worthDays,
  worthDrawing,
  worthView,
} from '@proofofcalm/core';
import { anEntry, BTC, date, id, money, units } from '@proofofcalm/core/testing';
import type { WorthShape } from '../src/lib/worth-layout';
import type { WorthWords } from '../src/lib/worth-words';

const TODAY = date('2026-12-30');
const FIRST = date('2015-12-01');
/** A coin with no closes for half a year. */
const GAP = { coin: 'XLM' as typeof BTC.id, from: date('2024-06-01'), to: date('2024-11-28') };

/** What one coin cost on some days; between them it moves evenly, with small steps of every day over that,
 * which are gone at each of these days: so the highest is the one named here. */
const TURNS = [
  [FIRST, 380],
  [date('2016-12-20'), 800],
  [date('2017-06-01'), 2_100],
  [date('2017-12-17'), 14_000],
  [date('2018-12-15'), 3_000],
  [date('2020-04-01'), 6_200],
  [date('2021-04-14'), 52_000],
  [date('2021-07-20'), 27_000],
  [date('2021-11-08'), 58_000],
  [date('2022-11-21'), 16_000],
  [date('2024-03-12'), 66_000],
  [date('2024-09-06'), 49_000],
  [date('2025-10-06'), 107_000],
  [date('2026-02-05'), 60_000],
  [date('2026-08-20'), 73_000],
  [TODAY, 64_000],
] as const;

const CLOSES: ReadonlyMap<CalendarDate, number> = (() => {
  let [state, walk] = [7, 0];
  return new Map(
    TURNS.slice(1).flatMap(([to, high], index) => {
      const [from, low] = TURNS[index] ?? TURNS[0];
      const span = daysBetween(from, to);
      return Array.from({ length: span }, (_, at): [CalendarDate, number] => {
        state = (state * 48_271) % 2_147_483_647;
        walk = walk * 0.98 + (state / 2_147_483_647 - 0.5) * 0.06;
        return [
          addDays(from, at),
          low * (high / low) ** (at / span) * Math.exp(walk * Math.min(1, at / 120, (span - at) / 120)),
        ];
      });
    }),
  );
})();
const closeOn = (day: CalendarDate) => CLOSES.get(day) ?? TURNS[TURNS.length - 1]?.[1] ?? 0;

/** As a record keeps a number: "0.00000758". */
const kept = (value: number, digits: number) => String(Math.round(value * 10 ** digits) / 10 ** digits);
const priced = (close: number) => kept(close, 2) as Price;
const written = [...CLOSES].map(([day, close]): [CalendarDate, Price] => [day, priced(close)]);
const HISTORIES: PriceHistories = {
  currency: 'EUR',
  coins: { [BTC.id]: written, [GAP.coin]: written.filter(([day]) => day < GAP.from || day > GAP.to) },
};
const LAST: LastCloses = {
  currency: 'EUR',
  coins: { [BTC.id]: priced(closeOn(TODAY)), [GAP.coin]: priced(closeOn(TODAY)) },
};

type Bought = { readonly on: string; readonly paid: number; readonly isKnown?: boolean; readonly coin?: typeof BTC.id };

const entry = ({ on, paid, isKnown = true, coin = BTC.id }: Bought) => {
  const quantity = units(kept(paid / closeOn(date(on)), 8));
  const amount = isKnown ? money(kept(paid, 2)) : null;
  return anEntry({
    id: id(),
    date: date(on),
    coin,
    amount,
    units: quantity,
    slot: null,
  });
};
const each = (coin: typeof BTC.id, ...bought: readonly (readonly [on: string, paid: number])[]) =>
  bought.map(([on, paid]) => entry({ on, paid, coin }));
const monthly = (first: string, months: number, paid: (at: number) => number) =>
  Array.from({ length: months }, (_, at) => entry({ on: addMonthsClamped(date(first), at), paid: paid(at) }));

/** Two years of purchases, all of them sold together, and others from a year later on. */
const begunAgain = () => {
  const before = monthly('2021-01-10', 24, () => 100);
  const all = before.reduce((sum, one) => sum + Number(one.units), 0);
  const on = date('2023-01-10');
  const sold = { kind: 'sell' as const, date: on, slot: null, units: units(kept(all, 8)) };
  return [
    ...before,
    anEntry({ ...sold, id: id(), amount: money(kept(all * closeOn(on), 2)) }),
    ...monthly('2024-01-10', 36, () => 100),
  ];
};

const RECORDS = {
  monthly: () => monthly('2022-12-15', 49, () => 100),
  fewInFiveYears: () =>
    each(BTC.id, ['2021-11-08', 500], ['2022-06-20', 250], ['2024-03-12', 400], ['2025-10-06', 300]),
  yesterday: () => each(BTC.id, ['2026-12-29', 200]),
  today: () => each(BTC.id, ['2026-12-30', 200]),
  manyAndToday: () => [...monthly('2024-06-15', 31, () => 100), ...each(BTC.id, ['2026-12-30', 100])],
  loneToday: () => [...monthly('2024-01-03', 12, () => 100), ...each(BTC.id, ['2026-12-30', 1500])],
  lastMonth: () => each(BTC.id, ['2026-11-20', 300]),
  loss: () => each(BTC.id, ['2025-10-06', 1000]),
  manyTimes: () => each(BTC.id, ['2016-12-20', 300], ['2017-06-01', 200], ['2020-04-01', 500], ['2021-02-01', 600]),
  elevenYears: () => monthly('2015-12-15', 133, (at) => [50, 100, 25, 75][at % 4] ?? 50),
  aYearAgo: () => each(BTC.id, ['2025-08-01', 300]),
  overAStep: () => each(BTC.id, ['2024-09-06', 460.23]),
  begunAgain,
  unknownCost: () => [...each(BTC.id, ['2024-09-06', 100]), entry({ on: '2024-09-06', paid: 100, isKnown: false })],
  hole: () => each(GAP.coin, ['2023-06-01', 600], ['2025-02-01', 100]),
  large: () => each(BTC.id, ['2024-03-12', 123_456_789.01]),
  small: () => each(BTC.id, ['2024-03-12', 0.5]),
};

/** What a page gives the chart. */
export type Drawn = { readonly shape: WorthShape; readonly words: WorthWords };
export type RecordName = keyof typeof RECORDS;
type Lang = 'en' | 'pt';

const SAID = {
  en: { locale: 'en-IE', invested: 'Invested', highest: 'Highest' },
  pt: { locale: 'pt-PT', invested: 'Investido', highest: 'Máximo' },
} as const;

/** "Oct", "out". */
const monthOf = (on: CalendarDate, lang: Lang) => {
  const whole = new Intl.DateTimeFormat(SAID[lang].locale, { month: 'long', timeZone: 'UTC' }).format(new Date(on));
  return whole.slice(0, 3);
};
/** Where no day stands before it: "Out 2025". */
const alone = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** What Home gives the chart for a record: its shape in a range, and the words with it. */
export function worthOf(
  name: RecordName,
  { range = 'all', lang = 'en' }: { readonly range?: WorthRange; readonly lang?: Lang } = {},
): Drawn {
  const entries = RECORDS[name]();
  const record = heldRecord(entries, { lotScope: 'per-venue', lotRule: 'fifo' }, 'EUR');
  const first = entries.map((one) => one.date).sort()[0] ?? TODAY;
  const view = worthView(worthDays(record, HISTORIES, LAST, 'EUR', TODAY), range, first, TODAY);
  const drawing = worthDrawing(view, ageBands(record, HISTORIES, LAST, 'EUR', TODAY)(view.points), TODAY, 2);
  if (!drawing) throw new Error(`The record ${name} has no point`);

  const { locale, invested, highest } = SAID[lang];
  const euros = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const day = (on: CalendarDate) => `${dateParts(on).day} ${monthOf(on, lang)}${lang === 'pt' ? '.' : ''}`;
  const monthAndYear = (on: CalendarDate) => alone(`${monthOf(on, lang)} ${dateParts(on).year}`);
  const { kind, all, steps } = drawing.dates;
  const nameOf = (on: CalendarDate) => {
    if (kind === 'year') return String(dateParts(on).year);
    if (kind === 'day') return day(on);
    return dateParts(on).month === 1 ? monthAndYear(on) : alone(monthOf(on, lang));
  };
  const peak = drawing.highest;
  return {
    shape: drawing.shape,
    words: {
      name: invested,
      highest: peak && { at: peak.at, text: `${highest}, ${day(peak.date)} ${dateParts(peak.date).year}` },
      lines: drawing.lines.map(({ at, amount }) => ({ at, text: euros.format(Number(amount)) })),
      dates: {
        all: all.map((one) => ({ day: one.day, place: one.place, text: nameOf(one.date) })),
        steps,
        ...(range === 'all' && { start: monthAndYear(view.from) }),
      },
    },
  };
}

export const dateOf = ({ points, to }: WorthShape, index: number) => addDays(TODAY, (points[index]?.day ?? to) - to);
/** The points are parts of the axis, so a line of the grid says how many euros one of them is. */
export const sayIn = ({ shape, words }: Drawn) => {
  const [line] = words.lines;
  const euros = line ? Number(line.text.replace(/\D/g, '')) / line.at : 1;
  return (index: number, hidden: boolean) =>
    `${dateOf(shape, index)}. Worth ${hidden ? 'hidden' : `€${Math.round((shape.points[index]?.value ?? 0) * euros)}`}.`;
};

/** One point less near the start, as when the record gets longer and its points stand further apart. */
export function thinned({ shape, words }: Drawn): Drawn {
  const without = <T>(all: readonly T[]) => all.filter((_, at) => at !== 5);
  return {
    shape: {
      ...shape,
      points: without(shape.points),
      bands: shape.bands.map((band) => ({ ...band, values: without(band.values) })),
    },
    words: { ...words, highest: null },
  };
}
