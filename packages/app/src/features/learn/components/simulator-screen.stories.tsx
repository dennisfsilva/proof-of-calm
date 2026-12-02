import { addDays, type CalendarDate, type CoinId, type Result } from '@proofofcalm/core';
import type { Dataset, DatasetIndex } from '@proofofcalm/data';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import type { ClosesFailure } from '../../../lib/closes/reference-closes';
import { fixtureSnapshot } from '../../../lib/services/fixtures';
import { SimulatorScreen } from './simulator-screen';

// The simulator's route in each state, its closes stubbed through the screen's `load` prop, so no story fetches:
// still asked, not published yet, failed (offline and invalid) with Reload, the form over BTC's file, an added
// coin with no closes, the picker's lines from the dataset's index (`loadIndex`, a 404 elsewhere), Decred alone, a
// run with its result, a run over Kraken's closes alone, and a fill from the plan. Synthetic closes only (ADR-0036, Reading
// of 2026-11-27). The test projects of vitest.config.ts render each at 360 and 1280 px, light and dark, with axe.

type Loaded = Result<Dataset, ClosesFailure>;
type Load = (coin: CoinId) => Promise<Loaded>;

/**
 * Sixty synthetic days of a coin from 2 Mar 2026, rising 1 a day from 100: not closes of any exchange. Two sources a
 * day, or with `kraken` each day Kraken's close alone, as most of the published days are.
 */
const dataset = (coin: CoinId, kraken = false): Dataset =>
  ({
    coin,
    currency: 'EUR',
    days: Array.from({ length: 60 }, (_, index) => ({
      date: addDays('2026-03-02' as CalendarDate, index),
      close: String(100 + index),
      ...(kraken ? { sources: 1, only: 'kraken' } : { sources: 2 }),
    })),
  }) as Dataset;

const settled =
  (result: Loaded): Load =>
  async () =>
    result;
const failed = (kind: ClosesFailure['kind']) => settled({ ok: false, error: { kind } });
/** Every coin's file a dataset of that coin, but ETH's, which answers as given. */
const files =
  (eth?: Loaded): Load =>
  async (coin) =>
    (coin === 'ETH' ? eth : undefined) ?? { ok: true, value: dataset(coin) };

const FAILED = 'The price history could not be loaded. Check your connection, then reload the page.';
const CREDIT = 'Reference closes derived from Kraken and Bitstamp public data';
const RUN = { name: 'Run the simulation' };

type LoadIndex = () => Promise<Result<DatasetIndex, ClosesFailure>>;
/** The index's 404, as the hosts answer before they serve the dataset: no picker lines. */
const noIndex: LoadIndex = async () => ({ ok: false, error: { kind: 'unpublished' } });
/** An index of BTC and ETH, so DCR reads as a coin with no closes yet. */
const index: LoadIndex = async () => ({
  ok: true,
  value: {
    currency: 'EUR',
    coins: [
      { coin: 'BTC' as CoinId, first: '2013-09-10' as CalendarDate, last: '2026-11-30' as CalendarDate },
      { coin: 'ETH' as CoinId, first: '2016-05-23' as CalendarDate, last: '2026-11-30' as CalendarDate },
    ],
  },
});

const meta = {
  title: 'Features/Learn/SimulatorScreen',
  component: SimulatorScreen,
  args: { loadIndex: noIndex },
  parameters: { path: '/learn/simulator' },
  decorators: [
    (Story) => (
      <div className="mx-auto flex w-full max-w-reading flex-col gap-stack-lg px-gutter py-stack-lg">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SimulatorScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The closes are still asked for: a load that never settles. */
export const Loading: Story = {
  args: { load: () => new Promise<Loaded>(() => undefined) },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: 'Simulator' })).toBeVisible();
    await expect(canvas.getByTestId('simulator-result')).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.queryByRole('button', { name: 'Reload' })).toBeNull();
  },
};

export const Unpublished: Story = {
  args: { load: failed('unpublished') },
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText('The price history the simulator runs on is not published yet.'),
    ).toBeVisible();
    await expect(canvas.getByTestId('simulator-result')).toHaveAttribute('aria-busy', 'false');
    await expect(canvas.queryByRole('button', { name: 'Reload' })).toBeNull();
    await expect(canvas.queryByRole('button', RUN)).toBeNull();
    await expect(canvas.queryByText(CREDIT)).toBeNull();
  },
};

/** The site could not be reached; Reload goes to the stories' recording platform. */
export const FailedOffline: Story = {
  args: { load: failed('offline') },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(FAILED)).toBeVisible();
    const reload = canvas.getByRole('button', { name: 'Reload' });
    await expect(reload).toBeVisible();
    await userEvent.click(reload);
    await expect(canvas.queryByText(CREDIT)).toBeNull();
  },
};

