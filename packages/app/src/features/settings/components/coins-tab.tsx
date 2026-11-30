import { type catalogueOf, OFFERED, RETIRED } from '@proofofcalm/content';
import type { CalendarDate, Coin, CoinId, Percent, Plan, Split } from '@proofofcalm/core';
import { useTranslations } from 'use-intl';
import type { NumberInput } from '../../../lib/format';
import { useFormatters } from '../../../lib/services';
import { CoinEditor, type CoinSplitValue, coinSplit, type SplitIssue, splitValueOf } from '../../plan';
import type { PlanEdit } from '../actions';
import { PlanTabForm, same, type TabProps, tidy } from './plan-form';

// Settings' Coins & split tab: the coin editor over the plan and the coin catalogue (docs/DOMAIN.md §6 "Edit
// the plan"). The coins and the split are one change: either one changed sends both. It offers the listed coins
// and the saved plan's own, so a coin that has left the list (ADR-0052) can be added back until Save, under a
// dated note.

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
  /** The offered coins and the retired ones with their dates; the content's catalogue unless a test stubs it. */
  catalogue?: Pick<ReturnType<typeof catalogueOf>, 'OFFERED' | 'RETIRED'>;
};

export function CoinsTab({ onImport, catalogue = { OFFERED, RETIRED } }: CoinsTabProps) {
  const t = useTranslations('settings.coins');
  const f = useFormatters();
  const offeredWith = (plan: Plan) => [
    ...catalogue.OFFERED,
    ...plan.coins.filter((coin) => !catalogue.OFFERED.some((offered) => offered.id === coin.id)),
  ];
  const notesOf = (value: CoinSplitValue) =>
    Object.fromEntries(
      value.coins.flatMap((coin) => {
        const retired = catalogue.RETIRED.get(coin.id);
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
        <CoinEditor catalogue={offeredWith(plan)} notes={notesOf(editor.value)} {...editor} />
      )}
    />
  );
}
