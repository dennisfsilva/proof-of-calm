// The header lines of the French and Dutch tax-year files once their value cells fill from the reference closes
// (docs/DOMAIN.md §3.13): what each value is and the close's date, the credit of the coin-days the values use
// (packages/data/DATA-LICENSE.md, Credit), the coins whose closes are Kraken's US dollar closes converted to euros, the
// conversion when the plan pays outside the euro, and after the format line, why some cells are empty: not every
// close or rate could be read, or no close of a coin's date was available (never published, not read, or with no
// rate to convert it).
import {
  type CalendarDate,
  type CoinId,
  isPositive,
  type SnapshotValue,
  type TaxYearCessions,
  type TaxYearSnapshot,
} from '@proofofcalm/core';
import type { useTranslations } from 'use-intl';
import { creditOn, type FileCloses, usdCoinsOn } from '../../lib/closes/file-closes';

/** The header's words, `settings.data.taxYear.file`. */
export type FileWords = ReturnType<typeof useTranslations<'settings.data.taxYear.file'>>;

/**
 * The line naming the coins, by ticker, whose used closes are Kraken's US dollar closes converted to euros at the
 * ECB's rate (`closes.usdLine`, `from: 'USD'` in the dataset); `fromEuros` when the line on a conversion out of euros
 * follows it, which says how a weekend reads, so this line leaves its own sentence on that out.
 */
export type UsdLine = (coins: readonly CoinId[], fromEuros: boolean) => string;

/**
 * The lines a file's values add: `values` take the place of the line that said the cells stay empty, `notes` follow
 * the format line.
 */
export type ValueLines = { readonly values: readonly string[]; readonly notes: readonly string[] };

type CoinDays = Map<CoinId, Set<CalendarDate>>;

function add(days: CoinDays, coin: CoinId, date: CalendarDate): void {
  const dates = days.get(coin) ?? new Set<CalendarDate>();
  days.set(coin, dates.add(date));
}

/** The credit and conversion lines after the value line, and the notes on empty cells, coins in `order`. */
function lines(
  value: string,
  closes: FileCloses,
  used: CoinDays,
  missing: CoinDays,
  order: readonly CoinId[],
  t: FileWords,
  usdLine: UsdLine,
): ValueLines {
  const credit = creditOn(closes.datasets, used);
  const usd = usdCoinsOn(closes.datasets, used);
  const fx = closes.converted || usd.length > 0 ? 'ecb' : 'none';
  const { currency } = closes.histories;
  // A plan outside the euro reads the rates too, and failed rates drop every close, so its line names them.
  const converted = currency === 'EUR' ? 'no' : 'yes';
  const fxLine = credit !== null && closes.converted;
  const coins = order.filter((coin, index) => missing.has(coin) && order.indexOf(coin) === index);
  return {
    values: [
      value,
      ...(credit === null ? [] : [t('credit', { sources: credit, fx })]),
      ...(usd.length > 0 ? [usdLine(usd, fxLine)] : []),
      ...(fxLine ? [t('fxLine', { currency })] : []),
    ],
    notes: [
      ...(closes.unavailable ? [t('closesUnavailable', { converted })] : []),
      ...coins.map((coin) => t('noClose', { coin, dates: [...(missing.get(coin) ?? [])].sort().join(', ') })),
    ],
  };
}

/** France: each other coin's holding valued at the close dated the sale day, or left empty without one. */
export function cessionValueLines(
  file: TaxYearCessions,
  closes: FileCloses,
  t: FileWords,
  usdLine: UsdLine,
): ValueLines {
  const used: CoinDays = new Map();
  const missing: CoinDays = new Map();
  for (const sale of file.cessions) {
    for (const holding of sale.holdings) {
      if (holding.source === 'close') add(used, holding.coin, sale.date);
      if (holding.source === null) add(missing, holding.coin, sale.date);
    }
  }
  return lines(t('cessionValues'), closes, used, missing, file.missing, t, usdLine);
}

/** The Netherlands: the units at the eve's close and, once the year has ended, at the close of its last day. */
export function snapshotValueLines(
  file: TaxYearSnapshot,
  closes: FileCloses,
  t: FileWords,
  usdLine: UsdLine,
): ValueLines {
  const used: CoinDays = new Map();
  const missing: CoinDays = new Map();
  const values = [file.opening, file.closing].filter((each): each is SnapshotValue => each !== null);
  for (const { date, coins, missing: unvalued } of values) {
    for (const coin of coins) if (coin.value !== null && isPositive(coin.units)) add(used, coin.coin, date);
    for (const coin of unvalued) add(missing, coin, date);
  }
  const columns = { opening: file.reference.slice(5), closing: file.span.to.slice(5) };
  const ongoing = file.ongoing ? 'yes' : 'no';
  const value = t('snapshotCloses', { ...columns, eve: file.opening.date, to: file.span.to, ongoing });
  return lines(
    value,
    closes,
    used,
    missing,
    file.rows.map((row) => row.coin),
    t,
    usdLine,
  );
}
