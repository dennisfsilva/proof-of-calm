// @vitest-environment jsdom
import {
  backupNeeded,
  type Coin,
  type EntityId,
  type Entry,
  exportBackup,
  IMPORT_MAX_BYTES,
  liveEntries,
  type Plan,
} from '@proofofcalm/core';
import { FIXTURE_RULES, type FixtureCountry } from '@proofofcalm/core/testing/country-change';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from 'storybook/test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import twoCoins from '../../../../../core/test/golden/two-coins.json';
import { EMPTY_SNAPSHOT, memoryPlanStore } from '../../../lib/adapters/memory-store';
import { zipOf } from '../../../lib/adapters/zip.testing';
import { fixtureSnapshot } from '../../../lib/services/fixtures';
import { KRAKEN_OCTOBER } from '../../../lib/services/kraken.testing';
import errors from '../../../messages/en/errors.json';
import settings from '../../../messages/en/settings.json';
import { choose, type Mounted, mount, NOW, paste } from './data-section.testing';

// The profiles and the lazy namespaces load once, in memory, as in data-section.test.tsx: the country step of a
// file from the DCA plan page loads the profiles and onboarding's words with import(), each a round trip to the
// main process that under parallel load outlasted a findBy. Each factory loads its files while this file loads,
// outside any test's timeout (lib/services/testing-modules.ts).
vi.mock('@proofofcalm/content', async (original) =>
  (await import('../../../lib/services/testing-modules')).profilesInMemory(
    await original<typeof import('@proofofcalm/content')>(),
  ),
);
vi.mock('../../../lib/i18n/namespaces', async (original) =>
  (await import('../../../lib/services/testing-modules')).namespacesInMemory(
    await original<typeof import('../../../lib/i18n/namespaces')>(),
  ),
);
/**
 * The country step reads the runner's time zone: Portugal is one tap in Lisbon with pt-PT, and nothing is named
 * in `UTC` (CI). Choosing it in the list works in both (docs/JURISDICTIONS.md §3).
 */
async function choosePortugal() {
  const user = userEvent.setup({ document });
  await user.click(await screen.findByRole('combobox', { name: 'Country' }));
  await user.click(await screen.findByRole('option', { name: 'Portugal' }));
}

// The counts of a result, stubbed onto the core's own result so a test needs no thousand entries; null passes
// the result through.
const counts = vi.hoisted(() => ({ value: null as null | Record<'added' | 'skipped' | 'deleted' | 'taken', number> }));
vi.mock('@proofofcalm/core', async (original) => {
  const core = await original<typeof import('@proofofcalm/core')>();
  const applyImport: typeof core.applyImport = (...args) => {
    const result = core.applyImport(...args);
    return counts.value === null || result.refused !== null ? result : { ...result, ...counts.value };
  };
  return { ...core, applyImport };
});

afterEach(() => {
  cleanup();
  counts.value = null;
});

// The plan row set aside named EUR, the files' currency, so an import with no plan asks nothing first (ADR-0053
// Readings, 2026-11-26; data-section.set-aside.test.tsx has the question).
const EUR_ROW = { plans: [{ id: 'plan', at: NOW, currency: 'EUR' as const }], entries: [] };

describe('DataSection, an import that changes nothing', () => {
  // DOMAIN §3.11: the backup banner shows only when nothing was exported after the last change.
  it('Add missing entries only that adds nothing writes nothing, so the backup stays current', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(snapshot);
    const state = () => services.domain.store.getState().snapshot;
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Export JSON backup' })));
    expect(backupNeeded(state().entries, state().prefs, false)).toBe(false);

    await choose(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries, NOW)));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    expect(
      screen.getByText(`Entries added: 0. Already in this plan, not added: ${snapshot.entries.length}.`),
    ).toBeDefined();
    const after = state();
    expect(after.prefs.changedAt).toBe(snapshot.prefs.changedAt);
    expect(backupNeeded(after.entries, after.prefs, false)).toBe(false);
  });
});

