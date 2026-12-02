import { countryRules, loadProfile } from '@proofofcalm/content';
import type { Instant } from '@proofofcalm/core';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import type { Snapshot } from '../../../lib/ports';
import { type FixturePhase, fixtureNowMs, fixtureSnapshot } from '../../../lib/services/fixtures';
import {
  clearRedDay,
  createTestServices,
  FIXTURE_PRICES,
  pricesAt,
  recordingPlatform,
} from '../../../lib/services/testing';
import { TodayScreen } from './today-screen';

// Today over the fixture plan on 20 October 2026 (October's buy is late, so it leads) and on
// 15 March 2030 (in the sell window, the unlogged buys from October 2026 on still open: the phase leads,
// the open months are listed), priced at the story's own time; exported after the last change, so the
// durability line stands where the backup banner would, in a browser tab and in the installed app; with the
// rule-change notice dismissed from the foot; on 20 April 2027, a year after the plan was set up, with the annual
// review at the foot and Later; and before a plan exists. Each phase's plan was reviewed on the story's day, so
// the review stays away but in its own story. The test projects of vitest.config.ts render each at 360 and 1280 px,
// light and dark, with axe.

const portugal = async () => {
  const profile = await loadProfile('PT');
  return profile === null ? null : countryRules(profile);
};

const at = (phase: FixturePhase, lastBackupAt?: Instant, installed = false) => {
  const nowMs = fixtureNowMs(phase);
  const fixture = fixtureSnapshot();
  const reviewed = { ...fixture.prefs, reviewedAt: new Date(nowMs).toISOString() as Instant };
  const prefs = lastBackupAt === undefined ? reviewed : { ...reviewed, lastBackupAt };
  const snapshot: Snapshot = { ...fixture, prefs, prices: pricesAt(FIXTURE_PRICES, nowMs) };
  const platform = recordingPlatform({ installed });
  // No episode under way: the foot settles on the next box once the red-day model answers.
  return {
    services: () => ({ ...createTestServices({ snapshot, nowMs, rules: portugal, platform }), redDay: clearRedDay() }),
  };
};

