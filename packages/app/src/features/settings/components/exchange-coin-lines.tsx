import type { Coin } from '@proofofcalm/core';
import { useTranslations } from 'use-intl';
import { CoinRule } from '../../learn';

// The left-out lines of a coin the plan does not list (ADR-0052; CONTENT-STYLE §3 "Import an exchange's file"). A
// coin in the list (`OFFERED`) is named with its ticker and keeps the Coins & split remedy; a coin outside it, which
// Coins & split does not offer, has no remedy and is followed by the rule the list follows, as the coin picker shows it.

/** One line per coin, in the core's order, each with the count of its transactions. */
export function useCoinLines(
  coins: readonly { readonly key: string; readonly count: number }[],
  offered: readonly Coin[],
  counted: (count: number) => { readonly count: number; readonly figure: string },
) {
  const t = useTranslations('settings.data.exchange.leftOut');
  return coins.map(({ key, count }) => {
    const coin = offered.find((each) => each.id === key);
    // A coin whose name is its ticker, ignoring case (XRP, BNB, NEAR), is named once.
    const same = coin?.name.toLowerCase() === key.toLowerCase() ? 'yes' : 'no';
    if (coin !== undefined)
      return {
        key: `not-in-plan-${key}`,
        text: t('not-in-plan', { name: coin.name, ticker: key, same, ...counted(count) }),
      };
    const text = t('not-in-list', { ticker: key, ...counted(count) });
    return { key: `not-in-list-${key}`, text, after: <CoinRule query={key} /> };
  });
}