describe('DataSection, the result of an import', () => {
  it('names the monthly buys not added because their month is recorded here, and moves focus to the result', async () => {
    const snapshot = fixtureSnapshot();
    const buy = snapshot.entries.find((entry) => entry.kind === 'dca' && entry.deletedAt === null);
    if (snapshot.plan === null || buy === undefined) throw new Error('the fixture has a plan and a monthly buy');
    await mount(snapshot);
    // The same month recorded on another device: a row of its own, under another id, in a file that lacks this
    // device's own monthly buy for it (DOMAIN §3.13: only this device's own monthly buys take a month).
    const elsewhere = { ...buy, id: '00000000-0000-4000-8000-000000000300' as EntityId };
    const others = snapshot.entries.filter((entry) => entry.id !== buy.id);
    await choose(JSON.stringify(exportBackup(snapshot.plan, [...others, elsewhere], NOW)));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    const status = screen.getByRole('status');
    expect(status.textContent).toBe(
      `Entries added: 0. Already in this plan, not added: ${others.length}. ` +
        'Month already recorded or skipped on this device, not added: 1.',
    );
    expect(document.activeElement).toBe(status);
  });

  // DOMAIN §3.13: a backup's report names only the coins joined and the entries left out as another coin.
  it('after Add missing from a backup, names its Litentry joined and the entries of its other coin left out', async () => {
    const snapshot = fixtureSnapshot();
    const [first] = snapshot.entries;
    if (snapshot.plan === null || first === undefined) throw new Error('the fixture has a plan and entries');
    const lighter = { id: 'LIT', name: 'Lighter', geckoId: 'lighter', decimals: 3 } as Coin;
    const here = {
      ...snapshot.plan,
      coins: [...snapshot.plan.coins, lighter],
      split: { BTC: '70', ETH: '30', LIT: '0' },
    };
    await mount({ ...snapshot, plan: here as Plan });
    const coins = [
      { id: 'LIT', name: 'Litentry', geckoId: 'litentry', decimals: 2 },
      { id: 'ZZZ', name: 'Zed', geckoId: 'zed-coin', decimals: 2 },
    ] as Coin[];
    const filePlan = {
      ...snapshot.plan,
      coins: [...snapshot.plan.coins, ...coins],
      split: { ...here.split, ZZZ: '0' },
    } as Plan;
    const more = ['LIT', 'LIT', 'ZZZ'].map(
      (coin, at) => ({ ...first, id: `00000000-0000-4000-8000-00000000040${at}`, coin }) as Entry,
    );
    await choose(JSON.stringify(exportBackup(filePlan, [...snapshot.entries, ...more], NOW)));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    const notes = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(notes.map((item) => item.textContent)).toEqual([
      'Zed (ZZZ) was added to this plan at 0%, with its entries from this file. Proof of Calm has no price for it, so ' +
        'Today and Portfolio show no total value while it is held.',
      "2 entries of LIT were not added: this plan's LIT is Lighter, and the file's is Litentry.",
    ]);
  });

  // The fix names how many coins to remove (docs/CONTENT-STYLE.md §1 rule 8): one past the cap, and three. A
  // backup holds at most 20 coins itself, so the plan here holds the extra two of the second case.
  const SOL = { id: 'SOL', name: 'Solana', geckoId: 'solana', decimals: 4 } as Coin;
  const LINK = { id: 'LINK', name: 'Chainlink', geckoId: 'chainlink', decimals: 4 } as Coin;
  const ADA = { id: 'ADA', name: 'Cardano', geckoId: 'cardano', decimals: 4 } as Coin;
  const DOT = { id: 'DOT', name: 'Polkadot', geckoId: 'polkadot', decimals: 4 } as Coin;
  it.each([
    [21, [SOL, LINK], '1 coin'],
    [23, [SOL, LINK, ADA, DOT], '3 coins'],
  ])(
    'a backup that would leave %i coins is refused with the words of the cap and the coins to remove',
    async (total, held, remove) => {
      const snapshot = fixtureSnapshot();
      const [first] = snapshot.entries;
      if (snapshot.plan === null || first === undefined) throw new Error('the fixture has a plan and entries');
      const split = {
        BTC: '70',
        ETH: '30',
        ...Object.fromEntries(held.map((coin) => [coin.id, '0'])),
      } as Plan['split'];
      await mount({ ...snapshot, plan: { ...snapshot.plan, coins: [...snapshot.plan.coins, ...held], split } });
      const coins = Array.from({ length: 17 }, (_, at) => ({
        id: `Z${String.fromCharCode(65 + at)}`,
        name: `Zed ${at}`,
        geckoId: `zed-${at}`,
        decimals: 2,
      })) as Coin[];
      const zero = Object.fromEntries(coins.map((coin) => [coin.id, '0']));
      const filePlan = {
        ...snapshot.plan,
        coins: [...snapshot.plan.coins, ...coins],
        split: { ...snapshot.plan.split, ...zero },
      } as Plan;
      const more = coins.map(
        (coin, at) =>
          ({
            ...first,
            id: `00000000-0000-4000-8000-0000000005${String(at).padStart(2, '0')}`,
            coin: coin.id,
          }) as Entry,
      );
      await choose(JSON.stringify(exportBackup(filePlan, [...snapshot.entries, ...more], NOW)));
      await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
      expect(screen.getByRole('alert').textContent).toBe(
        `Adding this file's coins would leave ${total} coins in this plan, more than the 20 a plan holds, so nothing ` +
          `was added. Remove ${remove} in Coins & split, then import again.`,
      );
    },
  );

  it('with no plan shown and entries stored (the plan row set aside), Import this backup keeps every entry live', async () => {
    const snapshot = fixtureSnapshot();
    const live = liveEntries(snapshot.entries);
    if (snapshot.plan === null || live.length < 2) throw new Error('the fixture has a plan and entries');
    // The backup was exported before the last entry was recorded.
    const { services } = await mount({ ...snapshot, plan: null, setAside: EUR_ROW });
    await choose(JSON.stringify(exportBackup(snapshot.plan, live.slice(0, -1), NOW)));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Import this backup' })));
    const after = services.domain.store.getState().snapshot;
    expect(after.plan?.id).toBe(snapshot.plan.id);
    const ids = (entries: readonly Entry[]) => liveEntries(entries).map((entry) => entry.id);
    expect(ids(after.entries).toSorted()).toEqual(ids(live).toSorted());
    expect(screen.getByRole('status').textContent).toBe(`Plan imported. Entries now: ${live.length}.`);
  });

  it('with no plan shown, names the file’s entries deleted here or for a month recorded here after Plan imported', async () => {
    const snapshot = fixtureSnapshot();
    const buy = snapshot.entries.find((entry) => entry.kind === 'dca' && entry.deletedAt === null);
    if (snapshot.plan === null || buy === undefined) throw new Error('the fixture has a plan and a monthly buy');
    const extra = {
      ...buy,
      id: '00000000-0000-4000-8000-000000000301' as EntityId,
      kind: 'extra' as const,
      slot: null,
    };
    // The same month recorded on another device, under another id.
    const elsewhere = { ...buy, id: '00000000-0000-4000-8000-000000000302' as EntityId };
    await mount({ ...snapshot, plan: null, setAside: EUR_ROW, entries: [buy, { ...extra, deletedAt: buy.updatedAt }] });
    await choose(JSON.stringify(exportBackup(snapshot.plan, [extra, elsewhere], NOW)));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Import this backup' })));
    expect(screen.getByRole('status').textContent).toBe(
      'Plan imported. Entries now: 1. Deleted earlier on this device, not added: 1. ' +
        'Month already recorded or skipped on this device, not added: 1.',
    );
  });

  it('moves focus to the result when the Replace everything dialog closes after the replace', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    await mount(snapshot);
    await choose(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries.slice(0, 2), NOW)));
    fireEvent.click(screen.getByRole('button', { name: 'Replace everything' }));
    const dialog = await screen.findByRole('dialog');
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Replace everything' })));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Plan replaced. Entries now: 2.');
    await waitFor(() => expect(document.activeElement).toBe(status));
  });
});

