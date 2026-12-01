import type { Coin, CoinId, Plan } from '@proofofcalm/core';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent } from 'storybook/test';
import { createNumberInput } from '../../../lib/format';
import { fixtureSnapshot } from '../../../lib/services/fixtures';
import { type CoinSplitValue, coinSplit, readShares } from '../lib/split';
import { CoinEditor, type CoinEditorProps } from './coin-editor';

// The coin editor held as a host holds it, with the issues of coinSplit in en-GB: the fixture's split,
// a split off 100, a single coin, the list shown in full, a search with no match, a host with no plan
// and a note, and a line under each coin to add (the simulator's); the test projects render each at 360 and
// 1280 px, light and dark, with axe.

const plan = fixtureSnapshot().plan as Plan;
const [BTC, ETH] = plan.coins as [Coin, Coin];
const catalogue = [
  BTC,
  ETH,
  { id: 'SOL', name: 'Solana', geckoId: 'solana', decimals: 4 },
  { id: 'LINK', name: 'Chainlink', geckoId: 'chainlink', decimals: 4 },
] as Coin[];
const english = createNumberInput('en-GB');
const shares = (entries: Record<string, string>) => entries as Record<CoinId, string>;

function Host({
  initial,
  notes,
  describe,
  requestAddress = null,
  reviewed = null,
}: {
  initial: CoinSplitValue;
  notes?: CoinEditorProps['notes'];
  describe?: CoinEditorProps['describe'];
  requestAddress?: string | null;
  reviewed?: string | null;
}) {
  const [value, setValue] = useState(initial);
  const result = coinSplit(plan, value, english);
  return (
    <CoinEditor
      value={value}
      catalogue={catalogue}
      issues={result.ok ? [] : result.error}
      onChange={setValue}
      notes={notes}
      describe={describe}
      requestAddress={requestAddress}
      reviewed={reviewed}
    />
  );
}

const meta = {
  title: 'Features/Plan/CoinEditor',
  component: Host,
  args: { initial: { coins: [BTC, ETH], shares: shares({ BTC: '70', ETH: '30' }) } },
} satisfies Meta<typeof Host>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Split: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('group', { name: 'Coins & split' })).toBeVisible();
    await expect(canvas.queryByText('Make the shares add up to 100 %.')).toBeNull();
  },
};

export const OffHundred: Story = {
  args: { initial: { coins: [BTC, ETH], shares: shares({ BTC: '70', ETH: '20' }) } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Make the shares add up to 100 %.')).toBeVisible();
  },
};

// Names of three lengths: each label runs across the row, and under it every share field has one width
// and one left edge, with Remove after it, whatever the length of the Remove label.
export const ThreeCoins: Story = {
  args: {
    initial: {
      coins: [BTC, ETH, catalogue[3] as Coin],
      shares: shares({ BTC: '50', ETH: '30', LINK: '20' }),
    },
  },
  play: async ({ canvas }) => {
    const fields = canvas.getAllByRole('textbox');
    await expect(fields).toHaveLength(3);
    const boxes = fields.map((field) => field.getBoundingClientRect());
    for (const box of boxes) {
      await expect(box.width).toBe(boxes[0]?.width);
      await expect(box.left).toBe(boxes[0]?.left);
    }
    for (const name of ['Bitcoin', 'Ethereum', 'Chainlink']) {
      const field = canvas.getByRole('textbox', { name: `${name} share (%)` });
      const label = canvas.getByText(`${name} share (%)`);
      const remove = canvas.getByRole('button', { name: `Remove ${name}` });
      const own = field.getBoundingClientRect();
      // The label sits above the field and the button, not beside them.
      await expect(label.getBoundingClientRect().bottom).toBeLessThanOrEqual(own.top);
      await expect(remove.getBoundingClientRect().left).toBeGreaterThan(own.right);
      await expect(remove.getBoundingClientRect().top).toBeGreaterThanOrEqual(own.top);
    }
    // Wide enough for the largest share in the numeral style.
    const first = fields[0] as HTMLInputElement;
    await userEvent.clear(first);
    await userEvent.type(first, '100');
    await expect(first.scrollWidth).toBeLessThanOrEqual(first.clientWidth);
  },
};

