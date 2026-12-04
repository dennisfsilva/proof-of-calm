// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  addDays,
  type CalendarDate,
  type CoinId,
  type Money,
  type Percent,
  type Price,
  type PriceHistory,
  type SimulationInput,
  simulate,
  startDateSensitivity,
} from '@proofofcalm/core';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClosesCredit } from '../../../lib/closes/reference-closes';
import { I18nProvider } from '../../../lib/i18n';
import { ServicesProvider } from '../../../lib/services';
import { createTestServices } from '../../../lib/services/testing';
import closesMessages from '../../../messages/en/closes.json';
import learn from '../../../messages/en/learn.json';
import { headingId } from '../lib/body-elements';
import { buyDayFor, defaultWindow } from '../lib/simulator-dates';
import { SimulationView } from './simulation-view';
import type { WhyLinkProps } from './why-link';

// The simulator's result (docs/EDUCATION.md §7): the path with its table view, the past-performance line and the
// credit under it, the figures, the multiple, the caveat, then the start-date table behind one disclosure. The
// closes are synthetic (ADR-0036, Reading of 2026-11-27), run through the core's simulate.

// The Why? stands in as a button that shows where it points: the sheet's own loading is why-link.test.tsx's.
vi.mock('./why-link', async () => {
  const { createElement } = await import('react');
  return {
    WhyLink: ({ module, section, name }: WhyLinkProps) =>
      createElement(
        'button',
        { type: 'button', 'aria-label': name, 'data-module': module, 'data-section': section },
        'Why?',
      ),
  };
});

const logged = vi.spyOn(console, 'error');
afterEach(() => {
  cleanup();
  const missing = logged.mock.calls.filter((call) => String(call[0]).includes('MISSING_MESSAGE'));
  logged.mockClear();
  expect(missing).toEqual([]);
});

const BTC = 'BTC' as CoinId;

/** Daily closes from `first` for `count` days, the close given by `close(date)`. */
const closes = (first: string, count: number, close: (date: CalendarDate) => string): PriceHistory =>
  Array.from({ length: count }, (_, index) => {
    const date = addDays(first as CalendarDate, index);
    return [date, close(date) as Price] as const;
  });

/** The plan the screen would run by default over one coin's closes: 100 a month from V2's dates. */
function run(history: PriceHistory, feePercent = '0') {
  const range = { first: history[0]?.[0] as CalendarDate, last: history.at(-1)?.[0] as CalendarDate };
  const window = defaultWindow([range]);
  if (window === null) throw new Error('no window');
  const input: SimulationInput = {
    split: { [BTC]: '100' as Percent },
    monthlyAmount: '100' as Money,
    startDate: window.start,
    endDate: window.end,
    buyDay: buyDayFor(window.start),
    feePercent: feePercent as Percent,
    histories: { currency: 'EUR', coins: { [BTC]: history } },
  };
  const simulation = simulate(input);
  if (!simulation.ok) throw new Error(simulation.error.code);
  return { simulation: simulation.value, sensitivity: startDateSensitivity(input), first: window.first };
}

const ETH = 'ETH' as CoinId;

/**
 * A year of 100 a month on the 1st from 1 Jan 2024 over constant closes, split evenly over `coins`; each coin's
 * closes leave out the days `missing` names for it, so a buy due on one of them is a gap of that coin.
 */
function runWithout(missing: Readonly<Partial<Record<CoinId, readonly string[]>>>, coins = [BTC, ETH]) {
  const year = closes('2024-01-01', 366, () => '100');
  const input: SimulationInput = {
    split: Object.fromEntries(coins.map((coin) => [coin, String(100 / coins.length) as Percent])),
    monthlyAmount: '100' as Money,
    startDate: '2024-01-01' as CalendarDate,
    endDate: '2024-12-31' as CalendarDate,
    buyDay: 1,
    histories: {
      currency: 'EUR',
      coins: Object.fromEntries(
        coins.map((coin) => [coin, year.filter(([date]) => !(missing[coin] ?? []).includes(date))]),
      ),
    },
  };
  const simulation = simulate(input);
  if (!simulation.ok) throw new Error(simulation.error.code);
  return {
    simulation: simulation.value,
    sensitivity: startDateSensitivity(input),
    first: '2024-01-01' as CalendarDate,
  };
}

/** A run's currency, whether its closes were converted from euros, and the coins with a day from US dollars. */
type Conversion = { currency: 'EUR' | 'USD'; converted: boolean; usdNames: readonly string[] };
const EURO: Conversion = { currency: 'EUR', converted: false, usdNames: [] };

async function mount(
  result: ReturnType<typeof run>,
  feePercent = '0',
  credit: ClosesCredit = 'mean',
  { currency, converted, usdNames }: Conversion = EURO,
) {
  const services = createTestServices();
  await services.start();
  const view = render(
    <ServicesProvider services={services}>
      <I18nProvider messages={{ learn, closes: closesMessages }}>
        <SimulationView
          simulation={result.simulation}
          sensitivity={result.sensitivity}
          currency={currency}
          closesFrom={result.first}
          feePercent={feePercent as Percent}
          credit={credit}
          converted={converted}
          usdNames={usdNames}
        />
      </I18nProvider>
    </ServicesProvider>,
  );
  return view.container;
}

