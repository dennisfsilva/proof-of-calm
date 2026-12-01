// @vitest-environment jsdom

import { OFFERED } from '@proofofcalm/content';
import {
  type Coin,
  type CoinId,
  type Instant,
  type Plan,
  planExchangeImport,
  readExchangeFile,
} from '@proofofcalm/core';
import { date } from '@proofofcalm/core/testing';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../../lib/i18n';
import { ServicesProvider } from '../../../lib/services';
import { fixtureSnapshot } from '../../../lib/services/fixtures';
import { krakenLedger } from '../../../lib/services/kraken.testing';
import { createTestServices } from '../../../lib/services/testing';
import plan from '../../../messages/en/plan.json';
import settings from '../../../messages/en/settings.json';
import { previewModel } from '../model/exchange-preview';
import { exchangeContext } from '../model/import';
import { ExchangeSections } from './exchange-import-sections';

// The import preview's lines for a coin the plan does not list (ADR-0052, CONTENT-STYLE §3 "Import an exchange's
// file"): a coin in the list keeps the Coins & split remedy and is named with its ticker; a coin outside it has no
// remedy, and the list is followed once by the rule the list follows, the coin picker's own line.

afterEach(cleanup);

const CONTEXT = exchangeContext(date('2026-11-30'), '2026-11-30T10:00:00.000Z' as Instant, 'Europe/Lisbon');
const fixture = fixtureSnapshot();
const PLAN = fixture.plan as Plan;
const BCH: Coin = { id: 'BCH' as CoinId, name: 'Bitcoin Cash', geckoId: 'bitcoin-cash', decimals: 8 };

/** A Kraken ledger with one purchase of each asset and a 2-unit withdrawal of each `withdrawn` one, read and planned. */
async function mount(
  assets: readonly string[],
  offered?: readonly Coin[],
  held: Plan = PLAN,
  withdrawn: string[] = [],
) {
  const csv = krakenLedger([
    ...assets.flatMap((asset, n) => {
      const refid = `TQ9ZZZ-SYNTH-00000${n}`;
      return [
        [refid, '2026-11-30 09:00:00', 'trade', 'EUR', '-10.0000', '0.0000'],
        [refid, '2026-11-30 09:00:00', 'trade', asset, '2.0000000000', '0.0000000000'],
      ] as const;
    }),
    ...withdrawn.map(
      (asset, n) =>
        [
          `WQ9ZZZ-SYNTH-00000${n}`,
          '2026-11-30 10:00:00',
          'withdrawal',
          asset,
          '-2.0000000000',
          '0.0000000000',
        ] as const,
    ),
  ]);
  const read = readExchangeFile(csv);
  if (!read.ok) throw new Error('the synthetic ledger reads');
  const shown = planExchangeImport(
    read.value,
    { plan: held, entries: [] },
    { venue: 'Kraken', addHeld: false },
    CONTEXT,
  );
  const services = createTestServices({ snapshot: { ...fixture, entries: [] } });
  await act(() => services.start());
  render(
    <ServicesProvider services={services}>
      <I18nProvider locale="en" messages={{ settings, plan }}>
        <ExchangeSections
          model={previewModel(shown, shown)}
          plan={held}
          exchange="kraken"
          {...(offered === undefined ? {} : { offered })}
        />
      </I18nProvider>
    </ServicesProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /^Left out/u }));
  return [...screen.getByRole('list', { name: /^Left out/u }).querySelectorAll(':scope > li')] as HTMLElement[];
}

const plain = (text: string | null) => (text ?? '').replace(/[\u00a0\u202f]/gu, ' ');
const first = (item: HTMLElement | undefined) => plain(item?.firstChild?.textContent ?? null);