describe('DataSection, one import at a time', () => {
  // DESIGN §6: a second press while an import writes does nothing, and the busy button keeps the focus.
  it('a double press of Add missing entries only starts one import, and the busy button stays focusable', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(snapshot);
    await choose(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries, NOW)));
    const write = vi.spyOn(services.domain, 'write');
    const add = screen.getByRole('button', { name: 'Add missing entries only' });
    await act(async () => {
      fireEvent.click(add);
      await Promise.resolve();
      expect(add.getAttribute('aria-disabled')).toBe('true');
      fireEvent.click(add);
    });
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('a double press of the dialog’s Replace everything starts one import', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(snapshot);
    await choose(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries.slice(0, 2), NOW)));
    fireEvent.click(screen.getByRole('button', { name: 'Replace everything' }));
    const dialog = await screen.findByRole('dialog');
    // The prices the import then fetches are a write of their own, not a second import.
    vi.spyOn(services.prices, 'refresh').mockResolvedValue(undefined);
    const write = vi.spyOn(services.domain, 'write');
    const replace = within(dialog).getByRole('button', { name: 'Replace everything' });
    await act(async () => {
      fireEvent.click(replace);
      fireEvent.click(replace);
    });
    expect(write).toHaveBeenCalledTimes(1);
  });
});

/** A gate the test opens: `hold()` arms it, `release()` lets what waits on it go on. */
function gate() {
  let open = (): void => undefined;
  let held: Promise<void> | null = null;
  return {
    hold: () => {
      held = new Promise((resolve) => (open = resolve));
    },
    wait: () => held ?? Promise.resolve(),
    release: async () => {
      await act(async () => open());
    },
  };
}

describe('DataSection, the dialog while its replace writes (docs/DESIGN.md §6)', () => {
  const live = (services: Mounted['services']) => liveEntries(services.domain.store.getState().snapshot.entries).length;

  // Keep this plan, Escape and an outside press are refused until the replace is written, so it never runs unseen.
  async function replaceHeld(release: () => Promise<void>) {
    fireEvent.click(screen.getByRole('button', { name: 'Replace everything' }));
    const dialog = await screen.findByRole('dialog');
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Replace everything' })));
    const keep = within(dialog).getByRole('button', { name: 'Keep this plan' });
    expect(keep.getAttribute('aria-disabled')).toBe('true');
    await act(async () => fireEvent.click(keep));
    await act(async () => fireEvent.keyDown(dialog, { key: 'Escape' }));
    expect(screen.getByRole('dialog')).toBe(dialog);
    await release();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const status = screen.getByRole('status');
    await waitFor(() => expect(document.activeElement).toBe(status));
    return status;
  }

  it('a file from the DCA plan page: the dialog stays open until the plan is replaced', async () => {
    const rules = gate();
    const { services } = await mount(fixtureSnapshot(), undefined, {
      rules: async (code) => {
        await rules.wait();
        return FIXTURE_RULES[code as FixtureCountry] ?? null;
      },
    });
    await choose(JSON.stringify(twoCoins.state));
    rules.hold();
    const status = await replaceHeld(rules.release);
    expect(status.textContent).toBe(`Plan replaced. Entries now: ${twoCoins.state.purchases.length}.`);
    expect(live(services)).toBe(twoCoins.state.purchases.length);
  });

  it('a backup: the dialog stays open until the plan is replaced', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(snapshot);
    await choose(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries.slice(0, 2), NOW)));
    const writes = gate();
    const write = services.domain.write.bind(services.domain);
    vi.spyOn(services.domain, 'write').mockImplementation(async (change) => {
      await writes.wait();
      return write(change);
    });
    writes.hold();
    const status = await replaceHeld(writes.release);
    expect(status.textContent).toBe('Plan replaced. Entries now: 2.');
    expect(live(services)).toBe(2);
    vi.restoreAllMocks();
  });

  it('Choose a file is refused while an import writes, and a file chosen meanwhile is not taken', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(snapshot);
    await choose(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries, NOW)));
    const writes = gate();
    const write = services.domain.write.bind(services.domain);
    vi.spyOn(services.domain, 'write').mockImplementation(async (change) => {
      await writes.wait();
      return write(change);
    });
    writes.hold();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    const input = screen.getByLabelText<HTMLInputElement>('Choose a file');
    const click = vi.spyOn(input, 'click');
    const chooseButton = screen.getByRole('button', { name: 'Choose a file' });
    expect(chooseButton.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(chooseButton);
    expect(click).not.toHaveBeenCalled();
    const second = new File([JSON.stringify(twoCoins.state)], 'second.json', { type: 'application/json' });
    await act(async () => {
      fireEvent.change(input, { target: { files: [second] } });
    });
    expect(screen.queryByText(/second\.json/)).toBeNull();
    await writes.release();
    expect(screen.getByRole('status').textContent).toBe(
      `Entries added: 0. Already in this plan, not added: ${snapshot.entries.length}.`,
    );
    expect(screen.queryByText(/second\.json/)).toBeNull();
    vi.restoreAllMocks();
  });
});

describe('DataSection, the same file chosen twice', () => {
  // A browser fires no change event when Choose a file still holds the file chosen, so the input is emptied once
  // the file is taken; jsdom keeps no value for a file input, so the browser's value is modelled here.
  it('empties Choose a file once a file is taken, so choosing the same file again reads it again', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    await mount(snapshot);
    const input = screen.getByLabelText<HTMLInputElement>('Choose a file');
    let value = 'C:\\fakepath\\backup.json';
    Object.defineProperty(input, 'value', {
      configurable: true,
      get: () => value,
      set: (next: string) => {
        value = next;
      },
    });
    await choose(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries, NOW)));
    expect(screen.getByText(/backup\.json/)).toBeTruthy();
    expect(input.value).toBe('');
  });
});

