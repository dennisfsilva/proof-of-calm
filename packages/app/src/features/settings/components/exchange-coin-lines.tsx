import type { Coin, Plan } from '@proofofcalm/core';
import { useTranslations } from 'use-intl';

// The left-out lines of a coin the plan does not list (ADR-0052; CONTENT-STYLE §3 "Import an exchange's file"). A
// coin in the list (`OFFERED`) is named with its ticker and keeps the Coins & split remedy; a coin outside it, which
// Coins & split does not offer, has no remedy; the section names those coins once, under its list, with the rule the
// list follows, as the coin picker shows it. A ticker the plan holds as another coin than the list's (its CoinGecko
// id differs, docs/DOMAIN.md §3.13) names both coins, or the id alone when their names match, and has no remedy.

/** One line per coin, in the core's order, each with the count of its transactions, and the tickers outside the list. */
export function useCoinLines(
  coins: readonly { readonly key: string; readonly count: number }[],
  plan: Plan,
  offered: readonly Coin[],
  counted: (count: number) => { readonly count: number; readonly figure: string },
) {
  const t = useTranslations('settings.data.exchange.leftOut');
  const outside: string[] = [];
  const lines = coins.map(({ key, count }) => {
    const coin = offered.find((each) => each.id === key);
    const held = plan.coins.find((each) => each.id === key);
    if (held !== undefined) {
      const same = coin === undefined || coin.name === held.name ? 'yes' : 'no';
      const words = { ticker: key, name: held.name, listed: coin?.name ?? key, same, ...counted(count) };
      return { key: `other-coin-${key}`, text: t('other-coin', words) };
    }
    // A coin whose name is exactly its ticker (XRP, BNB, OKB) is named once; Sui keeps (SUI).
    const same = coin?.name === key ? 'yes' : 'no';
    if (coin !== undefined)
      return {
        key: `not-in-plan-${key}`,
        text: t('not-in-plan', { name: coin.name, ticker: key, same, ...counted(count) }),
      };
    outside.push(key);
    return { key: `not-in-list-${key}`, text: t('not-in-list', { ticker: key, ...counted(count) }) };
  });
  return { lines, outside };
}
