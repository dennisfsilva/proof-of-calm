import {
  type Entry,
  type ExchangeId,
  type ExchangeImportPlan,
  type ImportRemedies,
  type Instant,
  importRemedies,
  type Plan,
  planExchangeImport,
  readExchangeFile,
} from '@proofofcalm/core';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { fixtureNowMs, fixtureSnapshot } from '../../../lib/services/fixtures';
import { KRAKEN_LEFT_OUT, KRAKEN_OCTOBER, krakenLedger, ONE_TAP_OCTOBER } from '../../../lib/services/kraken.testing';
import { TRADE_REPUBLIC_OCTOBER } from '../../../lib/services/trade-republic.testing';
import { previewModel } from '../model/exchange-preview';
import { exchangeContext } from '../model/import';
import { ExchangeSections, ExchangeSummary } from './exchange-import-sections';

// The exchange import's preview sections over the fixture plan, from synthetic Kraken ledgers and a synthetic Trade
// Republic export (ADR-0056): an import that replaces an estimate, one that fills October's months, one the Log
// records already, one with an item that says to delete its entry and one that does not, one whose rows are all left
// out, a purchase the file cannot show to be part of the starting amount the Log holds, purchases the line asks to
// change the starting amount to, an estimate the file leaves, estimates kept and a claim under half, Trade Republic's rows left out in its words, and a file imported
// before, with nothing to add. Each play opens its sections, so the test projects of
// vitest.config.ts check the open lists at 360 and 1280 px, light and dark, with axe.

const fixture = fixtureSnapshot();
const PLAN = fixture.plan as Plan;
const CONTEXT = exchangeContext('2026-10-20' as Entry['date'], '2026-10-20T10:00:00.000Z' as Instant, 'Europe/Lisbon');
const planOf = (csv: string, entries: readonly Entry[], venue = 'Kraken', plan = PLAN): ExchangeImportPlan => {
  const read = readExchangeFile(csv);
  if (!read.ok) throw new Error('the synthetic ledger reads');
  return planExchangeImport(read.value, { plan, entries }, { venue, addHeld: false }, CONTEXT);
};

const remediesOf = (csv: string, entries: readonly Entry[]) => {
  const read = readExchangeFile(csv);
  if (!read.ok) throw new Error('the synthetic ledger reads');
  return importRemedies(read.value, { plan: PLAN, entries }, false, CONTEXT);
};

function Preview({
  shown,
  exchange = 'kraken',
  remedies,
  plan = PLAN,
}: {
  shown: ExchangeImportPlan;
  exchange?: ExchangeId;
  remedies?: ImportRemedies;
  plan?: Plan;
}) {
  const model = previewModel(shown, shown, remedies);
  return (
    <div className="flex flex-col gap-stack-sm">
      <ExchangeSummary model={model} plan={plan} />
      <ExchangeSections model={model} plan={plan} exchange={exchange} />
    </div>
  );
}

const meta = {
  title: 'Features/Settings/ExchangeImportSections',
  component: Preview,
  parameters: { path: '/settings', snapshot: fixture, nowMs: fixtureNowMs('buy') },
} satisfies Meta<typeof Preview>;

export default meta;

type Story = StoryObj<typeof meta>;

const typed: Entry = {
  ...ONE_TAP_OCTOBER,
  id: 'aaaaaaaa-0000-4000-8000-000000000030' as Entry['id'],
  units: '0.00121' as Entry['units'],
  source: 'manual',
};
const imported = planOf(KRAKEN_OCTOBER, fixture.entries).entries;

export const ReplacesAnEstimate: Story = {
  args: { shown: planOf(KRAKEN_OCTOBER, [...fixture.entries, ONE_TAP_OCTOBER]) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Replaces 1 estimate from Bought as planned.')).toBeVisible();
    for (const name of ['Monthly buys (1)', 'Estimates it replaces (1)', 'Sales (1)', 'Coins added at no cost (1)'])
      await userEvent.click(canvas.getByRole('button', { name }));
    await expect(canvas.getByRole('list', { name: 'Sales (1)' })).toBeVisible();
  },
};