describe('DataSection, a file from the DCA plan page (docs/DOMAIN.md §7)', () => {
  const rules = async (code: string) => FIXTURE_RULES[code as FixtureCountry] ?? null;
  // A purchase without a coin is dropped and the tax note is not imported: two notes in the report.
  const adjusted = {
    ...twoCoins.state,
    settings: { ...twoCoins.state.settings, taxNote: 'Ask the accountant.' },
    purchases: [...twoCoins.state.purchases, { id: 'p9999', kind: 'extra', date: '2026-09-09', eur: 10, units: 1 }],
  };

  it('names the file and its purchases, and after Add missing entries only lists the notes on its purchases alone', async () => {
    await mount(fixtureSnapshot(), undefined, { rules });
    await choose(JSON.stringify(adjusted));
    expect(screen.getByText('backup.json, exported from the DCA plan page. Purchases in this file: 19.')).toBeDefined();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    const notes = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(notes.map((item) => item.textContent)).toEqual([
      '1 purchase was not imported: it was missing a coin, an amount, units or a date.',
    ]);
  });

  it('after Add missing entries only, names a coin this plan does not list and where to add it', async () => {
    await mount(fixtureSnapshot(), undefined, { rules });
    const sol = { id: 'p9001', kind: 'extra', date: '2026-03-10', coin: 'SOL', eur: 50, units: 100 };
    await choose(JSON.stringify({ ...twoCoins.state, purchases: [...twoCoins.state.purchases, sol] }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    const notes = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(notes.map((item) => item.textContent)).toEqual([
      "1 purchase of SOL was added. This plan does not list SOL, so Portfolio shows it after the plan's coins; " +
        'you can add it in Coins & split.',
    ]);
  });

  // DOMAIN §3.13: the page's ZZZ, with no gecko and off the page's catalogue, reads as `zzz`, which the list lacks.
  it('after Add missing entries only, names a coin joined at 0 %, once when its name is its ticker', async () => {
    await mount(fixtureSnapshot(), undefined, { rules });
    const zzz = { id: 'p9001', kind: 'extra', date: '2026-03-10', coin: 'ZZZ', eur: 50, units: 100 };
    await choose(JSON.stringify({ ...twoCoins.state, purchases: [...twoCoins.state.purchases, zzz] }));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    const notes = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(notes.map((item) => item.textContent)).toEqual([
      'ZZZ was added to this plan at 0%, with its entries from this file. Proof of Calm has no price for it, so ' +
        'Today and Portfolio show no total value while it is held.',
    ]);
  });

  // DOMAIN §3.13: a ticker off this plan reads in the Log as the list's coin while this device holds its own entry.
  it.each([
    [
      'LIT',
      { id: 'LIT', name: 'Litentry', gecko: 'litentry', dec: 2 },
      "1 entry of LIT was not added: the Log on this device holds LIT as Lighter, and the file's LIT is Litentry.",
    ],
    [
      'XRP',
      { id: 'XRP', name: 'XRP', gecko: 'xrp-custom', dec: 2 },
      "1 entry of XRP was not added: the Log on this device holds XRP with a different CoinGecko ID from the file's.",
    ],
  ])(
    'after Add missing beside this device’s own %s entry, words the Log’s reading of its ticker',
    async (_, coin, line) => {
      const snapshot = fixtureSnapshot();
      const [first] = snapshot.entries;
      if (first === undefined) throw new Error('the fixture has entries');
      const own = { ...first, id: '00000000-0000-4000-8000-000000077777', coin: coin.id, kind: 'extra', slot: null };
      await mount({ ...snapshot, entries: [...snapshot.entries, own as Entry] }, undefined, { rules });
      const bought = { id: 'p9001', kind: 'extra', date: '2026-03-10', coin: coin.id, eur: 50, units: 100 };
      const settings = { ...twoCoins.state.settings, coins: [...twoCoins.state.settings.coins, coin] };
      await choose(JSON.stringify({ ...twoCoins.state, settings, purchases: [...twoCoins.state.purchases, bought] }));
      await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
      const notes = within(screen.getByRole('list')).getAllByRole('listitem');
      expect(notes.map((item) => item.textContent)).toEqual([line]);
    },
  );

  it('a replace by a file that lists no coins names the four starting coins it took', async () => {
    await mount(fixtureSnapshot(), undefined, { rules });
    const settingsOf = { ...twoCoins.state.settings, coins: [] };
    await choose(JSON.stringify({ ...twoCoins.state, settings: settingsOf }));
    fireEvent.click(screen.getByRole('button', { name: 'Replace everything' }));
    const dialog = await screen.findByRole('dialog');
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Replace everything' })));
    const notes = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(notes.map((item) => item.textContent)).toContain(
      "The file listed no coins, so the plan has the DCA plan page's four starting coins: Bitcoin, Chainlink, " +
        'Ethereum, and Solana. You can change them in Coins & split.',
    );
  });

  it('asks before a replace in the words of this file, then words each note with the plan it took', async () => {
    await mount(fixtureSnapshot(), undefined, { rules });
    const changed = {
      ...twoCoins.state.settings,
      dcaDay: 31,
      lastBuy: '',
      expect: { ...twoCoins.state.settings.expect, bear: 'x' },
    };
    await choose(JSON.stringify({ ...twoCoins.state, settings: changed }));
    fireEvent.click(screen.getByRole('button', { name: 'Replace everything' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(settings.data.prototype.confirmBody)).toBeDefined();
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Replace everything' })));
    const notes = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(notes.map((item) => item.textContent)).toEqual([
      'The file had no last buy, so it is 1\u00a0Jun\u00a02028, as on the DCA plan page.',
      "The file's buy day was outside 1 to 28, so the buy day is now 28.",
      'The low multiple you set on the DCA plan page was not a number, so it was left out.',
    ]);
  });

  it('with no plan, asks for the country first, then imports the plan in it', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-PT']);
    const { services } = await mount(EMPTY_SNAPSHOT, undefined, { rules });
    await choose(JSON.stringify(twoCoins.state));
    expect(await screen.findByRole('heading', { name: 'Where do you live?' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Import this backup' })).toBeNull();
    await choosePortugal();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue with Portugal' })));
    expect(screen.getByRole('status').textContent).toBe('Plan imported. Entries now: 18.');
    expect(services.domain.store.getState().snapshot.plan?.country).toBe('PT');
    vi.restoreAllMocks();
  });

  it('with no plan shown and entries stored (the plan row set aside), the import keeps every entry live', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-PT']);
    const snapshot = fixtureSnapshot();
    const live = liveEntries(snapshot.entries).map((entry) => entry.id);
    const { services } = await mount({ ...snapshot, plan: null, setAside: EUR_ROW }, undefined, { rules });
    await choose(JSON.stringify(twoCoins.state));
    await screen.findByRole('heading', { name: 'Where do you live?' });
    await choosePortugal();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Continue with Portugal' })));
    const after = services.domain.store.getState().snapshot;
    expect(after.plan?.country).toBe('PT');
    const stored = new Set(liveEntries(after.entries).map((entry) => entry.id));
    expect(live.filter((id) => !stored.has(id))).toEqual([]);
    vi.restoreAllMocks();
  });

  it('with no plan, the focus moves to the country step’s first line once it loads (docs/DESIGN.md §6)', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-PT']);
    await mount(EMPTY_SNAPSHOT, undefined, { rules });
    await choose(JSON.stringify(twoCoins.state));
    await screen.findByRole('heading', { name: 'Where do you live?' });
    const intro = screen.getByText(settings.data.prototype.country);
    await waitFor(() => expect(document.activeElement).toBe(intro));
    expect(intro.getAttribute('tabindex')).toBe('-1');
    vi.restoreAllMocks();
  });

  it('while the import writes, the country button stays focusable with aria-disabled and a second press does nothing', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-PT']);
    const { services } = await mount(EMPTY_SNAPSHOT, undefined, { rules });
    await choose(JSON.stringify(twoCoins.state));
    await choosePortugal();
    const confirm = await screen.findByRole('button', { name: 'Continue with Portugal' });
    // The prices the import then fetches are a write of their own, not a second import.
    vi.spyOn(services.prices, 'refresh').mockResolvedValue(undefined);
    const write = vi.spyOn(services.domain, 'write');
    await act(async () => {
      fireEvent.click(confirm);
      await Promise.resolve();
      expect(confirm.getAttribute('aria-disabled')).toBe('true');
      fireEvent.click(confirm);
    });
    // One import: its read of the plan as stored, then its write.
    expect(write).toHaveBeenCalledTimes(2);
    vi.restoreAllMocks();
  });
});

describe('DataSection, a pasted export (docs/DOMAIN.md §7)', () => {
  const rules = async (code: string) => FIXTURE_RULES[code as FixtureCountry] ?? null;
  const box = () =>
    screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Paste a backup or an export from the DCA plan page' });
  afterEach(() => vi.restoreAllMocks());

  it('an export from the DCA plan page shows its line, imports like a file, and the box clears', async () => {
    await mount(fixtureSnapshot(), undefined, { rules });
    await paste(JSON.stringify(twoCoins.state));
    expect(screen.getByText('Pasted text, exported from the DCA plan page. Purchases in this text: 18.')).toBeDefined();
    expect(box().value).toBe('');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    expect(screen.getByRole('status').textContent).toMatch(/^Entries added: \d+\. Already in this plan/u);
  });

  // A long paste grows the box to its six lines and can push Read below the fold; after the paste's
  // frame, Read scrolls by the least that shows it, and the focus stays in the box.
  it('a paste scrolls Read into view after the frame, and the focus stays in the box', async () => {
    await mount(fixtureSnapshot());
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));
    const scroll = vi.fn();
    const read = screen.getByRole('button', { name: 'Read the pasted text' });
    read.scrollIntoView = scroll;
    box().focus();
    fireEvent.paste(box());
    expect(scroll).not.toHaveBeenCalled();
    act(() => {
      for (const frame of frames) frame(0);
    });
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
    expect(document.activeElement).toBe(box());
  });

  it('a pasted backup is read as a backup', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    await mount(snapshot);
    await paste(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries.slice(0, 2), NOW)));
    expect(screen.getByText(/^Pasted backup, exported on .+\. Entries in this backup: 2\.$/u)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Add missing entries only' })).toBeDefined();
  });

  it('an unreadable paste is named as pasted text with a step for a paste; an unreadable file keeps its words', async () => {
    await mount(fixtureSnapshot());
    await paste('not an export');
    expect(screen.getByRole('alert').textContent).toBe(
      'This text is not in a format Proof of Calm can read. Copy the whole export again, then paste it.',
    );
    await choose('not an export');
    expect(screen.getByRole('alert').textContent).toBe(
      'This file is not in a format Proof of Calm can read. Choose a Proof of Calm backup, an export from the DCA ' +
        "plan page, Kraken's Ledgers export, or Trade Republic's transaction export.",
    );
  });

  // docs/DESIGN.md §6: a read that ends in a problem moves the focus to the alert and scrolls it clear of the tab bar.
  it.each([
    ['paste', paste],
    ['file', choose],
  ] as const)('an unreadable %s moves the focus to the alert, scrolled into view', async (_, read) => {
    await mount(fixtureSnapshot());
    const scrolled = vi.fn();
    Element.prototype.scrollIntoView = scrolled;
    await read('not an export');
    const alert = screen.getByRole('alert');
    await waitFor(() => expect(document.activeElement).toBe(alert));
    expect(scrolled.mock.contexts.at(-1)).toBe(alert);
    expect(scrolled).toHaveBeenLastCalledWith({ block: 'nearest' });
  });

  it('with no plan, the focus moves to the country step’s first line, as for a file', async () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-PT']);
    await mount(EMPTY_SNAPSHOT, undefined, { rules });
    await paste(JSON.stringify(twoCoins.state));
    await screen.findByRole('heading', { name: 'Where do you live?' });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByText(settings.data.prototype.country)));
  });

  it('the read button is inert while an import writes, and a text pasted meanwhile is not taken', async () => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(snapshot, undefined, { rules });
    await choose(JSON.stringify(exportBackup(snapshot.plan, snapshot.entries, NOW)));
    const writes = gate();
    const write = services.domain.write.bind(services.domain);
    vi.spyOn(services.domain, 'write').mockImplementation(async (change) => {
      await writes.wait();
      return write(change);
    });
    writes.hold();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    expect(screen.getByRole('button', { name: 'Read the pasted text' }).getAttribute('aria-disabled')).toBe('true');
    await paste(JSON.stringify(twoCoins.state));
    expect(screen.queryByText(/^Pasted text/u)).toBeNull();
    await writes.release();
    expect(screen.queryByText(/^Pasted text/u)).toBeNull();
  });
});