export const OneCoin: Story = {
  args: { initial: { coins: [BTC], shares: shares({ BTC: '100' }) } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Remove Bitcoin' })).toBeNull();
    const search = canvas.getByRole('searchbox', { name: 'Find a coin' });
    await userEvent.type(search, 'eth');
    await expect(canvas.getByRole('status')).toHaveTextContent('1 coin matches.');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Ethereum (ETH)' }));
    await expect(canvas.getByRole('textbox', { name: 'Ethereum share (%)' })).toHaveFocus();
    await expect(search).toHaveValue('');
  },
};

// The full list unfolded under Show all, a chosen coin found by the search as a line, and the rule open,
// dated by the last review.
export const ShowAll: Story = {
  render: (args) => <Host initial={args.initial} reviewed="2027-01-05" />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show all 2 coins' }));
    await expect(canvas.getByRole('list', { name: 'Coins to add' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Add Chainlink (LINK)' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Hide the list of coins' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Find a coin' }), 'bit');
    await expect(canvas.getByRole('list', { name: 'Matching coins' })).toBeVisible();
    await expect(canvas.getByText('Bitcoin (BTC) is in your plan.')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Show the rule' }));
    await expect(canvas.getByText(/^The list holds about 100 crypto-assets/u)).toHaveTextContent(
      /most recently on 5\sJan\s2027\.$/u,
    );
  },
};

// No coin matches: the line names the query, the rule line stays, and with an address set the email link.
export const NoMatch: Story = {
  render: (args) => <Host initial={args.initial} requestAddress="coins@example.org" />,
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Find a coin' }), 'xmr');
    await expect(canvas.getByRole('status')).toHaveTextContent('No coin in the list matches “xmr”.');
    await expect(canvas.getByText('Missing a coin? The list follows one rule.')).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Ask for a coin by email (coins@example.org)' })).toHaveAttribute(
      'href',
      'mailto:coins@example.org?subject=Coin%20request%3A%20xmr',
    );
  },
};

// A host with no plan, as the simulator: its issues from readShares, and the sole coin can go too.
function NoPlanHost({ initial }: { initial: CoinSplitValue }) {
  const [value, setValue] = useState(initial);
  const result = readShares(value, english);
  return (
    <CoinEditor
      value={value}
      catalogue={catalogue}
      issues={result.ok ? [] : result.error}
      onChange={setValue}
      allowEmpty
    />
  );
}

export const EmptyAllowed: Story = {
  args: { initial: { coins: [BTC], shares: shares({ BTC: '100' }) } },
  render: (args) => <NoPlanHost initial={args.initial} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Bitcoin' }));
    await expect(canvas.queryAllByRole('textbox')).toHaveLength(0);
    await expect(canvas.getByText('Make the shares add up to 100 %.')).toBeVisible();
    await expect(canvas.getByRole('searchbox', { name: 'Find a coin' })).toHaveFocus();
  },
};

// A host's line under one coin's row, as the simulator's on a coin with no closes; it describes that share.
export const WithNote: Story = {
  args: {
    initial: { coins: [BTC, catalogue[2] as Coin], shares: shares({ BTC: '70', SOL: '30' }) },
    notes: { ['SOL' as CoinId]: 'No reference closes for Solana yet. Set its share to 0 to simulate the other coins.' },
  },
  play: async ({ canvas }) => {
    const note = canvas.getByText(
      'No reference closes for Solana yet. Set its share to 0 to simulate the other coins.',
    );
    await expect(note).toBeVisible();
    const field = canvas.getByRole('textbox', { name: 'Solana share (%)' });
    await expect(field.getAttribute('aria-describedby')?.split(' ')).toContain(note.id);
  },
};

// The simulator's line under each coin to add, its button's description.
export const WithDescriptions: Story = {
  args: {
    describe: (coin) => (coin.id === 'SOL' ? 'No reference closes yet' : 'Reference closes from 22 Aug 2019'),
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Show all 2 coins' }));
    await expect(canvas.getByRole('button', { name: 'Add Solana (SOL)' })).toHaveAccessibleDescription(
      'No reference closes yet',
    );
    await expect(canvas.getByRole('button', { name: 'Add Chainlink (LINK)' })).toHaveAccessibleDescription(
      'Reference closes from 22 Aug 2019',
    );
  },
};
