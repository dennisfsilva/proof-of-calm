// @vitest-environment jsdom
import { COINS, catalogueOf } from '@proofofcalm/content';
import type { CalendarDate, Money, Plan } from '@proofofcalm/core';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../../lib/i18n';
import { NavigationProvider } from '../../../lib/navigation';
import type { Snapshot } from '../../../lib/ports';
import { type Services, ServicesProvider } from '../../../lib/services';
import { fixtureSnapshot } from '../../../lib/services/fixtures';
import { createTestServices } from '../../../lib/services/testing';
import errors from '../../../messages/en/errors.json';
import plan from '../../../messages/en/plan.json';
import settings from '../../../messages/en/settings.json';
import today from '../../../messages/en/today.json';
import { CoinsTab, type CoinsTabProps } from './coins-tab';

// Settings' Coins & split tab (docs/DOMAIN.md §6 "Edit the plan"): the coin editor over the catalogue, each
// share tidied on blur (ADR-0034); a save sends the coins and the split together onto the plan as stored
// then, and a refused one shows its issues and moves the focus to the first invalid share.

afterEach(cleanup);

async function mount(
  snapshot: Snapshot = fixtureSnapshot(),
  catalogue?: CoinsTabProps['catalogue'],
): Promise<Services> {
  const services = createTestServices({ snapshot });
  await services.start();
  render(
    <NavigationProvider location="memory" initialPath="/settings">
      <ServicesProvider services={services}>
        <I18nProvider messages={{ settings, plan, errors, today }}>
          <CoinsTab {...(catalogue === undefined ? {} : { catalogue })} />
        </I18nProvider>
      </ServicesProvider>
    </NavigationProvider>,
  );
  return services;
}

const share = (coin: string) => screen.getByLabelText<HTMLInputElement>(`${coin} share (%)`);
const type = (coin: string, text: string) => fireEvent.change(share(coin), { target: { value: text } });
const find = (text: string) =>
  fireEvent.change(screen.getByRole('searchbox', { name: 'Find a coin' }), { target: { value: text } });
const stored = (services: Services) => services.domain.store.getState().snapshot.plan as Plan;
const save = () => act(async () => fireEvent.click(screen.getByRole('button', { name: 'Save changes' })));

/** The catalogue with Ethereum, a coin of the fixture plan, retired on 1 January 2027 (ADR-0052). */
const ethereumRetired = catalogueOf(
  COINS.map((coin) => (coin.id === 'ETH' ? { ...coin, retired: '2027-01-01' as CalendarDate } : coin)),
);
const ETHEREUM_LEFT =
  'Ethereum left the list on 1 Jan 2027. Your plan keeps it, with its prices. Once you remove it and save, you cannot add it again.';

