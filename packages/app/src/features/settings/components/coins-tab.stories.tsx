import type { Plan } from '@proofofcalm/core';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { fixtureNowMs, fixtureSnapshot } from '../../../lib/services/fixtures';
import { CoinsTab } from './coins-tab';

// Settings' Coins & split tab over the fixture plan, a split off 100 refused with the focus on the first
// share, a coin kept while the Log has its entries (Litentry, whose ticker the list holds as Lighter), and the
// empty state; the test projects of vitest.config.ts render each at 360 and 1280 px, light
// and dark, with axe.
const withPlan = { path: '/settings', snapshot: fixtureSnapshot(), nowMs: fixtureNowMs('buy') };

const meta = {
  title: 'Features/Settings/CoinsTab',
  component: CoinsTab,
  parameters: { path: '/settings' },
} satisfies Meta<typeof CoinsTab>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithPlan: Story = {
  parameters: withPlan,
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByLabelText('Bitcoin share (%)')).toHaveValue('70'));
    await expect(canvas.getByLabelText('Ethereum share (%)')).toHaveValue('30');
    // The list stays folded: a coin to add shows once the search finds it (ADR-0052, "The picker").
    await expect(canvas.queryByRole('button', { name: 'Add Solana (SOL)' })).toBeNull();
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Find a coin' }), 'sol');
    await expect(canvas.getByRole('button', { name: 'Add Solana (SOL)' })).toBeVisible();
    await expect(canvas.getByText('Missing a coin? The list follows one rule.')).toBeVisible();
  },
};

export const SplitOff100: Story = {
  parameters: withPlan,
  play: async ({ canvas }) => {
    const ethereum = await canvas.findByLabelText('Ethereum share (%)');
    await userEvent.clear(ethereum);
    await userEvent.type(ethereum, '20');
    await userEvent.click(canvas.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(canvas.getByLabelText('Bitcoin share (%)')).toHaveFocus());
    await expect(canvas.getByText('Make the shares add up to 100 %.')).toBeVisible();
  },
};

/** A DCA plan page file's Litentry joined at 0 % with one purchase: no Remove, the note why, and the list's Lighter. */
const litentry = (() => {
  const snapshot = fixtureSnapshot();
  const plan = snapshot.plan as Plan;
  const coin = { id: 'LIT', name: 'Litentry', geckoId: 'litentry', decimals: 2 } as Plan['coins'][number];
  const [first] = snapshot.entries as [(typeof snapshot.entries)[number]];
  const entry = { ...first, id: '00000000-0000-4000-8000-000000009001' as typeof first.id, coin: coin.id };
  const split = { ...plan.split, [coin.id]: '0' } as Plan['split'];
  return { ...snapshot, plan: { ...plan, coins: [...plan.coins, coin], split }, entries: [...snapshot.entries, entry] };
})();

export const KeptCoin: Story = {
  parameters: { ...withPlan, snapshot: litentry },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByLabelText('Litentry share (%)')).toHaveValue('0'));
    await expect(canvas.queryByRole('button', { name: 'Remove Litentry' })).toBeNull();
    await expect(canvas.getByText(/^Litentry stays in this plan while the Log has its entries/)).toBeVisible();
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Find a coin' }), 'lit');
    await expect(
      canvas.getByText('Lighter (LIT) cannot be added while Litentry, which has the same ticker, is in your plan.'),
    ).toBeVisible();
  },
};

export const NoPlan: Story = {
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByText('No plan yet')).toBeVisible());
  },
};
