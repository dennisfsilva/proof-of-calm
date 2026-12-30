// What a strip's stories say of a purchase, as the app will write it: the words of the approved drawing
// (docs/design-reference/js/parts.js, `oneAloud` and `openLine`, and `wordsIn` of strip.js beside it).

export const TODAY = [2026, 12, 14] as const;

type Lang = 'en' | 'pt';

export const LABEL = {
  en: 'Your purchases, oldest first',
  pt: 'As tuas compras, da mais antiga à mais recente',
} as const;

export const EACH = 'A stripe for each purchase: wider for more money, deeper for longer held.';
export const CADA = 'Uma risca por compra: mais dinheiro, mais larga; mais tempo, mais escura.';

const LOCALE = { en: 'en-IE', pt: 'pt-PT' } as const;
const HIDDEN = { en: 'hidden', pt: 'oculto' } as const;

/** Whole months from a day to today. */
function monthsSince(date: string): number {
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number);
  return (TODAY[0] - year) * 12 + TODAY[1] - month - (day > TODAY[2] ? 1 : 0);
}

const written = (date: string, lang: Lang, parts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE[lang], { ...parts, timeZone: 'UTC' }).format(new Date(date));

const money = (cost: number, lang: Lang, cents = 2) =>
  new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: 'EUR', minimumFractionDigits: cents }).format(
    cost,
  );

/** "2 years, 11 months", "6 days", "today". */
function age(date: string, lang: Lang): string {
  const months = monthsSince(date);
  if (months === 0) {
    const days = (Date.UTC(TODAY[0], TODAY[1] - 1, TODAY[2]) - Date.parse(date)) / 86_400_000;
    if (days === 0) return lang === 'pt' ? 'hoje' : 'today';
    return `${days} ${lang === 'pt' ? 'dia' : 'day'}${days === 1 ? '' : 's'}`;
  }
  const count = (n: number, one: string, many: string) => (n === 0 ? [] : [`${n} ${n === 1 ? one : many}`]);
  const [years, rest] = [Math.floor(months / 12), months % 12];
  return lang === 'pt'
    ? [...count(years, 'ano', 'anos'), ...count(rest, 'mês', 'meses')].join(' e ')
    : [...count(years, 'year', 'years'), ...count(rest, 'month', 'months')].join(', ');
}

/** `cost` is null when nobody knows it, and then no word says so. */
function purchase(date: string, cost: number | null, coin: string, lang: Lang) {
  const day = written(date, lang, { day: 'numeric', month: 'long', year: 'numeric' });
  const bought = lang === 'pt' ? `Comprada a ${day}` : `Bought ${day}`;
  const paid = (hidden: boolean) => (cost === null ? '' : `, ${hidden ? HIDDEN[lang] : money(cost, lang)}`);
  return {
    name: (hidden: boolean) => `${coin}. ${age(date, lang)}. ${bought}${paid(hidden)}.`,
    href: `#${date}`,
    open: lang === 'pt' ? 'Abrir esta compra' : 'Open this purchase',
  };
}

/** A month's purchases as one stripe. */
export function monthOf(date: string, count: number, cost: number) {
  const month = written(date, 'en', { month: 'long', year: 'numeric' });
  return {
    name: (hidden: boolean) =>
      `${month}. ${count} purchases. ${age(date, 'en')}. ${hidden ? HIDDEN.en : money(cost, 'en')}.`,
    href: `#${date}`,
    open: `Open ${month}`,
  };
}

/** A strip's purchases, each a day, what was paid (null when nobody knows it), what a sale left of that, and the coin. */
export function held(
  purchases: readonly (readonly [date: string, cost: number | null, left?: number, coin?: string])[],
  lang: Lang = 'en',
) {
  const total = purchases.reduce((sum, [, cost, left]) => sum + (left ?? cost ?? 0), 0);
  return purchases.map(([date, cost, left, coin = 'Bitcoin']) => ({
    id: date,
    year: Number(date.slice(0, 4)),
    years: Math.floor(monthsSince(date) / 12),
    share: (left ?? cost ?? 0) / total,
    ...purchase(date, cost, coin, lang),
  }));
}

/** The same with what each stripe says: a whole amount, a day without its year when all are of this one, and the coin. */
export function said(purchases: readonly (readonly [date: string, cost: number, coin?: string])[], lang: Lang = 'en') {
  const total = purchases.reduce((sum, [, cost]) => sum + cost, 0);
  const thisYear = purchases.every(([date]) => date.startsWith(String(TODAY[0])));
  const day = (date: string) => {
    const month = written(date, lang, { month: 'long' }).slice(0, 3);
    return `${Number(date.slice(8))} ${month}${lang === 'pt' ? '.' : ''}${thisYear ? '' : ` ${date.slice(0, 4)}`}`;
  };
  return purchases.flatMap(([date, cost, coin = 'Bitcoin']) =>
    held([[date, cost, cost, coin]], lang).map((stripe) => ({
      ...stripe,
      share: cost / total,
      words: { sum: money(cost, lang, Number.isInteger(cost) ? 0 : 2), day: day(date), coin },
    })),
  );
}

const WEEK = [
  ['2026-12-08', 50],
  ['2026-12-11', 25, 'Ether'],
  ['2026-12-14', 50],
] as const;

/** Somebody's first week, as the drawing has it. */
export const NEW = { en: said(WEEK), pt: said(WEEK, 'pt') } as const;
