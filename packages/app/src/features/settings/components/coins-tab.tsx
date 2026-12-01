import { COINS, type catalogueOf, OFFERED, RETIRED } from '@proofofcalm/content';
import {
  type CalendarDate,
  type Coin,
  type CoinId,
  liveEntries,
  type Percent,
  type Plan,
  type Split,
} from '@proofofcalm/core';
import { useTranslations } from 'use-intl';
import { BRAND } from '../../../lib/brand';
import type { NumberInput } from '../../../lib/format';
import { useFormatters, useSnapshot } from '../../../lib/services';
import { CoinEditor, type CoinSplitValue, coinSplit, type SplitIssue, splitValueOf } from '../../plan';
import type { PlanEdit } from '../actions';
import { PlanTabForm, same, type TabProps, tidy } from './plan-form';

// Settings' Coins & split tab: the coin editor over the plan and the coin catalogue (docs/DOMAIN.md §6 "Edit
// the plan"). The coins and the split are one change: either one changed sends both. It offers the listed coins
// and the saved plan's own, so a coin that has left the list (ADR-0052) can be added back until Save, under a
// dated note. A coin the list does not hold under its ticker as the plan does (another CoinGecko id, or none) stays
// while the Log has live entries of that ticker, with no Remove and a note that says why: removed, its entries would
// read as the list's coin (§3.11). The retired note is only the list's own coin's, the same id and CoinGecko id.

const PATHS: ReadonlySet<unknown> = new Set(['coins', 'split']);
const ZERO = '0' as Percent;

const changed = (fields: { coins: Coin[]; split: Split }, opened: Plan): PlanEdit => {
  const unchanged =
    fields.coins.length === opened.coins.length &&
    fields.coins.every(
      (coin, at) =>
        coin.id === opened.coins[at]?.id && same(fields.split[coin.id] ?? ZERO, opened.split[coin.id] ?? ZERO),
    );
  return unchanged ? {} : fields;
};

const tidied = (value: CoinSplitValue, numberInput: NumberInput): CoinSplitValue => ({
  ...value,
  shares: Object.fromEntries(
    value.coins.map((coin) => [coin.id, tidy(value.shares[coin.id] ?? '', numberInput, 0)]),
  ) as Record<CoinId, string>,
});

export type CoinsTabProps = TabProps & {
  /** Every listed coin, the offered ones and the retired with their dates; the content's catalogue unless a test stubs it. */
  catalogue?: Pick<ReturnType<typeof catalogueOf>, 'COINS' | 'OFFERED' | 'RETIRED'>;
};

export function CoinsTab({ onImport, catalogue = { COINS, OFFERED, RETIRED } }: CoinsTabProps) {
  const t = useTranslations('settings.coins');
  const f = useFormatters();
  const entries = useSnapshot((snapshot) => snapshot.entries);
  const listed = (coin: Coin) => catalogue.COINS.find((own) => own.id === coin.id)?.geckoId === coin.geckoId;
  const logged = new Set(liveEntries(entries).map((entry) => entry.coin));
  const keptOf = (value: CoinSplitValue) =>
    new Set(value.coins.filter((coin) => logged.has(coin.id) && !listed(coin)).map((coin) => coin.id));
  const keptNote = (coin: Coin) =>
    t('kept', {
      coin: coin.name,
      ticker: coin.id,
      named: coin.name === coin.id ? 'once' : 'other',
      product: BRAND.name,
      // The share it can keep, spaced as the plan's country writes a percentage (docs/CONTENT-STYLE.md §4).
      share: f.percent(ZERO, { decimals: 0 }),
    });
  const offeredWith = (plan: Plan) => [
    ...catalogue.OFFERED,
    ...plan.coins.filter((coin) => !catalogue.OFFERED.some((offered) => offered.id === coin.id)),
  ];
  const notesOf = (value: CoinSplitValue) =>
    Object.fromEntries(
      value.coins.flatMap((coin) => {
        if (logged.has(coin.id) && !listed(coin)) return [[coin.id, keptNote(coin)]];
        const retired = listed(coin) ? catalogue.RETIRED.get(coin.id) : undefined;
        return retired === undefined
          ? []
          : [[coin.id, t('retired', { coin: coin.name, date: f.date(retired as CalendarDate) })]];
      }),
    );
  return (
    <PlanTabForm<CoinSplitValue, { coins: Coin[]; split: Split }, SplitIssue>
      onImport={onImport}
      toValue={splitValueOf}
      read={coinSplit}
      changed={changed}
      tidy={tidied}
      paths={PATHS}
      editor={({ plan, ...editor }) => (
        <CoinEditor
          catalogue={offeredWith(plan)}
          notes={notesOf(editor.value)}
          kept={keptOf(editor.value)}
          {...editor}
        />
      )}
    />
  );
}