describe('the left-out line of a coin the plan does not list', () => {
  it('says FLOW is not in the coin list and shows the rule under the list, with no Coins & split promise', async () => {
    const [flow] = await mount(['FLOW']);
    if (flow === undefined) throw new Error('a left-out line');
    expect(plain(flow.textContent)).toBe('FLOW is not in the coin list, so 1 FLOW transaction was left out.');
    expect(within(flow).queryByRole('button')).toBeNull();
    expect(screen.getByText('Missing a coin? The list follows one rule.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show the rule' }));
    expect(screen.getByText(/Stablecoins and wrapped, bridged, or staked tokens are left out\./u)).toBeTruthy();
  });

  it('names Bitcoin Cash (BCH), in the list but not in the plan, and keeps the remedy', async () => {
    const [bch] = await mount(['BCH'], [...OFFERED, BCH]);
    expect(plain(bch?.textContent ?? null)).toBe(
      'This plan does not list Bitcoin Cash (BCH), so 1 BCH transaction was left out. If you want it in this plan, ' +
        'you can add Bitcoin Cash in Coins & split, then choose the file again.',
    );
    expect(screen.queryByRole('button', { name: 'Show the rule' })).toBeNull();
  });

  it('names a coin once only when its name is exactly its ticker', async () => {
    const sui: Coin = { id: 'SUI' as CoinId, name: 'Sui', geckoId: 'sui', decimals: 8 };
    const [xrp, suiLine] = await mount(['XRP', 'SUI'], [...OFFERED, sui]);
    expect(plain(xrp?.textContent ?? null)).toBe(
      'This plan does not list XRP, so 1 XRP transaction was left out. If you want it in this plan, ' +
        'you can add XRP in Coins & split, then choose the file again.',
    );
    expect(first(suiLine)).toMatch(/^This plan does not list Sui \(SUI\), so 1 SUI transaction was left out\./u);
  });

  it("words Kraken's own LIT as a coin outside the list, even when the list holds LIT", async () => {
    const lighter: Coin = { id: 'LIT' as CoinId, name: 'Lighter', geckoId: 'lighter', decimals: 8 };
    const [lit] = await mount(['LIT'], [...OFFERED, lighter]);
    expect(first(lit)).toBe('Kraken LIT is not in the coin list, so 1 Kraken LIT transaction was left out.');
  });

  it('names several transactions of one coin in the plural', async () => {
    const [flow] = await mount(['FLOW', 'FLOW']);
    expect(first(flow)).toBe('FLOW is not in the coin list, so 2 FLOW transactions were left out.');
  });
});

// A ticker the plan holds as another coin than the list's (docs/DOMAIN.md §3.13): the coin list's LIT is Lighter, so
// Kraken's LIGHTER rows stay out of a plan whose LIT is Litentry, and the line names both coins with no remedy.
const withLit = (lit: Coin): Plan => ({
  ...PLAN,
  coins: [...PLAN.coins, lit],
  split: { ...PLAN.split, [lit.id]: '0' } as Plan['split'],
});

describe("the left-out line of a plan coin that is not the coin list's", () => {
  it("names Litentry and the coin list's Lighter for Kraken LIGHTER rows, with no Coins & split remedy", async () => {
    const litentry: Coin = { id: 'LIT' as CoinId, name: 'Litentry', geckoId: 'litentry', decimals: 8 };
    const [lit] = await mount(['LIGHTER', 'LIGHTER'], undefined, withLit(litentry));
    if (lit === undefined) throw new Error('a left-out line');
    expect(plain(lit.textContent)).toBe(
      "This plan's LIT is Litentry, not the coin list's Lighter, so 2 LIT transactions were left out.",
    );
    expect(within(lit).queryByRole('button')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Show the rule' })).toBeNull();
  });

  it('counts a Kraken LIGHTER withdrawal in that line and asks for no move of the plan’s LIT', async () => {
    const litentry: Coin = { id: 'LIT' as CoinId, name: 'Litentry', geckoId: 'litentry', decimals: 8 };
    const items = await mount(['LIGHTER'], undefined, withLit(litentry), ['LIGHTER']);
    expect(items.map(first)).toEqual([
      "This plan's LIT is Litentry, not the coin list's Lighter, so 2 LIT transactions were left out.",
    ]);
    expect(screen.queryByText(/with no matching move in the Log/u)).toBeNull();
    expect(screen.queryByRole('button', { name: /Log coins you moved/u })).toBeNull();
  });

  it('names only the CoinGecko id when both coins carry the same name', async () => {
    const other: Coin = { id: 'LIT' as CoinId, name: 'Lighter', geckoId: 'lighter-2', decimals: 8 };
    const [lit] = await mount(['LIGHTER'], undefined, withLit(other));
    expect(first(lit)).toBe(
      "This plan's LIT has a different CoinGecko ID from the coin list's, so 1 LIT transaction was left out.",
    );
  });

  it("takes Kraken LIGHTER rows into a plan whose LIT is the coin list's Lighter", async () => {
    const lighter: Coin = { id: 'LIT' as CoinId, name: 'Lighter', geckoId: 'lighter', decimals: 3 };
    expect(await mount(['LIGHTER', 'FLOW'], undefined, withLit(lighter))).toHaveLength(1);
  });
});