describe('CoinsTab', () => {
  it('keeps a retired coin of the saved plan addable until Save, under its dated note', async () => {
    await mount(fixtureSnapshot(), ethereumRetired);
    expect(screen.getByText(ETHEREUM_LEFT)).toBeDefined();
    expect(screen.queryByText(/^Bitcoin left the list/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Ethereum' }));
    expect(screen.queryByText(ETHEREUM_LEFT)).toBeNull();
    find('eth');
    fireEvent.click(screen.getByRole('button', { name: 'Add Ethereum (ETH)' }));
    expect(share('Ethereum').value).toBe('');
    expect(screen.getByText(ETHEREUM_LEFT)).toBeDefined();
  });

  it('offers no retired coin that the saved plan does not hold', async () => {
    const hype = catalogueOf(
      COINS.map((coin) => (coin.id === 'HYPE' ? { ...coin, retired: '2027-01-01' as CalendarDate } : coin)),
    );
    await mount(fixtureSnapshot(), hype);
    find('hyp');
    expect(screen.queryByRole('button', { name: 'Add Hyperliquid (HYPE)' })).toBeNull();
  });

  it("shows the plan's coins and shares, and the catalogue's other coins to add", async () => {
    await mount();
    expect(share('Bitcoin').value).toBe('70');
    expect(share('Ethereum').value).toBe('30');
    find('sol');
    expect(screen.getByRole('button', { name: 'Add Solana (SOL)' })).toBeDefined();
    find('bit');
    expect(screen.queryByRole('button', { name: 'Add Bitcoin (BTC)' })).toBeNull();
    expect(screen.getByText('Bitcoin (BTC) is in your plan.')).toBeDefined();
  });

  it('tidies a readable share on blur', async () => {
    await mount();
    type('Bitcoin', '70.50');
    fireEvent.blur(share('Bitcoin'));
    expect(share('Bitcoin').value).toBe('70,5');
  });

  it('adds a coin, sets the split and saves both', async () => {
    const services = await mount();
    find('sol');
    fireEvent.click(screen.getByRole('button', { name: 'Add Solana (SOL)' }));
    type('Bitcoin', '50');
    type('Solana', '20');
    await save();
    expect(stored(services).coins.map((coin) => coin.id)).toEqual(['BTC', 'ETH', 'SOL']);
    expect(stored(services).split).toEqual({ BTC: '50', ETH: '30', SOL: '20' });
    services.dispose();
  });

  it('refuses shares off 100 with the message on the split and the focus on the first share', async () => {
    const services = await mount();
    const before = stored(services);
    type('Ethereum', '20');
    await save();
    expect(screen.getByText('Make the shares add up to 100 %.')).toBeDefined();
    expect(document.activeElement).toBe(share('Bitcoin'));
    expect(stored(services)).toBe(before);
    services.dispose();
  });

  it('keeps what another tab changed meanwhile: the amounts are not sent with the split', async () => {
    const services = await mount();
    await act(() =>
      services.domain.write(({ plan }) => ({ plan: { ...(plan as Plan), monthlyAmount: '300' as Money } })),
    );
    type('Bitcoin', '60');
    type('Ethereum', '40');
    await save();
    expect(stored(services).monthlyAmount).toBe('300');
    expect(stored(services).split).toEqual({ BTC: '60', ETH: '40' });
    services.dispose();
  });

  it('refuses a save over a coin another tab added meanwhile, says so, and shows the plan as it is', async () => {
    const services = await mount();
    const sol = { id: 'SOL' as Plan['coins'][number]['id'], name: 'Solana', geckoId: 'solana', decimals: 4 };
    const added = { BTC: '50', ETH: '30', SOL: '20' } as Plan['split'];
    await act(() =>
      services.domain.write(({ plan }) => ({
        plan: { ...(plan as Plan), coins: [...(plan as Plan).coins, sol], split: added },
      })),
    );
    type('Bitcoin', '60');
    type('Ethereum', '40');
    await save();
    expect(screen.getByRole('alert').textContent).toBe(
      'Your plan changed in another browser tab, so this change was not saved. The form now shows the saved plan; make your change again.',
    );
    expect(stored(services).split).toEqual(added);
    expect(share('Solana').value).toBe('20');
    expect(share('Bitcoin').value).toBe('50');
    services.dispose();
  });

  it('shows the empty state without a plan', async () => {
    await mount({ ...fixtureSnapshot(), plan: null, entries: [] });
    expect(screen.getByText('No plan yet')).toBeDefined();
  });
});

// DOMAIN §6: a plan coin under a ticker the list holds as another coin (or not at all) stays while the Log has its
// entries, since removed, those entries would read as the list's coin; the list's own coin is removable as ever.
describe('CoinsTab, a coin the list holds under another id', () => {
  const LITENTRY = { id: 'LIT', name: 'Litentry', geckoId: 'litentry', decimals: 2 } as Plan['coins'][number];
  const LIGHTER = { id: 'LIT', name: 'Lighter', geckoId: 'lighter', decimals: 3 } as Plan['coins'][number];
  const KEPT =
    'Litentry stays in this plan while the Log has its entries, so that Proof of Calm keeps reading LIT as Litentry. Its share can be 0%.';
  const holding = (coin: Plan['coins'][number], logged: boolean): Snapshot => {
    const snapshot = fixtureSnapshot();
    const plan = snapshot.plan as Plan;
    const [first] = snapshot.entries as [Snapshot['entries'][number]];
    const entry = { ...first, id: '00000000-0000-4000-8000-000000009001' as typeof first.id, coin: coin.id };
    return {
      ...snapshot,
      plan: { ...plan, coins: [...plan.coins, coin], split: { ...plan.split, [coin.id]: '0' } as Plan['split'] },
      entries: logged ? [...snapshot.entries, entry] : snapshot.entries,
    };
  };

  it('offers no Remove while the Log has its entries, and says why under its share', async () => {
    await mount(holding(LITENTRY, true));
    expect(screen.queryByRole('button', { name: 'Remove Litentry' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove Bitcoin' })).toBeDefined();
    // The note's text is matched whole, since the matcher reads its no-break space as a plain one.
    const note = screen.getByText(/^Litentry stays in this plan/);
    expect(note.textContent).toBe(KEPT);
    expect(share('Litentry').getAttribute('aria-describedby')).toBe(note.id);
    find('lit');
    expect(
      screen.getByText('Lighter (LIT) cannot be added while Litentry, which has the same ticker, is in your plan.'),
    ).toBeDefined();
  });

  it('offers Remove once the Log holds none of its entries', async () => {
    await mount(holding(LITENTRY, false));
    expect(screen.getByRole('button', { name: 'Remove Litentry' })).toBeDefined();
    expect(screen.queryByText(KEPT)).toBeNull();
  });

  // The share is the formatter's, spaced as the plan's country writes a percentage (docs/CONTENT-STYLE.md §4).
  it('writes the share it can keep in the number format of the plan’s country', async () => {
    const snapshot = holding(LITENTRY, true);
    await mount({ ...snapshot, plan: { ...(snapshot.plan as Plan), country: 'DE' as Plan['country'] } });
    expect(screen.getByText(/^Litentry stays in this plan/).textContent).toBe(
      KEPT.replace('0%.', `0${String.fromCodePoint(0xa0)}%.`),
    );
  });

  it("keeps the list's own coin removable with its entries", async () => {
    await mount(holding(LIGHTER, true));
    expect(screen.getByRole('button', { name: 'Remove Lighter' })).toBeDefined();
    expect(screen.queryByText(/stays in this plan/)).toBeNull();
  });

  it('dates the retired note only for the list’s own coin', async () => {
    const lighterRetired = catalogueOf(
      COINS.map((coin) => (coin.id === 'LIT' ? { ...coin, retired: '2027-01-01' as CalendarDate } : coin)),
    );
    await mount(holding(LITENTRY, false), lighterRetired);
    expect(screen.queryByText(/left the list/)).toBeNull();
    cleanup();
    await mount(holding(LIGHTER, false), lighterRetired);
    expect(screen.getByText(/^Lighter left the list on 1 Jan 2027/)).toBeDefined();
  });
});
