import { createFormatters } from '@proofofcalm/app/lib/format';
import { localesFor } from '@proofofcalm/app/lib/i18n';
import { stripeText } from '@proofofcalm/app/lib/worth';
import { addMonthsClamped, type CalendarDate, daysBetween, type Money, round, type Stripe } from '@proofofcalm/core';
import type { StripeWords } from '@proofofcalm/ui/lib/strip-words';
import type { ReactNode } from 'react';
import { appTranslator } from '../../../lib/app-messages';
import type { PageLanguage } from '../../../lib/site/pages';
import type { SaidKind } from '../islands/readout';
import { longDate } from '../long-date';
import { whole } from '../page';

// What a strip's page holds for its script (islands/landing-strips.ts): its purchases, the app's sentences for one of
// them, and the room those sentences take over the strip, so that nothing under them moves.

/** Each coin's place here is its number in the data. */
const COINS = ['BTC', 'ETH'];
/** The first purchase's days are counted from it. */
const START = '1970-01-01' as CalendarDate;

/** What a stripe's sentence has places for. The day breaks between its words, since its box keeps it on a line that holds it. */
type Fill = Readonly<Record<string, string>>;
export type StripeFill = Readonly<Record<'coin' | 'age' | 'day' | 'paid', string>>;

export const cents = (amount: Money): number => {
  const [euros = '', rest = ''] = round(amount, 2, 'half-even').split('.');
  return Number(euros + rest.padEnd(2, '0'));
};

function wordsFor(language: PageLanguage) {
  const locales = localesFor(language, null);
  return { t: appTranslator('worth', language), format: createFormatters(locales.numbers, locales.ui), locales };
}

/** The same four words that the script puts into a sentence. Made once for a strip: Intl's parts are slow to build. */
export function stripeFills(language: PageLanguage) {
  const { t, format } = wordsFor(language);
  const dayOf = longDate(language);
  return (stripe: Stripe, today: CalendarDate): StripeFill => {
    const { coin, date, paid, purchases } = stripe;
    if (coin === null || paid === null || purchases.length > 1)
      throw new Error(`the sample's stripe of ${date} is not one purchase with a cost`);
    return {
      coin: t('coin', { coin, ticker: coin }),
      age: stripeText(t, format, stripe, today).age,
      day: dayOf(date).replaceAll('\u00a0', ' '),
      paid: format.money(paid, 'EUR'),
    };
  };
}

/** A text with names in braces, each a place for the script, with its words if given. */
export const places = (text: string, fill?: Fill): ReactNode =>
  text.split(/\{(\w+)\}/).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : (
      <span key={part} data-fill={part}>
        {fill?.[part]}
      </span>
    ),
  );

/** The same, where the day, and what was paid with the word before it, stay on one line while a line holds them. */
export const sentence = (text: string, fill?: StripeFill): ReactNode =>
  text
    .split(/(\S*\{day\}\S*|\S+ \{paid\}\S*)/)
    .map((part, index) => (index % 2 === 0 ? places(part, fill) : <span key={part}>{whole(places(part, fill))}</span>));

/** The three lines over a sample's strip while somebody reads a stripe of it. */
function lines(language: PageLanguage, when: 'purchase' | 'today', fill?: StripeFill) {
  const { t } = wordsFor(language);
  return {
    name: places(t(`${when}.name`, { coin: '{coin}' }), fill),
    age: places('{age}', fill),
    bought: sentence(t(`${when}.bought`, { day: '{day}', paid: '{paid}' }), fill),
  };
}

export const SaidLines = ({ language, fill }: { language: PageLanguage; fill: StripeFill }) => {
  const { name, age, bought } = lines(language, 'purchase', fill);
  return (
    <>
      <div data-line="name" className="text-lead leading-6.5">
        {name}
      </div>
      {/* As high as the figure it stands in for, and as large as its letters leave it on one line: 19 at the most. */}
      <div
        data-line="age"
        className="-ml-[0.03em] whitespace-nowrap font-serif font-strong text-[length:min(2.625rem,18cqi,182cqi/var(--letters,19))] lining-nums leading-[calc(min(var(--type-figure),19.6cqi)*var(--type-figure-leading))] tracking-[-0.024em] min-[56.25rem]:text-[length:min(3.75rem,18cqi,182cqi/var(--letters,19))]"
      >
        {age}
      </div>
      <div
        data-line="bought"
        className="wrap-break-word font-serif text-[length:1.125rem] lining-nums leading-7 tracking-[-0.012em]"
      >
        {bought}
      </div>
    </>
  );
};