describe('DataSection, the focus after an import that ends in a problem (docs/DESIGN.md §6)', () => {
  const rules = async (code: string) => FIXTURE_RULES[code as FixtureCountry] ?? null;
  const incomplete = { version: 4, settings: { monthly: 0, initial: 0 }, purchases: [] };
  type Case = { file: 'prototype' | 'backup'; problem: 'prototype-invalid' | 'unknown'; via: Via };
  type Via = 'Add missing entries only' | 'the dialog' | 'no plan';
  const vias: readonly Via[] = ['Add missing entries only', 'the dialog', 'no plan'];
  // Every problem run() can end in: an incomplete file from the DCA plan page, and a write that fails, for both kinds.
  const cases: Case[] = [
    ...vias.map((via) => ({ file: 'prototype', problem: 'prototype-invalid', via }) as const),
    ...vias.map((via) => ({ file: 'prototype', problem: 'unknown', via }) as const),
    ...vias.map((via) => ({ file: 'backup', problem: 'unknown', via }) as const),
  ];
  afterEach(() => vi.restoreAllMocks());

  async function press(via: Via, file: Case['file']) {
    if (via === 'Add missing entries only') {
      await act(async () => fireEvent.click(screen.getByRole('button', { name: via })));
    } else if (via === 'the dialog') {
      fireEvent.click(screen.getByRole('button', { name: 'Replace everything' }));
      const dialog = await screen.findByRole('dialog');
      await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Replace everything' })));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    } else {
      if (file !== 'backup') await choosePortugal();
      const name = file === 'backup' ? 'Import this backup' : 'Continue with Portugal';
      const button = await screen.findByRole('button', { name });
      await act(async () => fireEvent.click(button));
    }
  }

  it.each(cases)('$file file, $problem, via $via: the focus is on the alert that words it', async (test) => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['pt-PT']);
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(test.via === 'no plan' ? EMPTY_SNAPSHOT : snapshot, undefined, { rules });
    const prototype = test.problem === 'prototype-invalid' ? incomplete : twoCoins.state;
    await choose(
      JSON.stringify(
        test.file === 'backup' ? exportBackup(snapshot.plan, snapshot.entries.slice(0, 2), NOW) : prototype,
      ),
    );
    if (test.problem === 'unknown') vi.spyOn(services.domain, 'write').mockRejectedValue(new Error('the disk is full'));
    await press(test.via, test.file);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(test.problem === 'unknown' ? errors.unknown : errors.backup['prototype-invalid']);
    await waitFor(() => expect(document.activeElement).toBe(alert));
    expect(alert.getAttribute('tabindex')).toBe('-1');
  });

  // DOMAIN §3.13: Add missing takes nothing from a file whose amounts are in another currency (never converted).
  it.each(['backup', 'prototype'] as const)('a %s file in USD onto an EUR plan: the alert names both', async (file) => {
    const snapshot = fixtureSnapshot();
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(snapshot, undefined, { rules });
    const before = services.domain.store.getState().snapshot;
    const usd =
      file === 'backup'
        ? exportBackup({ ...snapshot.plan, payCurrency: 'USD' }, snapshot.entries.slice(0, 2), NOW)
        : { ...twoCoins.state, settings: { ...twoCoins.state.settings, base: 'USD' } };
    await choose(JSON.stringify(usd));
    await press('Add missing entries only', file);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(
      "The purchases in this file are in USD, and this plan's are in EUR, so nothing was added. Amounts are never " +
        "converted. If you want the file's plan and its currency in place of this one, choose the file again, then Replace everything.",
    );
    await waitFor(() => expect(document.activeElement).toBe(alert));
    expect(services.domain.store.getState().snapshot).toStrictEqual(before);
  });

  // DOMAIN §3.13: both modes are refused while rows from a newer version exist, in one line that names the fix.
  it.each(['backup', 'prototype'] as const)('the import alert names the fix: a %s file', async (file) => {
    const snapshot = { ...fixtureSnapshot(), newer: { plans: 0, entries: 2 } };
    if (snapshot.plan === null) throw new Error('the fixture has a plan');
    const { services } = await mount(snapshot, undefined, { rules });
    const before = services.domain.store.getState().snapshot;
    await choose(
      JSON.stringify(
        file === 'backup' ? exportBackup(snapshot.plan, snapshot.entries.slice(0, 2), NOW) : twoCoins.state,
      ),
    );
    await press('Add missing entries only', file);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(
      'A newer version of Proof of Calm saved or deleted entries on this device, so nothing was imported. ' +
        'Reload the page, then import again.',
    );
    await waitFor(() => expect(document.activeElement).toBe(alert));
    expect(services.domain.store.getState().snapshot).toStrictEqual(before);
  });

  // A paste chose no file, and Read emptied the box: the refusal names the paste's own step.
  it.each(['backup', 'prototype'] as const)(
    'a pasted %s in USD onto an EUR plan: the alert says to paste again',
    async (file) => {
      const snapshot = fixtureSnapshot();
      if (snapshot.plan === null) throw new Error('the fixture has a plan');
      const { services } = await mount(snapshot, undefined, { rules });
      const before = services.domain.store.getState().snapshot;
      const usd =
        file === 'backup'
          ? exportBackup({ ...snapshot.plan, payCurrency: 'USD' }, snapshot.entries.slice(0, 2), NOW)
          : { ...twoCoins.state, settings: { ...twoCoins.state.settings, base: 'USD' } };
      await paste(JSON.stringify(usd));
      await press('Add missing entries only', file);
      const alert = screen.getByRole('alert');
      expect(alert.textContent).toBe(
        "The purchases in the pasted text are in USD, and this plan's are in EUR, so nothing was added. Amounts are " +
          'never converted. If you want the pasted plan and its currency in place of this one, paste the text again, then ' +
          'Replace everything.',
      );
      expect(alert.textContent).not.toContain('choose the file again');
      await waitFor(() => expect(document.activeElement).toBe(alert));
      expect(services.domain.store.getState().snapshot).toStrictEqual(before);
    },
  );
});

