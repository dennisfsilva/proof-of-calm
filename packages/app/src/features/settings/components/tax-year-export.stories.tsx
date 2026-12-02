import { loadRules } from '@proofofcalm/content';
import type { Plan } from '@proofofcalm/core';
import type { DatasetIndex } from '@proofofcalm/data';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, waitFor, type within } from 'storybook/test';
import { loadFileCloses } from '../../../lib/closes/file-closes';
import { loadDatasetIndex } from '../../../lib/closes/reference-closes';
import type { Snapshot } from '../../../lib/ports';
import { fixtureNowMs, fixtureSnapshot } from '../../../lib/services/fixtures';
import { createTestServices, recordingPlatform } from '../../../lib/services/testing';
import { closesFetcher } from '../fixtures/tax-year-closes';
import { TaxYearExport } from './tax-year-export';

// The tax-year export under Your data over the fixture plan in Portugal (the running 2026 chosen), the same plan
// in the United Kingdom with the select open (its years across two calendar years), in France and in the
// Netherlands (each downloading its own file over synthetic closes), France's line on the reference closes with a
// coin the index lacks, a device that saves no file, a plan with no entries and a device
// without the country's rules; the test projects of vitest.config.ts render each at 360 and 1280 px, light and
// dark, with axe.

const nowMs = fixtureNowMs('buy');
const fixture = fixtureSnapshot();
const withPlan = (patch: Partial<Plan>, entries = fixture.entries): Snapshot => ({
  ...fixture,
  plan: { ...(fixture.plan as Plan), ...patch },
  entries,
});
const at = (snapshot: Snapshot, options: Parameters<typeof createTestServices>[0] = {}) => ({
  services: () => createTestServices({ snapshot, nowMs, rules: loadRules, ...options }),
});

const meta = {
  title: 'Features/Settings/TaxYearExport',
  component: TaxYearExport,
  parameters: { path: '/settings', ...at(fixture) },
  // The synthetic closes and index of fixtures/tax-year-closes.ts, never the site's files.
  args: {
    loadCloses: (coins, currency) => loadFileCloses(coins, currency, closesFetcher()),
    loadIndex: () => loadDatasetIndex(closesFetcher()),
  },
} satisfies Meta<typeof TaxYearExport>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Portugal: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('combobox', { name: 'Tax year' })).toHaveTextContent('2026 (still running)');
    await expect(canvas.getByRole('button', { name: 'Export tax-year CSV' })).toBeVisible();
  },
};

export const UnitedKingdom: Story = {
  parameters: at(withPlan({ country: 'GB' as Plan['country'], payCurrency: 'GBP', displayCurrency: 'GBP' })),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('combobox', { name: 'Tax year' }));
    // The popup is portalled outside the canvas.
    const options = (await screen.findAllByRole('option')).map((option) => option.textContent);
    await expect(options).toEqual(['2026 to 2027 (still running)', '2025 to 2026']);
  },
};

const downloads = (country: 'FR' | 'NL', firstColumns: string) => {
  const platform = recordingPlatform();
  return {
    parameters: at(withPlan({ country: country as Plan['country'] }), { platform }),
    play: async ({ canvas }: { canvas: ReturnType<typeof within> }) => {
      await expect(await canvas.findByRole('combobox', { name: 'Tax year' })).toHaveTextContent('2026 (still running)');
      await userEvent.click(canvas.getByRole('button', { name: 'Export tax-year CSV' }));
      await waitFor(() =>
        expect(platform.calls.downloads.at(-1)?.name).toBe(`proof-of-calm-tax-year-2026-${country}-2026-10-20.csv`),
      );
      await expect(platform.calls.downloads.at(-1)?.content).toContain(`

row,${firstColumns}`);
    },
  };
};

export const France: Story = downloads('FR', 'cession,date,coin');

export const Netherlands: Story = downloads('NL', 'coin,units_on_01-01');

/** A synthetic index that holds BTC up to 2026-11-30 and no ETH. */
const BTC_ONLY: DatasetIndex = {
  currency: 'EUR',
  coins: [{ coin: 'BTC', first: '2025-12-31', last: '2026-11-30' }],
} as DatasetIndex;

export const ReferenceClosesLine: Story = {
  parameters: at(withPlan({ country: 'FR' as Plan['country'] })),
  args: { loadIndex: async () => ({ ok: true, value: BTC_ONLY }) },
  play: async ({ canvas }) => {
    const line = await canvas.findByText(/^The file's values are estimates from reference closes, which/u);
    await expect(line).toHaveTextContent(
      /no reference closes for ETH, so its value cells are empty\. Every other coin in your log has reference closes to at least 30\sNov\s2026\.$/u,
    );
    await expect(line).toBeVisible();
  },
};

export const NotSaved: Story = {
  parameters: at(fixture, { platform: { ...recordingPlatform(), download: async () => false } }),
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Export tax-year CSV' }));
    await waitFor(() =>
      expect(canvas.getByRole('alert')).toHaveTextContent('The file was not saved. Export again to keep a copy.'),
    );
  },
};

export const NoEntries: Story = {
  parameters: at(withPlan({}, [])),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('No entries yet, so there is no tax year to export.')).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

export const RulesNotLoaded: Story = {
  parameters: at(fixture, { rules: async () => null }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^Your country's rules are not loaded on this device\./u)).toBeVisible();
    await expect(canvas.queryByRole('combobox')).toBeNull();
  },
};