export const FillsTheMonths: Story = {
  args: { shown: planOf(KRAKEN_OCTOBER, fixture.entries) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Monthly buys (3)' }));
    await expect(canvas.getByRole('list', { name: 'Monthly buys (3)' })).toBeVisible();
  },
};

export const RecordedAlready: Story = {
  args: { shown: planOf(KRAKEN_OCTOBER, [...fixture.entries, typed]) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Matching entries in the Log, not added (1)' }));
    await expect(canvas.getByRole('list', { name: 'Matching entries in the Log, not added (1)' })).toBeVisible();
  },
};

// A monthly buy whose row may be deleted to import the file's, with the sentence, and a starting amount without it.
const lump: Entry = {
  ...typed,
  id: 'aaaaaaaa-0000-4000-8000-000000000032' as Entry['id'],
  kind: 'lump',
  coin: 'ETH' as Entry['coin'],
  slot: null,
  amount: '30' as Entry['amount'],
  units: '0.0121' as Entry['units'],
};
const both = [...fixture.entries, typed, lump];

export const RecordedWithAndWithoutTheSentence: Story = {
  args: { shown: planOf(KRAKEN_OCTOBER, both), remedies: remediesOf(KRAKEN_OCTOBER, both) },
  play: async ({ canvas }) => {
    const name = 'Matching entries in the Log, not added (2)';
    await userEvent.click(canvas.getByRole('button', { name }));
    const items = canvas.getAllByRole('listitem').map((item) => item.textContent ?? '');
    const sentence =
      "To import the file's transaction instead, delete that entry in the Log, then choose the file again.";
    await expect(items.map((text) => text.endsWith(sentence))).toEqual([true, false]);
    // Its own line at the end of the item, in the secondary ink.
    await expect(canvas.getByText(sentence)).toHaveClass('block', 'text-ink-2');
  },
};

// A purchase of 30 against October's estimate of 70: under half, the estimate stays beside the monthly buy.
const thirty = krakenLedger([
  ['TK1', '2026-10-05 09:00:00', 'trade', 'EUR', '-30.0000', '0.0800'],
  ['TK1', '2026-10-05 09:00:00', 'trade', 'BTC', '0.0005000000', '0.0000000000'],
]);

export const EstimatesKept: Story = {
  args: { shown: planOf(thirty, [...fixture.entries, ONE_TAP_OCTOBER]) },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/^Keeps 1 estimate from Bought as planned: the purchases imported for its coin and month /),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Estimates it keeps (1)' }));
    await expect(canvas.getByRole('list', { name: 'Estimates it keeps (1)' })).toBeVisible();
  },
};

// The same purchase against a monthly buy of 120 typed by hand: counted as recorded, under half, with no sentence.
const typed120: Entry = { ...typed, amount: '120' as Entry['amount'], units: '0.002' as Entry['units'] };

export const UnderHalf: Story = {
  args: {
    shown: planOf(thirty, [...fixture.entries, typed120]),
    remedies: remediesOf(thirty, [...fixture.entries, typed120]),
  },
  play: async ({ canvas }) => {
    const name = 'Matching entries in the Log, not added (1)';
    await userEvent.click(canvas.getByRole('button', { name }));
    const [item] = canvas.getAllByRole('listitem').map((each) => each.textContent ?? '');
    await expect(item).toMatch(/ is less than half of that entry's amount\.$/);
    await expect(item).not.toMatch(/same month|within \d+ days/);
  },
};

export const LeftOut: Story = {
  args: { shown: planOf(KRAKEN_LEFT_OUT, []) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Nothing to add from this file.')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Left out (11)' }));
    await expect(canvas.getByRole('list', { name: 'Left out (11)' })).toBeVisible();
  },
};

/** Purchases of coins the plan does not list: TON in the list, FLOW outside it, and Kraken's own LIT (ADR-0052). */
const coinsOutside = krakenLedger(
  ['TON', 'FLOW', 'LIT'].flatMap((asset, n) => [
    [`C${n}`, '2026-10-12 09:00:00', 'trade', 'EUR', '-10.0000', '0.0000'] as const,
    [`C${n}`, '2026-10-12 09:00:00', 'trade', asset, '2.0000000000', '0.0000000000'] as const,
  ]),
);

