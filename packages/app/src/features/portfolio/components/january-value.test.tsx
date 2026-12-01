// @vitest-environment jsdom
import { countryRules, loadProfile } from '@proofofcalm/content';
import {
  type CalendarDate,
  type CountryRules,
  type CurrencyCode,
  type Decimal,
  type Entry,
  type Instant,
  type Plan,
  type PriceHistories,
  type PriceHistory,
  snapshotValue,
} from '@proofofcalm/core';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createFormatters } from '../../../lib/format';
import { I18nProvider } from '../../../lib/i18n';
import { ServicesProvider } from '../../../lib/services';
import { fixtureNowMs, fixtureSnapshot } from '../../../lib/services/fixtures';
import { createTestServices } from '../../../lib/services/testing';
import messages from '../../../messages/en/portfolio.json';
import type { HistoriesState } from '../lib/use-histories';
import { JanuaryValue } from './january-value';

// The Dutch Portfolio line (docs/JURISDICTIONS.md §7.8, docs/DOMAIN.md §3.13): the value at the start of
// 1 January of the current calendar year, which is the end of 31 December before it, from the closes the
// screen already loaded, labelled as an estimate with the closes' date, the coins it covers and the credit.
// The fixture plan seen on 15 March 2030 holds 0.02215 BTC and 0.119 ETH since September 2026.

afterEach(cleanup);

const rulesOf = async (code: string): Promise<CountryRules> => {
  const profile = await loadProfile(code);
  if (profile === null) throw new Error(`no ${code} profile`);
  return countryRules(profile);
};
const NL = await rulesOf('NL');
const EVE = '2029-12-31' as CalendarDate;

const dutch = (fields: Partial<Plan> = {}): Plan => {
  const { plan } = fixtureSnapshot();
  if (plan === null) throw new Error('no fixture plan');
  return { ...plan, country: 'NL' as Plan['country'], countryRuleVersion: 1, holdingRule: { kind: 'none' }, ...fields };
};
const ENTRIES = fixtureSnapshot().entries;

/** Closes dated the eve, the day before and the day after, in `currency`; `without` has none on the eve. */
const histories = (currency = 'EUR', without: string | null = null): HistoriesState => {
  const days = (coin: string, close: string) =>
    [['2029-12-30', '1'], ...(coin === without ? [] : [[EVE, close]]), ['2030-01-01', '2']] as unknown as PriceHistory;
  return {
    status: 'ready',
    histories: {
      currency: currency as CurrencyCode,
      coins: { BTC: days('BTC', '50000'), ETH: days('ETH', '2000') } as PriceHistories['coins'],
    },
    fetchedAt: '2030-03-15T09:00:00.000Z' as Instant,
  };
};

async function mount(
  rules: CountryRules,
  state: HistoriesState = histories(),
  plan: Plan = dutch(),
  entries: readonly Entry[] = ENTRIES,
  nowMs: number = fixtureNowMs('sell'),
  pastPerformance = false,
): Promise<{ readonly container: HTMLElement; show(next: HistoriesState): void }> {
  const services = createTestServices({
    snapshot: { ...fixtureSnapshot(), plan, entries: [...entries] },
    nowMs,
    rules: async () => NL,
  });
  await act(() => services.start());
  const tree = (histories: HistoriesState) => (
    <ServicesProvider services={services}>
      <I18nProvider messages={{ portfolio: messages }}>
        <JanuaryValue
          plan={plan}
          entries={entries}
          histories={histories}
          rules={rules}
          pastPerformance={pastPerformance}
        />
      </I18nProvider>
    </ServicesProvider>
  );
  const { container, rerender } = render(tree(state));
  return { container, show: (next) => rerender(tree(next)) };
}

/** A read again after a failure, while it loads (use-histories). */
const RETRYING: HistoriesState = { status: 'loading', afterFailure: true };

/** The text with every space one U+0020, as nl-NL spaces its amounts with U+00A0. */
const text = () => (document.body.textContent ?? '').replace(/\s/g, ' ');
const dutchFormat = createFormatters('nl-NL', 'en-GB');
const added = (date: string, deletedAt: string | null = null): Entry => {
  const [first] = ENTRIES;
  if (first === undefined) throw new Error('no fixture entry');
  return {
    ...first,
    id: `00000000-0000-4000-8000-0000000090${date.slice(8)}` as Entry['id'],
    kind: 'held',
    slot: null,
    date: date as CalendarDate,
    amount: null,
    deletedAt: deletedAt as Entry['deletedAt'],
  };
};

