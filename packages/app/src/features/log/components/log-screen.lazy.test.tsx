// @vitest-environment jsdom
import { Toaster } from '@proofofcalm/ui/components/toast';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../../lib/i18n';
import type { Snapshot } from '../../../lib/ports';
import { ServicesProvider } from '../../../lib/services';
import { fixtureNowMs, fixtureSnapshot } from '../../../lib/services/fixtures';
import { createTestServices, preloadLazyModules } from '../../../lib/services/testing';
import errors from '../../../messages/en/errors.json';
import log from '../../../messages/en/log.json';
import shell from '../../../messages/en/shell.json';
import { LogScreen } from './log-screen';

// The Log's sheets load on first use, not with the screen (#644): their forms are not part of /log's first paint.
// This file imports neither sheet, so the flags below say whether the screen's own module graph loaded one.

const loaded = vi.hoisted(() => ({ entry: false, move: false }));
vi.mock('./entry-sheet', async (original) => {
  loaded.entry = true;
  return original();
});
vi.mock('./move-sheet', async (original) => {
  loaded.move = true;
  return original();
});
vi.mock('@proofofcalm/content', async (original) =>
  (await import('../../../lib/services/testing-modules')).profilesInMemory(
    await original<typeof import('@proofofcalm/content')>(),
  ),
);
await preloadLazyModules();

beforeEach(() => {
  vi.spyOn(document, 'hasFocus').mockReturnValue(true);
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function mount(snapshot: Snapshot = fixtureSnapshot()) {
  const services = createTestServices({ snapshot, nowMs: fixtureNowMs('buy') });
  await act(() => services.start());
  render(
    <ServicesProvider services={services}>
      <I18nProvider messages={{ errors, log, shell }}>
        <Toaster closeLabel="Close" toastManager={services.toasts}>
          <LogScreen />
        </Toaster>
      </I18nProvider>
    </ServicesProvider>,
  );
}

// Runs first: once a sheet has loaded, the module stays loaded for the rest of the file.
it('loads neither sheet with the screen', async () => {
  await mount();
  expect(screen.getByRole('heading', { level: 1, name: 'Log' })).toBeTruthy();
  expect(loaded).toEqual({ entry: false, move: false });
});

describe('LogScreen sheets', () => {
  // The modules load before these tests, outside their timeout, so a findBy waits on React's lazy step and the
  // render, not on Vite's first transform (seconds under load).
  beforeAll(() => preloadLazyModules([() => import('./entry-sheet'), () => import('./move-sheet')]));

  it('opens the move sheet through its lazy step and gives the focus back to the button', async () => {
    await mount();
    const button = screen.getByRole('button', { name: 'Log coins you moved' });
    button.focus();
    fireEvent.click(button);
    const dialog = await screen.findByRole('dialog', { name: 'Log coins you moved' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await vi.waitFor(() => expect(document.activeElement).toBe(button));
  });

  it("opens the entry sheet from a row's Edit and gives the focus back to it", async () => {
    await mount();
    const [newest] = screen.getAllByRole('button', { expanded: false }) as [HTMLElement];
    fireEvent.click(newest);
    const edit = screen.getByRole('button', { name: 'Edit entry' });
    edit.focus();
    fireEvent.click(edit);
    const dialog = await screen.findByRole('dialog', { name: 'Edit the entry' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await vi.waitFor(() => expect(document.activeElement).toBe(edit));
  });

  it("moves the focus to the heading when the skip's Undo runs", async () => {
    await mount();
    fireEvent.click(screen.getByRole('button', { name: 'Record a purchase' }));
    await screen.findByRole('dialog', { name: 'Log the monthly buy' });
    fireEvent.click(screen.getByRole('button', { name: 'Skip October 2026' }));
    const sheet = await screen.findByRole('dialog', { name: 'Skip October 2026' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Skip October 2026' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    const heading = screen.getByRole('heading', { level: 1, name: 'Log' });
    await vi.waitFor(() => expect(document.activeElement).toBe(heading));
  });
});