export const CoinsOutsideThePlan: Story = {
  args: { shown: planOf(coinsOutside, fixture.entries) },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Left out (3)' }));
    await expect(canvas.getByText(/^This plan does not list Toncoin \(TON\), so 1 TON transaction/)).toBeVisible();
    await expect(canvas.getByText('FLOW is not in the coin list, so 1 FLOW transaction was left out.')).toBeVisible();
    // FLOW and Kraken's LIT are both outside the list: one rule follows the list, under it.
    await userEvent.click(canvas.getByRole('button', { name: 'Show the rule' }));
    const hide = canvas.getByRole('button', { name: 'Hide the rule' });
    await expect(hide).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText(/^The list holds about 100 crypto-assets/)).toBeVisible();
    // The trigger's focus ring stays whole: its box and the ring around it lie inside every box that clips it.
    const ring = (name: string) => Number(getComputedStyle(hide).getPropertyValue(name).trim().replace(/px$/, ''));
    const left = hide.getBoundingClientRect().left - ring('--focus-offset') - ring('--focus-width');
    for (let box = hide.parentElement; box !== null && box !== canvasElement; box = box.parentElement) {
      if (getComputedStyle(box).overflowX === 'visible') continue;
      await expect(left).toBeGreaterThanOrEqual(box.getBoundingClientRect().left + box.clientLeft);
    }
  },
};

/** Kraken's LIGHTER, the coin list's Lighter (LIT), in a plan whose LIT is Litentry: left out, naming both coins. */
const litentry = {
  ...PLAN,
  coins: [...PLAN.coins, { id: 'LIT', name: 'Litentry', geckoId: 'litentry', decimals: 8 }],
  split: { ...PLAN.split, LIT: '0' },
} as Plan;
const lighter = krakenLedger([
  ['L1', '2026-10-12 09:00:00', 'trade', 'EUR', '-10.0000', '0.0000'],
  ['L1', '2026-10-12 09:00:00', 'trade', 'LIGHTER', '2.0000000000', '0.0000000000'],
]);

export const AnotherCoinUnderItsTicker: Story = {
  args: { shown: planOf(lighter, fixture.entries, 'Kraken', litentry), plan: litentry },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Left out (1)' }));
    await expect(
      canvas.getByText("This plan's LIT is Litentry, not the coin list's Lighter, so 1 LIT transaction was left out."),
    ).toBeVisible();
    await expect(canvas.queryByRole('button', { name: 'Show the rule' })).toBeNull();
  },
};

/** The starting amount the fixture's Log holds in two lumps, and a purchase of 20 Mar the file cannot place. */
const march20 = krakenLedger([
  ['S1', '2026-03-20 09:00:00', 'trade', 'EUR', '-700.0000', '0.0000'],
  ['S1', '2026-03-20 09:00:00', 'trade', 'BTC', '0.0125000000', '0.0000000000'],
]);

export const StartingAmountInTheLog: Story = {
  args: { shown: planOf(march20, fixture.entries) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Left out (1)' }));
    await expect(canvas.getByText(/0,0125 BTC for 700,00 € on 20 Mar 2026/)).toBeVisible();
    // Only the BTC lump, its coin named: the file names no ETH purchase.
    await expect(
      canvas.getByText(/holds the BTC part of your starting amount: 0,0125 BTC for 700,00 € on 5 Apr 2026\.$/),
    ).toBeVisible();
  },
};

/** Both coins bought on 20 Mar as the plan splits its starting amount: the line asks to change the lumps to that day. */
const bothOnMarch20 = krakenLedger([
  ['S1', '2026-03-20 09:00:00', 'trade', 'EUR', '-700.0000', '0.0000'],
  ['S1', '2026-03-20 09:00:00', 'trade', 'BTC', '0.0125000000', '0.0000000000'],
  ['S2', '2026-03-20 10:00:00', 'trade', 'EUR', '-300.0000', '0.0000'],
  ['S2', '2026-03-20 10:00:00', 'trade', 'ETH', '0.1000000000', '0.0000000000'],
]);

