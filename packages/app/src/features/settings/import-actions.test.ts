import type { ProfileCode } from '@proofofcalm/content';
import {
  type BackupFile,
  type Coin,
  type Entry,
  exportBackup,
  type ImportMode,
  ok,
  type Plan,
} from '@proofofcalm/core';
import { FIXTURE_RULES, type FixtureCountry } from '@proofofcalm/core/testing/country-change';
import { describe, expect, it, vi } from 'vitest';
import twoCoins from '../../../../core/test/golden/two-coins.json';
import { EMPTY_SNAPSHOT } from '../../lib/adapters/memory-store';
import type { PriceSource, PricesState, Snapshot } from '../../lib/ports';
import type { Services } from '../../lib/services';
import { fixtureSnapshot } from '../../lib/services/fixtures';
import { createTestServices, TEST_PRICES } from '../../lib/services/testing';
import { importActions } from './import-actions';
import { importShown } from './import-guard';

/** The import actions with the guard's `shown` read from the store, as the screen that showed the file passes it. */
function asShown(services: Services) {
  const actions = importActions(services);
  const stored = () => services.domain.store.getState().snapshot;
  return {
    importBackup: (file: BackupFile, mode: ImportMode) =>
      actions.importBackup(file, mode, importShown(stored(), { kind: 'backup', file })),
    importPrototype: (json: unknown, mode: ImportMode, country: ProfileCode | null) =>
      actions.importPrototype(json, mode, country, importShown(stored(), { kind: 'prototype', json, count: 0 })),
  };
}

/**
 * A price source that records each currency asked and answers at the test clock's time; while held, its answers
 * wait until `release`.
 */
function recordingPrices() {
  const asked: string[] = [];
  const waiting: Array<() => void> = [];
  let held = false;
  const source: PriceSource = {
    async latest(currency) {
      asked.push(currency);
      if (held) await new Promise<void>((resolve) => waiting.push(resolve));
      return ok({ ...TEST_PRICES, currency });
    },
  };
  const hold = () => {
    held = true;
  };
  const release = () => {
    held = false;
    for (const resolve of waiting.splice(0)) resolve();
  };
  return { source, asked, hold, release };
}