/** Three years of one close from 1 Jan 2024. */
const FLAT = closes('2024-01-01', 1096, () => '100');
/** Five weeks of closes, the published history's first weeks. */
const WEEKS = closes('2026-11-26', 36, () => '100');

/** The figure under a term of the figures' list. */
const figureOf = (term: string) => screen.getByText(term, { selector: 'dt' }).nextElementSibling?.textContent;

const CAVEAT =
  'Past prices are facts; a simulation of them is not a forecast. Taxes, fees, slippage, and your own behaviour are not in this chart.';
const CAVEAT_FEE =
  'Past prices are facts; a simulation of them is not a forecast. Taxes, slippage, and your own behaviour are not in this chart; fees are in it only as the flat 0.0001% you set.';

/** The credit line per whose closes the range holds (packages/data/DATA-LICENSE.md, Credit); no FX part while EUR-only. */
const CREDIT: Readonly<Record<ClosesCredit, string>> = {
  mean: 'Reference closes derived from Kraken and Bitstamp public data',
  kraken: "Reference closes: Kraken's own daily closes, from Kraken public data",
  mixed:
    "Reference closes derived from Kraken and Bitstamp public data, or Kraken's own close where it is the only one",
};

describe('the simulation view', () => {
  it.each(Object.entries(CREDIT))('credits the closes of a %s range once, with no FX part', async (credit, line) => {
    await mount(run(FLAT), '0', credit as ClosesCredit);
    expect(screen.getAllByText(line, { selector: 'p' })).toHaveLength(1);
    expect(screen.queryByText(/ECB/)).toBeNull();
  });

  // Kraken's US dollar close converted to euros at the ECB's rate (`from: 'USD'`): the ECB is credited in every
  // currency, and its own line follows the credit, before the line on a conversion out of euros.
  const DECRED = 'Decred (cold wallet)';
  // The coin by the name the run's row gave it, as the fill line names it on the same screen (CONTENT-STYLE §3).
  const USD_FIRST = `${DECRED}: Kraken's closes in US dollars, converted to euros at the ECB's reference rate of each day.`;
  const WEEKEND = 'A weekend or holiday uses the last rate before it.';
  const USD_LINE = `${USD_FIRST} ${WEEKEND}`;
  const FROM_EUROS =
    "Converted from euros at the ECB's reference rate of each day; a weekend or holiday uses the last rate before it.";

  it('a euro run over a converted day shows the FX part and the conversion line', async () => {
    const container = await mount(run(FLAT), '0', 'kraken', { currency: 'EUR', converted: false, usdNames: [DECRED] });
    expect(screen.getByText(`${CREDIT.kraken}; FX: ECB reference rates`, { selector: 'p' })).toBeTruthy();
    expect(screen.getByText(USD_LINE, { selector: 'p' })).toBeTruthy();
    expect(screen.queryByText(FROM_EUROS)).toBeNull();
    const text = container.textContent ?? '';
    expect(text.indexOf('FX: ECB reference rates')).toBeLessThan(text.indexOf(USD_LINE));
  });

  // The converted-from-euros line says how a weekend reads, so the line before it leaves its second sentence out.
  it('a dollar run shows the line without its weekend sentence, then the converted-from-euros line', async () => {
    const container = await mount(run(FLAT), '0', 'kraken', { currency: 'USD', converted: true, usdNames: [DECRED] });
    expect(screen.getByText(`${CREDIT.kraken}; FX: ECB reference rates`, { selector: 'p' })).toBeTruthy();
    expect(screen.getByText(USD_FIRST, { selector: 'p' })).toBeTruthy();
    expect(screen.queryByText(/A weekend or holiday/u, { selector: 'p' })).toBeNull();
    const text = container.textContent ?? '';
    const order = [CREDIT.kraken, USD_FIRST, FROM_EUROS].map((part) => text.indexOf(part));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('reads 1.00× at a constant price', async () => {
    await mount(run(FLAT));
    expect(figureOf('Value against money invested')).toBe('1.00×');
    expect(screen.getByText('The value did not fall below an earlier high.', { selector: 'dd' })).toBeTruthy();
  });

  it('reads 0.99× at a constant price with a 1 % fee', async () => {
    await mount(run(FLAT, '1'), '1');
    expect(figureOf('Value against money invested')).toBe('0.99×');
  });

  // A fee above 0 is in the chart, so the caveat says how; at 0 it keeps the sentence that names fees as left out.
  it('words the caveat for a fee of 0 and for a fee above 0', async () => {
    const container = await mount(run(FLAT));
    expect(container.querySelector('[data-slot="card"]')?.textContent).toBe(CAVEAT);
    cleanup();
    const charged = await mount(run(FLAT, '0.0001'), '0.0001');
    expect(charged.querySelector('[data-slot="card"]')?.textContent).toBe(CAVEAT_FEE);
  });

  it('shows the path, its lines, the figures, the multiple, the caveat and the table in that order', async () => {
    const container = await mount(run(FLAT));
    const text = container.textContent ?? '';
    const order = [
      'Show the values as a table',
      'Simulated from ',
      'Past performance is not a reliable indicator of future results.',
      CREDIT.mean,
      'Maximum drawdown',
      'Longest time below an earlier high',
      'Months in loss',
      'Buy days with no close',
      'Value against money invested',
      CAVEAT,
      'Show the plan from 12 start dates as a table',
    ].map((part) => text.indexOf(part));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(screen.getByText(CAVEAT)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Risk disclosure' }).getAttribute('href')).toBe('/risk');
    expect(text).not.toMatch(/annual/i);
  });

  // No hindsight figure without its label (docs/LEGAL.md §6 Q6): the end value is named simulated where it shows.
  it('names the value simulated in the legend and the multiple’s line', async () => {
    const container = await mount(run(FLAT));
    const legend = container.querySelector('[data-slot="simulator-chart-legend"]');
    expect(legend?.textContent).toMatch(/^Simulated value/);
    expect(screen.getByText(/^Simulated value of €.+ on .+ for €.+ invested\.$/, { selector: 'dd' })).toBeTruthy();
  });

  it('sets the caveat in its own box, as a Learn module does (docs/CONTENT-STYLE.md §5)', async () => {
    const container = await mount(run(FLAT));
    expect(container.querySelector('[data-slot="card"]')?.textContent).toBe(CAVEAT);
  });

  it('dates the path and the falls of a fall that recovered', async () => {
    const history = closes('2024-01-01', 1096, (date) => (date >= '2025-07-01' && date < '2026-01-01' ? '50' : '100'));
    await mount(run(history));
    expect(screen.getByRole('img', { name: /^Simulated value and money invested, / })).toBeTruthy();
    expect(screen.getByText(/^From the high on .+ to the low on .+, back at that high on .+\.$/)).toBeTruthy();
    // 7 units worth 700 on 30 June 2025, then 9 worth 450 after the buy at 50: a fall of 35.7 %.
    expect(figureOf('Maximum drawdown')).toMatch(/^\D35\.7\s?%$/);
  });

  // The core keeps a gap per coin and due date (docs/EDUCATION.md §8); the figure counts the buy days, its label's words.
  it('counts a buy day both coins miss once', async () => {
    const result = runWithout({ [BTC]: ['2024-03-01'], [ETH]: ['2024-03-01'] });
    expect(result.simulation.gaps).toHaveLength(2);
    await mount(result);
    expect(figureOf('Buy days with no close')).toBe('1');
  });

  it('counts a buy day one of two coins misses once', async () => {
    await mount(runWithout({ [ETH]: ['2024-03-01'] }));
    expect(figureOf('Buy days with no close')).toBe('1');
  });

  it('counts two missing buy days as 2', async () => {
    await mount(runWithout({ [BTC]: ['2024-03-01', '2024-06-01'], [ETH]: ['2024-06-01'] }));
    expect(figureOf('Buy days with no close')).toBe('2');
  });

  it('opens the start-date table on one tap, 12 rows oldest first', async () => {
    const result = run(FLAT);
    await mount(result);
    const summary = screen.getByText('Show the plan from 12 start dates as a table');
    const details = summary.closest('details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
    const rows = within(details).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(12);
    const starts = result.sensitivity.map((row) => row.startDate);
    expect([...starts].sort()).toEqual(starts);
    expect(within(details).queryByText('No closes')).toBeNull();
    expect(within(details).queryByText(/^The table starts the same plan/)).toBeNull();
  });

  it('says once, above the table, how many of its rows start before the closes begin', async () => {
    await mount(run(WEEKS));
    const details = screen.getByText('Show the plan from 12 start dates as a table').closest('details') as HTMLElement;
    const line = within(details).getByText(
      /^The table starts the same plan up to 11 months earlier; the closes begin on /,
    );
    expect(line.textContent).toMatch(/, so 11 of its 12 rows have none\.$/);
    expect(within(details).getAllByText('No closes')).toHaveLength(11);
    expect(within(details).getAllByText(/^The table starts/)).toHaveLength(1);
  });

  // docs/EDUCATION.md §7: the result's Why? opens the Simulator module on what the result leaves out.
  it('links the Simulator module’s section on what it does not show, under the caveat', async () => {
    const container = await mount(run(FLAT));
    const why = screen.getByRole('button', { name: 'Why? What the simulation leaves out' });
    expect(why.dataset.module).toBe('simulator');
    expect(why.dataset.section).toBe('what-this-does-not-show');
    const card = container.querySelector('[data-slot="card"]') as HTMLElement;
    const table = screen.getByText('Show the plan from 12 start dates as a table');
    expect(card.compareDocumentPosition(why) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(why.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('points at a section the module has', () => {
    const module = readFileSync(resolve(import.meta.dirname, '../../../../../content/learn/simulator.mdx'), 'utf8');
    const ids = [...module.matchAll(/^## (.+)$/gm)].map(([, heading]) => headingId(heading ?? ''));
    expect(ids).toContain('what-this-does-not-show');
  });
});
