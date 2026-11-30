import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { CoinRule } from './coin-rule';

// The rule the coin list follows (ADR-0052, "Missing a coin?"), closed and opened, with and without a request address;
// the test projects render each at 360 and 1280 px, light and dark, with axe.

const meta = {
  title: 'Features/Learn/CoinRule',
  component: CoinRule,
  args: { query: 'FLOW', requestAddress: null, reviewed: null },
} satisfies Meta<typeof CoinRule>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Show the rule' })).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByText(/^The list holds about 100 crypto-assets/u)).toBeNull();
  },
};

// Opened, the trigger says what a second tap does, as the coin editor's list of coins does.
export const Open: Story = {
  args: { query: 'FLOW, MINA, KAVA', requestAddress: 'coins@example.org', reviewed: '2027-01-05' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show the rule' }));
    await expect(canvas.getByRole('button', { name: 'Hide the rule' })).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText(/^The list holds about 100 crypto-assets/u)).toBeVisible();
    await expect(canvas.getByRole('link', { name: /^Ask for a coin by email/u })).toHaveAttribute(
      'href',
      `mailto:coins@example.org?subject=${encodeURIComponent('Coin request: FLOW, MINA, KAVA')}`,
    );
  },
};