export const StartingAmountToChange: Story = {
  args: { shown: planOf(bothOnMarch20, fixture.entries), remedies: remediesOf(bothOnMarch20, fixture.entries) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Left out (1)' }));
    const sentence =
      "If you bought your whole starting amount on 20 Mar 2026, change its date, cost, and units in the Log to the file's. " +
      'Then choose the file again.';
    // Its own line at the end of the item, in the secondary ink.
    await expect(canvas.getByText(sentence)).toHaveClass('block', 'text-ink-2');
  },
};

/** The same day with BTC in two purchases: the line sums them per coin and asks for that date and those totals. */
const fillsOnMarch20 = krakenLedger([
  ['S1', '2026-03-20 09:00:00', 'trade', 'EUR', '-420.0000', '0.0000'],
  ['S1', '2026-03-20 09:00:00', 'trade', 'BTC', '0.0075000000', '0.0000000000'],
  ['S2', '2026-03-20 15:00:00', 'trade', 'EUR', '-280.0000', '0.0000'],
  ['S2', '2026-03-20 15:00:00', 'trade', 'BTC', '0.0050000000', '0.0000000000'],
  ['S3', '2026-03-20 10:00:00', 'trade', 'EUR', '-300.0000', '0.0000'],
  ['S3', '2026-03-20 10:00:00', 'trade', 'ETH', '0.1000000000', '0.0000000000'],
]);

export const StartingAmountInFills: Story = {
  args: { shown: planOf(fillsOnMarch20, fixture.entries), remedies: remediesOf(fillsOnMarch20, fixture.entries) },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Left out (1)' }));
    await expect(
      canvas.getByText(
        /The file's purchases on 20 Mar 2026 add up to 0,0125 BTC for 700,00 € and 0,10 ETH for 300,00 €\./,
      ),
    ).toBeVisible();
    const sentence =
      'If you bought your whole starting amount on 20 Mar 2026, change it in the Log to that date and those totals. ' +
      'Then choose the file again.';
    await expect(canvas.getByText(sentence)).toHaveClass('block', 'text-ink-2');
  },
};

// October's one-tap estimate and a purchase the file adds on 19 Oct as an extra buy: the estimate line, worded from a
// line given by hand (the core's tests reach it from files and Logs).
const lateBuy = planOf(
  krakenLedger([
    ['L1', '2026-10-19 09:00:00', 'trade', 'EUR', '-70.0000', '0.0000'],
    ['L1', '2026-10-19 09:00:00', 'trade', 'BTC', '0.0011000000', '0.0000000000'],
  ]),
  fixture.entries,
);
const lateLine = {
  estimates: [ONE_TAP_OCTOBER],
  month: '2026-10' as Entry['slot'] & string,
  date: '2026-10-19' as Entry['date'],
  added: lateBuy.entries.map((entry) => ({ ...entry, kind: 'extra' as const, slot: null })),
  other: null,
} as ImportRemedies['estimates'][number];

export const EstimateLeftInTheLog: Story = {
  args: { shown: lateBuy, remedies: { recorded: new Set(), starting: null, estimates: [lateLine] } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/Your BTC estimate from Bought as planned for October 2026 stays in the Log/),
    ).toBeVisible();
    await expect(canvas.getByText(/^If it was your monthly buy for October 2026, change the estimate/)).toBeVisible();
  },
};

export const TradeRepublicLeftOut: Story = {
  args: { shown: planOf(TRADE_REPUBLIC_OCTOBER, [], 'Trade Republic'), exchange: 'trade-republic' },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Left out (9)' }));
    await expect(canvas.getByText(/Saveback cash credit, not imported/)).toBeVisible();
    await expect(canvas.getByText(/are a trade and its cancellation/)).toBeVisible();
  },
};

export const NothingToAdd: Story = {
  args: { shown: planOf(KRAKEN_OCTOBER, [...fixture.entries, ...imported]) },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Nothing to add from this file.')).toBeVisible();
    await expect(canvas.getByText('Imported earlier, not added: 5.')).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};