/** The file answered but is not this coin's dataset: worded as the offline failure. */
export const FailedInvalid: Story = {
  args: { load: failed('invalid') },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(FAILED)).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Reload' })).toBeVisible();
    await expect(canvas.queryByText(/^Data from/)).toBeNull();
  },
};

/** BTC's file loaded: the form, the data's first day under the start, and no credit until a run. */
export const Data: Story = {
  args: { load: files() },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Data from 2 Mar 2026, the first day with Kraken's close.")).toBeVisible();
    await expect(canvas.getByRole('button', RUN)).toBeVisible();
    await expect(canvas.queryByText(CREDIT)).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Reload' })).toBeNull();
  },
};

/** ETH's file is not published: its row says so, and the run focuses its share. */
export const CoinWithoutCloses: Story = {
  args: { load: files({ ok: false, error: { kind: 'unpublished' } }) },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Find a coin' }), 'Ethereum');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Ethereum (ETH)' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Ethereum share (%)' }), '100');
    await userEvent.type(canvas.getByRole('textbox', { name: 'Monthly amount (EUR)' }), '100');
    await userEvent.click(canvas.getByRole('button', RUN));
    await expect(await canvas.findByText(/^No reference closes for Ethereum yet\. Set/)).toBeVisible();
    await expect(canvas.getByRole('textbox', { name: 'Ethereum share (%)' })).toHaveFocus();
  },
};

/** With the dataset's index: each coin to add carries its first close, or says it has none yet. */
export const PickerFromIndex: Story = {
  args: { load: files(), loadIndex: index },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /^Show all/ }));
    await expect(canvas.getByRole('button', { name: 'Add Bitcoin (BTC)' })).toHaveAccessibleDescription(
      /^Reference closes from 10\sSept\s2013$/u,
    );
    await expect(canvas.getByRole('button', { name: 'Add Decred (DCR)' })).toHaveAccessibleDescription(
      'No reference closes yet',
    );
  },
};

/** Decred alone at 100 %: its own line is the run's only error, with no date error under the empty dates (20b). */
export const DecredAlone: Story = {
  args: {
    load: async (coin) =>
      coin === 'DCR' ? { ok: false, error: { kind: 'unpublished' } } : { ok: true, value: dataset(coin) },
    loadIndex: index,
  },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Find a coin' }), 'Decred');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Decred (DCR)' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Decred share (%)' }), '100');
    await userEvent.type(canvas.getByRole('textbox', { name: 'Monthly amount (EUR)' }), '100');
    await userEvent.click(canvas.getByRole('button', RUN));
    await expect(await canvas.findByText(/^No reference closes for Decred yet\. Set/)).toBeVisible();
    await expect(canvas.queryByText('Choose a full date: day, month, and year.')).toBeNull();
  },
};

/** A run: the result under its heading, which takes the focus, with the one credit. */
export const Ran: Story = {
  args: { load: files() },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Find a coin' }), 'Bitcoin');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Bitcoin (BTC)' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Bitcoin share (%)' }), '100');
    await userEvent.type(canvas.getByRole('textbox', { name: 'Monthly amount (EUR)' }), '100');
    await userEvent.click(canvas.getByRole('button', RUN));
    await expect(await canvas.findByRole('heading', { level: 2, name: 'Result' })).toHaveFocus();
    await expect(canvas.getAllByText(CREDIT)).toHaveLength(1);
  },
};

/** A run over BTC's file of Kraken's closes alone: the one credit names Kraken alone. */
export const RanOnKrakenCloses: Story = {
  args: { load: async (coin) => ({ ok: true, value: dataset(coin, true) }) },
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByRole('searchbox', { name: 'Find a coin' }), 'Bitcoin');
    await userEvent.click(canvas.getByRole('button', { name: 'Add Bitcoin (BTC)' }));
    await userEvent.type(canvas.getByRole('textbox', { name: 'Bitcoin share (%)' }), '100');
    await userEvent.type(canvas.getByRole('textbox', { name: 'Monthly amount (EUR)' }), '100');
    await userEvent.click(canvas.getByRole('button', RUN));
    await expect(await canvas.findByRole('heading', { level: 2, name: 'Result' })).toHaveFocus();
    await expect(
      canvas.getAllByText("Reference closes: Kraken's own daily closes, from Kraken public data"),
    ).toHaveLength(1);
    await expect(canvas.queryByText(CREDIT)).toBeNull();
  },
};

/** Filled from the stored plan and run: the Portfolio line stands under the result. */
export const FilledFromPlan: Story = {
  args: { load: files() },
  parameters: { snapshot: fixtureSnapshot() },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Fill in from your plan' }));
    await userEvent.click(canvas.getByRole('button', RUN));
    await expect(await canvas.findByText('Your own purchases and their value are on Portfolio.')).toBeVisible();
  },
};