describe('JanuaryValue', () => {
  it.each(['PT', 'FR'])('renders nothing for the model of %s', async (code) => {
    const { container } = await mount(await rulesOf(code));
    expect(container.innerHTML).toBe('');
  });

  it('shows the Dutch value of 1 January as snapshotValue of the eve, an estimate dated and credited', async () => {
    await mount(NL);
    const ready = histories();
    if (ready.status !== 'ready') throw new Error('not ready');
    const expected = snapshotValue(dutch(), ENTRIES, ready.histories, EVE);
    // 0.02215 × 50,000 + 0.119 × 2,000.
    expect(expected.total).toBe('1345.5');
    // The label of the figure the credited estimate prices: 14 px, like that line (docs/DESIGN.md §5).
    expect(screen.getByText('Value on 1 January 2030').classList).toContain('text-14');
    expect(text()).toContain(dutchFormat.money(expected.total as Decimal, 'EUR' as CurrencyCode).replace(/\s/g, ' '));
    const estimate = screen.getByText(
      'Estimate from the daily closes of 31 Dec 2029 for BTC and ETH · Price data by CoinGecko',
    );
    expect(estimate.className).toContain('text-14');
    expect(estimate.closest('a')).toBeNull();
    expect(text()).not.toMatch(/wealth|box\s3|taxable/i);
  });

  it('names a coin without a close dated the eve, and shows no partial sum', async () => {
    await mount(NL, histories('EUR', 'ETH'));
    expect(
      screen.getByText('The price history has no daily close of 31 Dec 2029 for ETH, so there is no value to show.'),
    ).toBeDefined();
    expect(text()).not.toContain('€');
    expect(text()).not.toContain('Estimate');
  });

  // #644: a coin the coin list does not serve under its id has no closes to wait for, loaded or not.
  it.each([
    ['while the closes load', { status: 'loading' } as const],
    ['once they are read', histories()],
  ])('names a coin the coin list does not serve as one with no price history, %s', async (_, state) => {
    const plan = dutch();
    const coins = plan.coins.map((coin) => (coin.id === 'ETH' ? { ...coin, name: 'Other', geckoId: 'other' } : coin));
    await mount(NL, state, { ...plan, coins });
    expect(
      screen.getByText('Proof of Calm has no price history for ETH, so there is no value to show.').className,
    ).toContain('text-14');
    expect(text()).not.toContain('€');
    expect(text()).not.toMatch(/Estimate|Loading|no daily close/);
  });

  // CoinGecko's last point is the price at the call, dated that UTC day, and a copy lives 24 hours: a copy fetched
  // on 31 December holds an intraday price dated that day, not its close.
  it('shows no figure while the closes of the eve were fetched on 31 December', async () => {
    const ready = histories();
    if (ready.status !== 'ready') throw new Error('not ready');
    const early = { ...ready, fetchedAt: '2029-12-31T10:00:00.000Z' as Instant };
    const coins = Object.fromEntries(
      Object.entries(ready.histories.coins).map(([coin, closes]) => [coin, closes.slice(0, 2)]),
    ) as PriceHistories['coins'];
    await mount(
      NL,
      { ...early, histories: { ...ready.histories, coins } },
      dutch(),
      ENTRIES,
      Date.parse('2030-01-01T05:00:00Z'),
    );
    expect(screen.getByText('Value on 1 January 2030')).toBeDefined();
    expect(
      screen.getByText(
        'The daily closes of 31 Dec 2029 are not in the price history yet, so there is no value to show.',
      ),
    ).toBeDefined();
    expect(text()).not.toContain('€');
    expect(text()).not.toContain('Estimate');
  });

  // CoinGecko serves the 00:00 point of the last completed UTC day from 00:10 UTC and caches the last point
  // 30 s (ADR-0036's Readings): before 00:10:30 UTC on 1 January a copy holds either an intraday price dated
  // 31 December or no point dated that day, and neither is the close.
  const fetched = (at: string, eve: boolean): HistoriesState => {
    const ready = histories();
    if (ready.status !== 'ready') throw new Error('not ready');
    const coins = Object.fromEntries(
      Object.entries(ready.histories.coins).map(([coin, closes]) => [
        coin,
        eve ? closes : closes.filter(([day]) => day !== EVE),
      ]),
    ) as PriceHistories['coins'];
    return { ...ready, histories: { ...ready.histories, coins }, fetchedAt: `2030-01-01T${at}.000Z` as Instant };
  };

  it.each([
    ['00:00:20', true],
    ['00:05:00', false],
    ['00:10:29', true],
  ])('says the close is not final yet in a copy fetched at %s UTC on 1 January', async (at, eve) => {
    await mount(NL, fetched(at, eve), dutch(), ENTRIES, Date.parse('2030-01-01T05:00:00Z'));
    expect(
      screen.getByText(
        'The daily closes of 31 Dec 2029 are not in the price history yet, so there is no value to show.',
      ),
    ).toBeDefined();
    expect(text()).not.toContain('€');
    expect(text()).not.toContain('Estimate');
    expect(text()).not.toContain('has no daily close');
  });

  it('shows the figure from a copy fetched at 00:10:30 UTC on 1 January', async () => {
    await mount(NL, fetched('00:10:30', true), dutch(), ENTRIES, Date.parse('2030-01-01T05:00:00Z'));
    expect(text()).toContain(dutchFormat.money('1345.5' as Decimal, 'EUR' as CurrencyCode).replace(/\s/g, ' '));
    expect(text()).toContain('Estimate from the daily closes of 31 Dec 2029');
  });

  it('names coins added after the eve under a missing close too, where no figure stands', async () => {
    await mount(NL, histories('EUR', 'ETH'), dutch(), [...ENTRIES, added('2030-01-02')]);
    expect(text()).toContain('for ETH, so there is no value to show.');
    expect(text()).toContain(
      'are not counted here: BTC. If you held them on 31 Dec 2029, change their date in the Log.',
    );
  });

  it('counts a coin outside the loaded histories as missing', async () => {
    const state = histories();
    if (state.status !== 'ready') throw new Error('not ready');
    const coins = Object.fromEntries(Object.entries(state.histories.coins).filter(([coin]) => coin !== 'ETH'));
    await mount(NL, { ...state, histories: { ...state.histories, coins: coins as PriceHistories['coins'] } });
    expect(text()).toContain('for ETH, so there is no value to show.');
  });

  it('says it loads while a held coin waits for its closes', async () => {
    await mount(NL, { status: 'loading' });
    expect(screen.getByText('Loading the daily closes of 31 Dec 2029.')).toBeDefined();
  });

  // The block sits last on Portfolio: hidden across a retry, it can only add content below when it reads,
  // never leave a heading over nothing after a second failure.
  it('renders nothing while a retry after a failed read loads', async () => {
    const view = await mount(NL, { status: 'failed', failure: { kind: 'network' } });
    expect(view.container.innerHTML).toBe('');
    act(() => view.show(RETRYING));
    expect(view.container.innerHTML).toBe('');
  });

  it('shows the figure once the retry reads', async () => {
    const view = await mount(NL, RETRYING);
    expect(view.container.innerHTML).toBe('');
    act(() => view.show(histories()));
    expect(screen.getByText('Value on 1 January 2030')).toBeDefined();
    expect(text()).toContain(dutchFormat.money('1345.5' as Decimal, 'EUR' as CurrencyCode).replace(/\s/g, ' '));
  });

  it('names coins added after the eve only while such a live entry exists', async () => {
    await mount(NL, histories(), dutch(), [...ENTRIES, added('2029-12-31'), added('2030-01-02', '2030-01-03')]);
    expect(text()).not.toContain('Coins added');
    cleanup();
    await mount(NL, histories(), dutch(), [...ENTRIES, added('2030-01-02')]);
    const line = screen.getByText(/^Coins added in the Log/);
    expect(line.textContent?.replace(/\s/g, ' ')).toBe(
      'Coins added in the Log with a date after 31 Dec 2029 are not counted here: BTC. If you held them on 31 Dec 2029, change their date in the Log.',
    );
    // The step links the Log, as the screen's line for coins not bought yet does.
    const link = screen.getByRole('link', { name: 'Log' });
    expect(link.getAttribute('href')).toBe('/log');
    expect(line.contains(link)).toBe(true);
  });

  it('with nothing held on the eve says so only while coins were added after it', async () => {
    const { container } = await mount(NL, histories(), dutch(), []);
    expect(container.innerHTML).toBe('');
    cleanup();
    await mount(NL, histories(), dutch(), [added('2030-01-02')]);
    expect(screen.getByText('The Log shows no coins held at the end of 31 Dec 2029.')).toBeDefined();
    expect(text()).toContain('are not counted here: BTC.');
  });

  it('labels the currency the histories and the plan share', async () => {
    await mount(NL, histories('USD'), dutch({ payCurrency: 'USD' as Plan['payCurrency'] }));
    expect(text()).toContain(dutchFormat.money('1345.5' as never, 'USD' as CurrencyCode).replace(/\s/g, ' '));
    expect(text()).toContain('US$');
    expect(text()).not.toContain('€');
  });

  // docs/LEGAL.md §4: once per path, directly under the figure; the screen asks for it when the chart shows none.
  it('carries the past-performance line under a figure only when asked', async () => {
    await mount(NL);
    expect(text()).not.toContain('Past performance');
    cleanup();
    await mount(NL, histories(), dutch(), ENTRIES, fixtureNowMs('sell'), true);
    const line = screen.getByText(/^Past performance is not a reliable indicator of future results\./);
    expect(screen.getByText(/^Estimate from the daily closes/).nextElementSibling).toBe(line);
    // The same type as the estimate line above it (docs/CONTENT-STYLE.md §3, "Portfolio value chart").
    expect(line.className).toContain('text-14');
    expect(line.className).not.toContain('text-13');
    expect(screen.getByRole('link', { name: 'Risk disclosure' }).getAttribute('href')).toBe('/risk');
    cleanup();
    // No figure, no historic data to disclose.
    await mount(NL, histories('EUR', 'ETH'), dutch(), ENTRIES, fixtureNowMs('sell'), true);
    expect(text()).not.toContain('Past performance');
  });
});