/** Lets the refreshes an import started without waiting finish their requests and writes. */
const settled = async () => {
  for (let turn = 0; turn < 5; turn += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

// The prices of the plan an import stored, at once rather than at the shell's next tick (60 s), as onboarding's Start.
describe('importActions, the prices after an import', () => {
  const rules = async (code: string) => FIXTURE_RULES[code as FixtureCountry] ?? null;
  const snapshot = fixtureSnapshot();
  const { plan } = snapshot;
  if (plan === null) throw new Error('the fixture has a plan');
  const file = exportBackup(plan, snapshot.entries, plan.updatedAt);
  const usd = exportBackup({ ...plan, payCurrency: 'USD', displayCurrency: 'USD' }, snapshot.entries, plan.updatedAt);
  const started = async (start: Snapshot) => {
    const prices = recordingPrices();
    const services = createTestServices({ snapshot: start, rules, priceSource: prices.source });
    await services.start();
    const stored = () => services.domain.store.getState().snapshot;
    return { services, prices, stored };
  };

  it('asks once for the prices of a backup imported onto a device with no plan', async () => {
    const { services, prices, stored } = await started(EMPTY_SNAPSHOT);
    expect(await asShown(services).importBackup(file, 'replace')).toMatchObject({ kind: 'imported' });
    await vi.waitFor(() => expect(stored().prices?.currency).toBe('EUR'));
    await settled();
    expect(prices.asked).toEqual(['EUR']);
    services.dispose();
  });

  it('asks once, in the new currency, after a Replace that changes the pay currency', async () => {
    const { services, prices, stored } = await started({ ...snapshot, prices: TEST_PRICES });
    expect(await asShown(services).importBackup(usd, 'replace')).toMatchObject({ kind: 'replaced' });
    expect(stored().plan?.payCurrency).toBe('USD');
    await vi.waitFor(() => expect(stored().prices?.currency).toBe('USD'));
    await settled();
    expect(prices.asked).toEqual(['USD']);
    services.dispose();
  });

  // A tick or a wake of the shell asked for the old currency's prices; the import's own refresh joins that request,
  // so without a second one the old currency's prices would land after the Replace and stay until the next tick.
  it('asks again in the new currency when a request for the old one was under way during a Replace', async () => {
    const aged: PricesState = { ...TEST_PRICES, fetchedAt: '2026-10-20T09:58:00.000Z' as PricesState['fetchedAt'] };
    const { services, prices, stored } = await started({ ...snapshot, prices: aged });
    prices.hold();
    const shell = services.prices.refresh();
    expect(prices.asked).toEqual(['EUR']);
    expect(await asShown(services).importBackup(usd, 'replace')).toMatchObject({ kind: 'replaced' });
    prices.release();
    await shell;
    await vi.waitFor(() => expect(stored().prices?.currency).toBe('USD'));
    await settled();
    expect(prices.asked).toEqual(['EUR', 'USD']);
    expect(stored().plan?.payCurrency).toBe('USD');
    services.dispose();
  });

  it('asks once for the prices of a file from the DCA plan page imported onto a device with no plan', async () => {
    const { services, prices, stored } = await started(EMPTY_SNAPSHOT);
    expect(await asShown(services).importPrototype(twoCoins.state, 'replace', 'PT')).toMatchObject({
      kind: 'imported',
    });
    await vi.waitFor(() => expect(stored().prices).not.toBeNull());
    await settled();
    expect(prices.asked).toHaveLength(1);
    services.dispose();
  });

  it('asks nothing after a refusal or an Add missing that adds nothing', async () => {
    // Prices older than the client TTL, so a refresh here would reach the source and show in `asked`.
    const aged: PricesState = { ...TEST_PRICES, fetchedAt: '2026-10-20T09:58:00.000Z' as PricesState['fetchedAt'] };
    const { services, prices } = await started({ ...snapshot, prices: aged });
    const actions = asShown(services);
    expect(await actions.importBackup(usd, 'add-missing')).toMatchObject({ kind: 'refused' });
    expect(await actions.importBackup(file, 'add-missing')).toMatchObject({ kind: 'added', result: { added: 0 } });
    const page = { ...twoCoins.state, settings: { ...twoCoins.state.settings, base: 'USD' } };
    expect(await actions.importPrototype(page, 'add-missing', null)).toMatchObject({ kind: 'refused' });
    await settled();
    expect(prices.asked).toEqual([]);
    services.dispose();
  });
});

// DOMAIN §3.13: on Add missing, a ticker reads as this plan's coin, else as the coin list's (Lighter for LIT).
describe('importActions, a coin of the file the coin list holds under another id', () => {
  const litentry = { id: 'LIT', name: 'Litentry', gecko: 'litentry', dec: 2, color: '#2f8f5b' };
  const bought = {
    id: 'p9002',
    kind: 'extra',
    date: '2026-03-10',
    coin: 'LIT',
    eur: 50,
    units: 100,
    fee: null,
    note: '',
  };
  const page = {
    ...twoCoins.state,
    settings: { ...twoCoins.state.settings, coins: [...twoCoins.state.settings.coins, litentry] },
    purchases: [...twoCoins.state.purchases, bought],
  };
  const started = async (start: Snapshot) => {
    const services = createTestServices({
      snapshot: start,
      rules: async (code) => FIXTURE_RULES[code as FixtureCountry] ?? null,
    });
    await services.start();
    return { services, stored: () => services.domain.store.getState().snapshot };
  };

  it('Add missing of a page file holding Litentry joins LIT as litentry at 0 % and reports it', async () => {
    const { services, stored } = await started(fixtureSnapshot());
    const outcome = await asShown(services).importPrototype(page, 'add-missing', null);
    if (outcome.kind === 'invalid') throw new Error('the file is valid');
    expect(outcome).toMatchObject({ kind: 'added', result: { joined: [{ id: 'LIT', geckoId: 'litentry' }] } });
    expect(outcome.report).toContainEqual({ code: 'coin-joined', coin: 'LIT', name: 'Litentry' });
    expect(outcome.report.map(({ code }) => code)).not.toContain('coin-not-in-plan');
    const { plan, entries } = stored();
    expect(plan?.coins.find((coin) => coin.id === 'LIT')).toMatchObject({ name: 'Litentry', geckoId: 'litentry' });
    expect(plan?.split).toMatchObject({ LIT: '0' });
    expect(entries.find((entry) => entry.id === 'p9002')).toMatchObject({ coin: 'LIT', deletedAt: null });
    services.dispose();
  });

  it('Add missing of a backup joins its Litentry and reports only the coins joined and the other coins', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const [first] = snapshot.entries;
    if (first === undefined) throw new Error('the fixture has entries');
    const coin = { id: 'LIT', name: 'Litentry', geckoId: 'litentry', decimals: 2 } as Coin;
    const plan = {
      ...snapshot.plan,
      coins: [...snapshot.plan.coins, coin],
      split: { ...snapshot.plan.split, LIT: '0' },
    };
    const lit = { ...first, id: '00000000-0000-4000-8000-000000009998', coin: 'LIT' } as Entry;
    const file = exportBackup(plan as Plan, [...snapshot.entries, lit], snapshot.plan.updatedAt);
    const { services, stored } = await started(snapshot);
    const outcome = await asShown(services).importBackup(file, 'add-missing');
    expect(outcome).toMatchObject({ kind: 'added', result: { added: 1 } });
    expect(outcome.report).toEqual([{ code: 'coin-joined', coin: 'LIT', name: 'Litentry' }]);
    expect(stored().plan?.coins.map(({ id }) => id)).toEqual(['BTC', 'ETH', 'LIT']);
    services.dispose();
  });

  it('Add missing of a page file whose LIT is Litentry into a plan whose LIT is Lighter leaves its entries out', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const lighter = { id: 'LIT', name: 'Lighter', geckoId: 'lighter', decimals: 3 } as Coin;
    const plan = {
      ...snapshot.plan,
      coins: [...snapshot.plan.coins, lighter],
      split: { ...snapshot.plan.split, LIT: '0' },
    };
    const { services, stored } = await started({ ...snapshot, plan: plan as Plan });
    const outcome = await asShown(services).importPrototype(page, 'add-missing', null);
    if (outcome.kind === 'invalid') throw new Error('the file is valid');
    expect(outcome.report).toContainEqual({
      code: 'coin-other',
      coin: 'LIT',
      count: 1,
      here: 'Lighter',
      there: 'Litentry',
      held: 'plan',
    });
    expect(stored().entries.find((entry) => entry.id === 'p9002')).toBeUndefined();
    expect(stored().plan?.coins.find((coin) => coin.id === 'LIT')?.geckoId).toBe('lighter');
    services.dispose();
  });

  /** Add missing of a page holding `coin` into the fixture plan, beside this device's own entry of that ticker. */
  const besideOwn = async (coin: Record<string, unknown>) => {
    const snapshot = fixtureSnapshot();
    const [first] = snapshot.entries;
    if (first === undefined) throw new Error('the fixture has entries');
    const own = { ...first, id: '00000000-0000-4000-8000-000000077777', coin: coin.id, kind: 'extra', slot: null };
    const { services, stored } = await started({ ...snapshot, entries: [...snapshot.entries, own as Entry] });
    const file = {
      ...page,
      settings: { ...page.settings, coins: [...twoCoins.state.settings.coins, coin] },
      purchases: [...twoCoins.state.purchases, { ...bought, coin: coin.id }],
    };
    const outcome = await asShown(services).importPrototype(file, 'add-missing', null);
    if (outcome.kind === 'invalid') throw new Error('the file is valid');
    const p9002 = stored().entries.find((entry) => entry.id === 'p9002');
    services.dispose();
    return { report: outcome.report, p9002 };
  };

  it('Add missing of a Litentry page into a plan without LIT, beside this device’s own LIT entry, names the list’s Lighter in the Log state', async () => {
    const { report, p9002 } = await besideOwn(litentry);
    expect(report).toContainEqual({
      code: 'coin-other',
      coin: 'LIT',
      count: 1,
      here: 'Lighter',
      there: 'Litentry',
      held: 'log',
    });
    expect(p9002).toBeUndefined();
  });

  it('Add missing of a page whose XRP has its own CoinGecko id, beside this device’s own XRP entry, names the Log state', async () => {
    const { report } = await besideOwn({ id: 'XRP', name: 'XRP', gecko: 'xrp-custom', dec: 2 });
    expect(report).toContainEqual({
      code: 'coin-other',
      coin: 'XRP',
      count: 1,
      here: 'XRP',
      there: 'XRP',
      held: 'log',
    });
  });
});