type StripDataProps = {
  /** Each is one purchase with a cost. */
  stripes: readonly Stripe[];
  /** The one day of a sample; null for the page's own, which the script knows. */
  today: CalendarDate | null;
  language: PageLanguage;
  /** The id of the stripe that always stands taller. */
  raised?: string | undefined;
  /** What the stripes say in the picture itself, while they are few. */
  words?: readonly (StripeWords | undefined)[];
};

/** Stands right after its strip and shows nothing. An attribute and no script block, so the page keeps its one script. */
export function StripData({ stripes, today, language, raised, words }: StripDataProps) {
  const { t, locales } = wordsFor(language);
  const rows = stripes.map(({ coin, date, paid, cost }, index) => {
    const at = COINS.indexOf(coin ?? '');
    if (at === -1 || paid === null) throw new Error(`the script has no words for the stripe of ${date}`);
    return [daysBetween(stripes[index - 1]?.date ?? START, date), at, cents(paid), cents(cost)];
  });
  const resting = stripes.findIndex(({ id }) => id === raised);
  return (
    <template
      data-strip={JSON.stringify(rows)}
      data-locale={locales.ui}
      data-today={today ?? undefined}
      data-raised={resting === -1 ? undefined : resting}
      data-words={words && JSON.stringify(words)}
    >
      {COINS.map((coin) => (
        <span key={coin} data-coin="">
          {t('coin', { coin, ticker: coin })}
        </span>
      ))}
      {(['purchase', 'today'] as const).map((when) => {
        const each: Record<string, ReactNode> = lines(language, when);
        return (
          <div key={when} data-say={when}>
            {t('aloud', { name: '{name}', age: '{age}', bought: '{bought}' })
              .split(/\{(\w+)\}/)
              .map((part, index) =>
                index % 2 === 0 ? (
                  part
                ) : (
                  <span key={part} data-line={part}>
                    {each[part]}
                  </span>
                ),
              )}
          </div>
        );
      })}
    </template>
  );
}

/** Letter widths in hundredths of the text's size, near enough to tell which of two words is wider. */
const NARROW = { width: 29, letters: new Set(" \u00a0.,'’1ijlIftr") };
const WIDE = { width: 84, letters: new Set('mwMW€') };
const widthOf = (text: string): number =>
  [...text].reduce((sum, letter) => sum + ([NARROW, WIDE].find(({ letters }) => letters.has(letter))?.width ?? 55), 0);

/**
 * The words whose room holds every other's: each but those that another is as wide as in every place. A sentence of wider
 * words never breaks into fewer lines, so what is left out needs no more; the widest sentence alone does not hold them all.
 */
export function widestFills<Of extends Fill>(fills: readonly Of[]): readonly Of[] {
  const sizes = fills.map((fill) => Object.values(fill).map(widthOf));
  return fills.filter((_, index) => {
    const size = sizes[index] ?? [];
    return !sizes.some((other, at) => {
      const wider = size.map((width, place) => (other[place] ?? 0) - width);
      // Of several that are as wide as each other the first stays.
      return at !== index && wider.every((by) => by >= 0) && (at < index || wider.some((by) => by > 0));
    });
  });
}

/**
 * What the stripes say on `today` and in the twelve months after it, for a page that is read long after its build. An age
 * changes once a month, so a day in each month finds every one.
 */
export function yearOfFills(stripes: readonly Stripe[], today: CalendarDate, language: PageLanguage) {
  const fill = stripeFills(language);
  const days = Array.from({ length: 13 }, (_, month) => addMonthsClamped(today, month));
  return stripes.flatMap((stripe) => days.map((day) => fill(stripe, day)));
}

type ReadoutProps = {
  /** The text while nobody reads a picture under it. */
  rest: ReactNode;
  /** What stands in its place meanwhile, by picture: the script fills the first of each, and all of them keep the room. */
  said: { readonly [Kind in SaidKind]?: readonly ReactNode[] };
};

/** All in one cell, so a readout is as tall as its tallest text from the start. */
export function Readout({ rest, said }: ReadoutProps) {
  const unseen = 'invisible col-start-1 row-start-1 noscript:hidden print:hidden';
  return (
    <div data-readout="" className="grid grid-cols-[100%] print:min-h-0!">
      <div data-rest="" className="col-start-1 row-start-1 print:visible">
        {rest}
      </div>
      {Object.entries(said).map(([kind, [first]]) => (
        <div key={kind} data-said={kind} className={unseen}>
          {first}
        </div>
      ))}
      {Object.values(said).map((texts) =>
        texts.map((text, index) => (
          <div key={index} aria-hidden="true" className={unseen}>
            {text}
          </div>
        )),
      )}
    </div>
  );
}