// The counts of an import are figures in the country's number locale (docs/CONTENT-STYLE.md §4): a German plan
// writes `1.234`, as its other figures do.
describe('DataSection, the counts of an import in the country’s number locale', () => {
  const rules = async (code: string) => FIXTURE_RULES[code as FixtureCountry] ?? null;
  const snapshot = fixtureSnapshot();
  const plan = { ...(snapshot.plan as Plan), country: 'DE' as Plan['country'] };
  const german = { ...snapshot, plan };
  const extra = snapshot.entries.find((entry) => entry.kind === 'extra') as Entry;
  const id = (index: number) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}` as EntityId;

  it('a backup of 1,234 entries: the file line and the replaced line group the count', async () => {
    const entries = Array.from({ length: 1234 }, (_, index) => ({ ...extra, id: id(index) }));
    await mount(german, undefined, { rules });
    await choose(JSON.stringify(exportBackup(plan, entries, NOW)));
    expect(screen.getByText(/Entries in this backup: 1\.234\.$/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Replace everything' }));
    const dialog = await screen.findByRole('dialog');
    await act(async () => fireEvent.click(within(dialog).getByRole('button', { name: 'Replace everything' })));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Plan replaced. Entries now: 1.234.'));
  });

  it('Add missing entries only of 1,234 each: every count of the result is grouped', async () => {
    counts.value = { added: 1234, skipped: 1234, deleted: 1234, taken: 1234 };
    await mount(german, undefined, { rules });
    await choose(JSON.stringify(exportBackup(plan, snapshot.entries, NOW)));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    expect(screen.getByRole('status').textContent).toBe(
      'Entries added: 1.234. Already in this plan, not added: 1.234. Deleted earlier on this device, not added: 1.234. ' +
        'Month already recorded or skipped on this device, not added: 1.234.',
    );
  });

  it('the replace dialog groups the count of this plan’s entries', async () => {
    const entries = Array.from({ length: 1234 }, (_, index) => ({ ...extra, id: id(index) }));
    await mount({ ...german, entries }, undefined, { rules });
    await choose(JSON.stringify(exportBackup(plan, [], NOW)));
    fireEvent.click(screen.getByRole('button', { name: 'Replace everything' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Replace this plan and its 1.234 entries?')).toBeDefined();
  });

  it('a file from the DCA plan page of 1,234 purchases: its line groups the count', async () => {
    const purchase = twoCoins.state.purchases[0] as (typeof twoCoins.state.purchases)[number];
    const purchases = Array.from({ length: 1234 }, (_, index) => ({
      ...purchase,
      id: `p${index + 20000}`,
      kind: 'extra',
    }));
    await mount(german, undefined, { rules });
    await choose(JSON.stringify({ ...twoCoins.state, purchases }));
    expect(
      screen.getByText('backup.json, exported from the DCA plan page. Purchases in this file: 1.234.'),
    ).toBeDefined();
  });

  // Review finding (#227, fix round 1): the report's counts are figures too, so a note matches the file line.
  it('a file whose 1,234 purchases are rounded: the note groups the count as the file line does', async () => {
    const purchase = twoCoins.state.purchases[0] as (typeof twoCoins.state.purchases)[number];
    const purchases = Array.from({ length: 1234 }, (_, index) => ({
      ...purchase,
      id: `p${index + 20000}`,
      kind: 'extra',
      eur: 10.125,
    }));
    await mount(german, undefined, { rules });
    await choose(JSON.stringify({ ...twoCoins.state, purchases }));
    expect(screen.getByText(/Purchases in this file: 1\.234\.$/)).toBeDefined();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Add missing entries only' })));
    const notes = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(notes.map((item) => item.textContent)).toEqual([
      '1.234 purchases were rounded: amounts to the cent, units to 10 decimal places.',
    ]);
  });
});

describe('DataSection, the alerts of an exchange’s file (docs/DOMAIN.md §3.13)', () => {
  const header = KRAKEN_OCTOBER.split('\n')[0] ?? '';
  const pick = async (text: string | Uint8Array<ArrayBuffer>) => {
    const file = new File([text], 'kraken-ledgers.csv', { type: 'text/csv' });
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Choose a file'), { target: { files: [file] } });
    });
  };
  const alerted = async (words: string) => {
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(words);
    await waitFor(() => expect(document.activeElement).toBe(alert));
  };
  const trades =
    '"txid","ordertxid","pair","time","type","ordertype","price","cost","fee","vol"\n' +
    '"T","O","XXBTZEUR","2026-10-05 09:00:00","buy","market","1","1","0","1"';

  it('names the exchange exports it reads under Choose a file with a plan only, and takes CSV and ZIP files', async () => {
    await mount(fixtureSnapshot());
    const chooser = screen.getByRole('button', { name: 'Choose a file' });
    const formats = screen.getByText(
      'Exchange exports Proof of Calm reads, as CSV or ZIP: Kraken (Ledgers), Trade Republic (Transaction export).',
    );
    expect(chooser.compareDocumentPosition(formats) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByLabelText('Choose a file').getAttribute('accept')).toBe('.json,application/json,.csv,.zip');
    cleanup();
    await mount(EMPTY_SNAPSHOT);
    expect(screen.queryByText(/^Exchange exports/)).toBeNull();
  });

  it.each([
    [
      'a ZIP file the import cannot open',
      'PK\u0003\u0004rest',
      'Proof of Calm cannot open this ZIP file, so it was not read. Open it on your device, then choose a CSV file ' +
        'inside it, or export it again from the exchange.',
    ],
    [
      "Kraken's Trades export",
      trades,
      "This is Kraken's Trades export. Export the Ledgers from Kraken instead, then import that file.",
    ],
    [
      'a ledger with no refid column',
      header.replace('"refid",', ''),
      'This Kraken ledger is missing the refid column, so it was not read. Export the Ledgers again with every field.',
    ],
    [
      'a ledger with no refid and fee columns',
      header.replace('"refid",', '').replace('"fee",', ''),
      'This Kraken ledger is missing the refid and fee columns, so it was not read. Export the Ledgers again with ' +
        'every field.',
    ],
    [
      'a ledger with no rows',
      `${header}\n\n`,
      'This Kraken ledger has no rows, so nothing was imported. Export the Ledgers again for a period with ' +
        'transactions.',
    ],
  ])('%s: the alert names it and takes the focus, with a plan or none', async (_, text, words) => {
    await mount(fixtureSnapshot());
    await pick(text);
    await alerted(words);
    cleanup();
    await mount(EMPTY_SNAPSHOT);
    await pick(text);
    await alerted(words);
  });

  it('a Kraken ledger with no plan asks for a plan first, and offers no import', async () => {
    await mount(EMPTY_SNAPSHOT);
    await pick(KRAKEN_OCTOBER);
    await alerted(
      'This Kraken ledger needs a plan for its coins, currency, and months. Set up a plan, then choose the file again.',
    );
    expect(screen.queryByRole('button', { name: /^Import/ })).toBeNull();
  });

  it('a Kraken ledger with a plan opens its preview, whose heading takes the focus, and imports it', async () => {
    const planStore = memoryPlanStore(fixtureSnapshot());
    await mount(fixtureSnapshot(), planStore);
    await pick(KRAKEN_OCTOBER);
    const heading = screen.getByRole('heading', { name: 'What this file adds' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(screen.queryByRole('alert')).toBeNull();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Import 5 entries' })));
    const result = screen.getByRole('status');
    await waitFor(() => expect(result.textContent).toBe('Entries added: 5.'));
    await waitFor(() => expect(document.activeElement).toBe(result));
    expect(screen.queryByRole('heading', { name: 'What this file adds' })).toBeNull();
    expect(liveEntries((await planStore.load()).entries).filter((e) => e.source === 'import-csv')).toHaveLength(5);
  });

  it('a chosen ZIP of a Kraken ledger opens the preview of its CSV file', async () => {
    await mount(fixtureSnapshot());
    await pick(zipOf([{ name: 'kraken/ledgers.csv', data: KRAKEN_OCTOBER }]));
    const heading = await screen.findByRole('heading', { name: 'What this file adds' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(screen.getByText(/^kraken-ledgers\.csv: a Kraken ledger of 9 rows/)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    [
      'two CSV files',
      [
        { name: 'a.csv', data: KRAKEN_OCTOBER },
        { name: 'b.csv', data: KRAKEN_OCTOBER },
      ],
      'zip-several-csv',
    ],
    ['no CSV file', [{ name: 'ledgers.txt', data: KRAKEN_OCTOBER }], 'zip-no-csv'],
  ] as const)('a ZIP of %s has its alert, which names no file in it', async (_, entries, key) => {
    await mount(fixtureSnapshot());
    await pick(zipOf(entries));
    await alerted(settings.data.exchange.problem[key]);
  });

  it('a chosen ZIP it cannot open says so and gives a step; a pasted ZIP keeps the line to open it', async () => {
    await mount(fixtureSnapshot());
    await pick(zipOf([{ name: 'ledgers.csv', data: KRAKEN_OCTOBER, flags: 1 }]));
    await alerted(
      'Proof of Calm cannot open this ZIP file, so it was not read. Open it on your device, then choose a CSV file ' +
        'inside it, or export it again from the exchange.',
    );
    cleanup();
    await mount(fixtureSnapshot());
    await paste('PK\u0003\u0004rest');
    await alerted('This is a ZIP file. Open it, then choose the CSV file inside.');
  });

  it('a ZIP whose CSV file is over the limit has its alert, the figure kept with its unit', async () => {
    await mount(fixtureSnapshot());
    await pick(zipOf([{ name: 'ledgers.csv', data: KRAKEN_OCTOBER, size: IMPORT_MAX_BYTES + 1 }]));
    await alerted(
      'The CSV file in this ZIP is larger than 50 MB, so it was not read. Export a shorter period from the ' +
        'exchange, then choose the new file.',
    );
  });

  it('Cancel closes the preview, writes nothing and gives the focus back to Choose a file', async () => {
    const planStore = memoryPlanStore(fixtureSnapshot());
    await mount(fixtureSnapshot(), planStore);
    const before = await planStore.load();
    await pick(KRAKEN_OCTOBER);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('heading', { name: 'What this file adds' })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Choose a file' }));
    expect(await planStore.load()).toStrictEqual(before);
  });
});