const meta = {
  title: 'Features/Today/TodayScreen',
  component: TodayScreen,
  parameters: { path: '/today' },
} satisfies Meta<typeof TodayScreen>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Late: Story = {
  parameters: at('buy'),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading', { name: 'October\u00a02026 is still open' })).toBeVisible();
    await expect(canvas.getByRole('list', { name: 'Planned split' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Bought today as planned' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Bought on 5 Oct 2026' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Your plan' })).toBeVisible();
    await expect(await canvas.findByRole('link', { name: 'Export a copy.' })).toBeVisible();
  },
};

export const Exported: Story = {
  parameters: at('buy', '2026-10-01T10:00:00+01:00' as Instant),
  play: async ({ canvas }) => {
    const line = 'Your data lives only in this browser. Install the app or export a copy to keep it.';
    await expect(await canvas.findByText(line)).toBeVisible();
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const ExportedInstalled: Story = {
  parameters: at('buy', '2026-10-01T10:00:00+01:00' as Instant, true),
  play: async ({ canvas }) => {
    const line = 'Your data lives only on this device. Export a copy to keep it.';
    await expect(await canvas.findByText(line)).toBeVisible();
    await expect(canvas.queryByRole('status')).toBeNull();
  },
};

export const SellingWithOpenMonths: Story = {
  parameters: at('sell'),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('heading', { name: 'In the sell window' })).toBeVisible();
    const pending = canvas.getByRole('list', { name: 'Also open' });
    await expect(pending).toHaveTextContent(/October 2026: /u);
    await expect(pending).toHaveTextContent('March 2027: due 5 Mar 2027');
    // On a line of its own, not in a sentence: the 44 px target both ways (docs/DESIGN.md §6).
    const why = canvas.getByRole('button', { name: 'Why? The sell window' }).getBoundingClientRect();
    await expect(Math.min(why.width, why.height)).toBeGreaterThanOrEqual(44);
  },
};

/** A year after the plan was set up, in the hold phase: the annual review stands at the foot, above the backup banner. */
const due = () => {
  const nowMs = Date.parse('2027-04-20T10:00:00Z');
  const fixture = fixtureSnapshot();
  const snapshot: Snapshot = { ...fixture, prices: pricesAt(FIXTURE_PRICES, nowMs) };
  return {
    services: () => ({ ...createTestServices({ snapshot, nowMs, rules: portugal }), redDay: clearRedDay() }),
  };
};

// Later by keyboard: the backup banner takes the foot on the same visit, and the focus goes to the action card's
// heading, which comes into view by the least scroll (docs/DESIGN.md §6).
export const AnnualReviewLater: Story = {
  parameters: due(),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const sentence = 'You set up this plan on 5 Apr 2026. Is it still right? Have the rules changed?';
    await expect(await canvas.findByText(sentence)).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Review the plan' })).toHaveAttribute('href', '/plan/review');
    const later = canvas.getByRole('button', { name: 'Later' });
    const view = canvasElement.ownerDocument.defaultView;
    view?.scrollTo(0, canvasElement.ownerDocument.documentElement.scrollHeight);
    later.focus({ preventScroll: true });
    await userEvent.keyboard('{Enter}');
    await expect(await canvas.findByRole('link', { name: 'Export a copy.' })).toBeVisible();
    const heading = canvasElement.ownerDocument.getElementById('today-action');
    await waitFor(() => expect(heading).toHaveFocus());
    const { top, bottom } = heading?.getBoundingClientRect() ?? { top: -1, bottom: -1 };
    await expect(top).toBeGreaterThanOrEqual(0);
    await expect(bottom).toBeLessThanOrEqual(view?.innerHeight ?? 0);
  },
};

/** The plan has seen no version of Portugal's rules, so the rule-change notice stands at the foot. */
const unseen = () => {
  const nowMs = fixtureNowMs('buy');
  const fixture = fixtureSnapshot();
  const plan = fixture.plan && { ...fixture.plan, countryRuleVersion: 0 };
  const snapshot: Snapshot = { ...fixture, plan, prices: pricesAt(FIXTURE_PRICES, nowMs) };
  return { services: () => createTestServices({ snapshot, nowMs, rules: portugal }) };
};

// Read at the foot, the notice's Dismiss by keyboard puts the focus on the action card's heading, which
// comes into view by the least scroll, however far above the window it was (docs/DESIGN.md §6). The generic
// notice comes behind its own lazy, with the country forms: up to 2.3 s here with four projects at once.
export const RuleNoticeDismissed: Story = {
  parameters: unseen(),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const dismiss = await canvas.findByRole('button', { name: 'Dismiss' }, { timeout: 5000 });
    const view = canvasElement.ownerDocument.defaultView;
    view?.scrollTo(0, canvasElement.ownerDocument.documentElement.scrollHeight);
    dismiss.focus({ preventScroll: true });
    await userEvent.keyboard('{Enter}');
    const heading = canvas.getByRole('heading', { name: 'October 2026 is still open' });
    await waitFor(() => expect(heading).toHaveFocus());
    const { top, bottom } = heading.getBoundingClientRect();
    await expect(top).toBeGreaterThanOrEqual(0);
    await expect(bottom).toBeLessThanOrEqual(view?.innerHeight ?? 0);
  },
};

// Two saved entries could not be read and are still missing, and one a newer build wrote (ADR-0019 Readings,
// 2026-11-26 and "Row shape"): under the title the newer line, then the set-aside line with the Log's link, then the
// action card (docs/DESIGN.md §8).
export const SetAside: Story = {
  parameters: {
    services: () => {
      const nowMs = fixtureNowMs('buy');
      const now = new Date(nowMs).toISOString() as Instant;
      const fixture = fixtureSnapshot();
      const snapshot: Snapshot = {
        ...fixture,
        prefs: { ...fixture.prefs, reviewedAt: now },
        prices: pricesAt(FIXTURE_PRICES, nowMs),
        quarantined: 2,
        newer: { plans: 0, entries: 1 },
        setAside: {
          plans: [],
          entries: [
            { id: 'gone-1', at: now },
            { id: 'gone-2', at: now },
          ],
        },
      };
      return { ...createTestServices({ snapshot, nowMs, rules: portugal }), redDay: clearRedDay() };
    },
  },
  play: async ({ canvas }) => {
    const line = await canvas.findByText(/^2 saved entries could not be read/);
    await expect(line).toBeVisible();
    const newer = canvas.getByText(/^1 entry was saved by a newer version of Proof of Calm/);
    await expect(newer).toBeVisible();
    await expect(canvas.getByRole('heading', { level: 1, name: 'Today' }).nextElementSibling).toBe(newer);
    await expect(newer.nextElementSibling).toBe(line);
    await expect(canvas.getByRole('link', { name: 'Log' })).toBeVisible();
  },
};

export const Empty: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('link', { name: 'Set up a plan' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'import a file' })).toBeVisible();
  },
};
