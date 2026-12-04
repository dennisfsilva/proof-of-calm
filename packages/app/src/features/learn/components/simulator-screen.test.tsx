// @vitest-environment jsdom
import { addDays, type CalendarDate, type CoinId, type CurrencyCode, type Plan, type Result } from '@proofofcalm/core';
import type { Dataset, DatasetIndex, FxCurrency, FxFile } from '@proofofcalm/data';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { memoryPlanStore } from '../../../lib/adapters';
import { type ClosesFailure, loadReferenceCloses } from '../../../lib/closes/reference-closes';
import { I18nProvider } from '../../../lib/i18n';
import { NavigationProvider } from '../../../lib/navigation';
import { ServicesProvider } from '../../../lib/services';
import { fixtureSnapshot } from '../../../lib/services/fixtures';
import { createTestServices, recordingPlatform } from '../../../lib/services/testing';
import closesMessages from '../../../messages/en/closes.json';
import errors from '../../../messages/en/errors.json';
import learn from '../../../messages/en/learn.json';
import plan from '../../../messages/en/plan.json';
import shell from '../../../messages/en/shell.json';
import { SimulatorScreen } from './simulator-screen';

// The simulator's route (docs/EDUCATION.md §7): the title, then BTC's file decides the screen: busy, not
// published yet, failed with Reload, or the form; each coin the form adds has its own file asked once, and a run
// shows the result under its heading. Synthetic figures only (ADR-0036, Reading of 2026-11-27).

const logged = vi.spyOn(console, 'error');
afterEach(() => {
  cleanup();
  const missing = logged.mock.calls.filter((call) => String(call[0]).includes('MISSING_MESSAGE'));
  logged.mockClear();
  expect(missing).toEqual([]);
});

/**
 * Sixty synthetic days of a coin from 2 Mar 2026, rising 1 a day from 100, so a run has a path; two sources each, or
 * Kraken's close alone on the days before `twoFrom` (all of them by default when `kraken` is set) and from `aloneFrom`.
 */
const dataset = (
  coin: string,
  count = 60,
  kraken?: { readonly twoFrom?: number; readonly aloneFrom?: number },
): Dataset =>
  ({
    coin,
    currency: 'EUR',
    days: Array.from({ length: count }, (_, index) => ({
      date: addDays('2026-03-02' as CalendarDate, index),
      close: String(100 + index),
      ...(kraken !== undefined && (index < (kraken.twoFrom ?? count) || index >= (kraken.aloneFrom ?? count))
        ? { sources: 1, only: 'kraken' }
        : { sources: 2 }),
    })),
  }) as Dataset;

const DATASET = dataset('BTC', 2);

type Loaded = Result<Dataset, ClosesFailure>;
type Load = (coin: CoinId) => Promise<Loaded>;

/** A load the test settles by hand, so the loading state can be read before it ends. */
function deferred() {
  let settle: (result: Loaded) => void = () => undefined;
  const promise = new Promise<Loaded>((resolve) => {
    settle = resolve;
  });
  return { load: () => promise, settle };
}

/** Every coin's file a dataset of that coin, but those named, which answer as given. */
const files =
  (answers: Partial<Record<string, Loaded>> = {}): Load =>
  async (coin) =>
    answers[coin] ?? { ok: true, value: dataset(coin) };

/** The index's answer while the hosts do not serve the dataset yet, every test's default. */
const NO_INDEX: Result<DatasetIndex, ClosesFailure> = { ok: false, error: { kind: 'unpublished' } };
/** An index that lists BTC and ETH, not DCR. */
const INDEX: Result<DatasetIndex, ClosesFailure> = {
  ok: true,
  value: {
    currency: 'EUR',
    coins: [
      { coin: 'BTC' as CoinId, first: '2013-09-10' as CalendarDate, last: '2026-11-30' as CalendarDate },
      { coin: 'ETH' as CoinId, first: '2016-05-23' as CalendarDate, last: '2026-11-30' as CalendarDate },
    ],
  },
};

type Rates = Result<FxFile, ClosesFailure>;

/** A dollar per euro rate of 2 on each day from 12 Mar 2026, ten days after the closes begin (synthetic). */
const RATES: Rates = {
  ok: true,
  value: {
    base: 'EUR',
    currency: 'USD',
    days: Array.from({ length: 60 }, (_, index) => ({
      date: addDays('2026-03-12' as CalendarDate, index),
      rate: '2' as FxFile['days'][number]['rate'],
    })),
  },
};

async function mount(
  load: Load,
  options: {
    readonly withPlan?: boolean;
    readonly index?: Result<DatasetIndex, ClosesFailure>;
    /** The plan's pay currency; a plan is set up whenever one is given. */
    readonly currency?: CurrencyCode;
    readonly rates?: (currency: FxCurrency) => Promise<Rates>;
    /** The plan's own name for BTC, which its row in `Coins & split` takes on a fill. */
    readonly bitcoin?: string;
  } = {},
) {
  const platform = recordingPlatform();
  const plain = fixtureSnapshot();
  const { currency, bitcoin } = options;
  const renamed = (plan: Plan): Plan => ({
    ...plan,
    coins: plan.coins.map((coin) => (coin.id === 'BTC' && bitcoin ? { ...coin, name: bitcoin } : coin)),
  });
  const fixture = { ...plain, plan: plain.plan && renamed(plain.plan) };
  const snapshot =
    currency === undefined ? fixture : { ...fixture, plan: fixture.plan && { ...fixture.plan, payCurrency: currency } };
  const planStore = memoryPlanStore(options.withPlan || currency !== undefined ? snapshot : undefined);
  const write = vi.spyOn(planStore, 'write');
  const services = createTestServices({ platform, planStore });
  await services.start();
  write.mockClear();
  const loadIndex = async () => options.index ?? NO_INDEX;
  const loadRates = options.rates ?? (async () => RATES);
  render(
    <NavigationProvider location="memory" initialPath="/learn/simulator">
      <ServicesProvider services={services}>
        <I18nProvider messages={{ learn, shell, plan, errors, closes: closesMessages }}>
          <SimulatorScreen load={load} loadIndex={loadIndex} loadRates={loadRates} />
        </I18nProvider>
      </ServicesProvider>
    </NavigationProvider>,
  );
  return { platform, write };
}

const area = () => screen.getByTestId('simulator-result');
const box = (name: string) => screen.getByRole('textbox', { name }) as HTMLInputElement;
const type = (element: HTMLElement, value: string) => fireEvent.change(element, { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
// The coin list stays folded: the search finds the coin, and its button is matched on the whole name.
const add = (name: string) => {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Find a coin' }), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^Add ${name} \\([A-Z0-9.$-]+\\)$`, 'u') }));
};
const run = () => press('Run the simulation');
const result = () => screen.queryByRole('heading', { level: 2, name: 'Result' });
const dates = (name: 'Start' | 'End') => (screen.getByLabelText(name) as HTMLInputElement).value;
const buyDay = () => screen.getByRole('combobox', { name: 'Buy day' }).textContent?.match(/^\d+/)?.[0];

/** Adds the coins by name and types their shares and the amount. */
async function choose(shares: Readonly<Record<string, string>>, amount = '100', currency: CurrencyCode = 'EUR') {
  await screen.findByRole('button', { name: 'Run the simulation' });
  for (const [name, value] of Object.entries(shares)) {
    await act(async () => add(name));
    type(box(`${name} share (%)`), value);
  }
  type(box(`Monthly amount (${currency})`), amount);
}

/** The failure line names its fix, in the shell's words (docs/CONTENT-STYLE.md §1 rule 8). */
const FAILED = 'The price history could not be loaded. Open this page again to retry.';
/** The unpublished line as seen: while busy, the area holds its place with the same words, unseen and aria-hidden. */
const unpublishedLine = () =>
  screen.findByText('The price history the simulator runs on is not published yet.', {
    ignore: 'script, style, [aria-hidden="true"]',
  });
const CREDIT = 'Reference closes derived from Kraken and Bitstamp public data';
const KRAKEN = "Reference closes: Kraken's own daily closes, from Kraken public data";
const MIXED =
  "Reference closes derived from Kraken and Bitstamp public data, or Kraken's own close where it is the only one";
const PORTFOLIO = 'Your own purchases and their value are on Portfolio.';
const FX =
  "Converted from euros at the ECB's reference rate of each day; a weekend or holiday uses the last rate before it.";

describe('the simulator screen', () => {
  it('shows its title, and the result area is busy while the closes load', async () => {
    const { load, settle } = deferred();
    await mount(load);
    expect(screen.getByRole('heading', { level: 1, name: 'Simulator' })).toBeTruthy();
    expect(area().getAttribute('aria-busy')).toBe('true');
    await act(async () => settle({ ok: true, value: DATASET }));
    expect(area().getAttribute('aria-busy')).toBe('false');
  });

  it("with BTC's dataset: the form, the data-from line as the start's description, and no credit before a run", async () => {
    await mount(async () => ({ ok: true, value: DATASET }));
    const start = await screen.findByLabelText('Start');
    const line = screen.getByText("Data from 2 Mar 2026, the first day with Kraken's close.");
    expect(start.getAttribute('aria-describedby')?.split(' ')).toContain(line.id);
    expect(screen.queryByText(CREDIT)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reload' })).toBeNull();
  });

  it("with coins chosen, the data-from line gives the window's first day, never BTC's for a split without it", async () => {
    const later = { ...dataset('SOL', 10), days: dataset('SOL', 70).days.slice(60) } as Dataset;
    await mount(files({ BTC: { ok: true, value: dataset('BTC') }, SOL: { ok: true, value: later } }));
    await choose({ Solana: '100' });
    expect(screen.getByText("Data from 1 May 2026, the first day with Kraken's close.")).toBeTruthy();
  });

  it('with coins chosen and no window, the start has no data-from line', async () => {
    const dataFrom = () => screen.queryByText(/^Data from /);
    const apart = { ...dataset('SOL', 10), days: dataset('SOL', 80).days.slice(70) } as Dataset;
    const pending = deferred();
    const answers: Partial<Record<string, Loaded>> = {
      BTC: { ok: true, value: dataset('BTC') },
      ETH: { ok: false, error: { kind: 'unpublished' } },
      SOL: { ok: true, value: apart },
    };
    await mount((coin) => (coin === 'ADA' ? pending.load() : files(answers)(coin)));
    // The only chosen coin has no closes yet.
    await choose({ Ethereum: '100' });
    expect(dataFrom()).toBeNull();
    // The chosen coins' closes do not overlap: BTC's end on 30 Apr, SOL's start on 11 May.
    await act(async () => press('Remove Ethereum'));
    await choose({ Bitcoin: '50', Solana: '50' });
    expect(dataFrom()).toBeNull();
    // The only chosen coin's file is still loading.
    await act(async () => press('Remove Bitcoin'));
    await act(async () => press('Remove Solana'));
    await choose({ Cardano: '100' });
    expect(dataFrom()).toBeNull();
    await act(async () => press('Remove Cardano'));
    expect(screen.getByText("Data from 2 Mar 2026, the first day with Kraken's close.")).toBeTruthy();
  });

  it('with nothing published: says so, offers no reload, no form and no credit', async () => {
    // The 404 answers 20 ms after the mount, while the busy area still holds the line's place unseen.
    await mount(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return { ok: false, error: { kind: 'unpublished' } };
    });
    expect(await unpublishedLine()).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reload' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Run the simulation' })).toBeNull();
    expect(screen.queryByText(/^Reference closes derived/)).toBeNull();
    expect(area().getAttribute('aria-busy')).toBe('false');
  });

  it.each(['offline', 'invalid'] as const)(
    'a load that fails (%s) says so, names the fix and offers Reload, with the gap of the other failures',
    async (kind) => {
      const { platform } = await mount(async () => ({ ok: false, error: { kind } }));
      const line = await screen.findByText(FAILED);
      expect(line.parentElement?.classList).toContain('gap-stack-lg');
      expect(screen.queryByText(/^Data from/)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Run the simulation' })).toBeNull();
      expect(platform.calls.reloads).toBe(0);
      fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
      expect(platform.calls.reloads).toBe(1);
    },
  );

  it('a load whose connection stalls ends busy with the failed line and Reload once the timeout passes', async () => {
    // The real loader over a fetch that answers only its signal's abort, with a 20 ms timeout for the test.
    const stalling: typeof fetch = (_, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
    await mount((coin) => loadReferenceCloses(coin, stalling, 20));
    expect(area().getAttribute('aria-busy')).toBe('true');
    expect(await screen.findByText(FAILED)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy();
    expect(area().getAttribute('aria-busy')).toBe('false');
  });

  it('a load that rejects is a failure too, never an unhandled error', async () => {
    await mount(() => Promise.reject(new Error('a programmer error in the loader')));
    expect(await screen.findByText(FAILED)).toBeTruthy();
  });

  it("asks each coin's file once, BTC's from the first load, however often the coin is added", async () => {
    const load = vi.fn(files());
    await mount(load);
    await choose({ Bitcoin: '50', Ethereum: '50' });
    await act(async () => press('Remove Ethereum'));
    await act(async () => add('Ethereum'));
    expect(load.mock.calls.map(([coin]) => coin)).toEqual(['BTC', 'ETH']);
  });

  it("an added coin's 404 marks its row and refuses the run with the focus on its share", async () => {
    await mount(files({ ETH: { ok: false, error: { kind: 'unpublished' } } }));
    await choose({ Bitcoin: '50', Ethereum: '50' });
    expect(screen.getByText(/^No reference closes for Ethereum yet\. Set/)).toBeTruthy();
    await act(async () => run());
    expect(document.activeElement).toBe(box('Ethereum share (%)'));
    expect(result()).toBeNull();
  });

  it.each(['offline', 'invalid'] as const)(
    "an added coin's file that fails (%s) shows the failed state with Reload, as BTC's does",
    async (kind) => {
      await mount(files({ ETH: { ok: false, error: { kind } } }));
      await screen.findByRole('button', { name: 'Run the simulation' });
      await act(async () => add('Ethereum'));
      expect(await screen.findByText(FAILED)).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Run the simulation' })).toBeNull();
    },
  );

  it("a run shows the result with the run's fee under its heading, which takes the focus, with one credit", async () => {
    await mount(files());
    await choose({ Bitcoin: '100' });
    type(box('Fee (%)'), '0.5');
    await act(async () => run());
    const heading = result();
    expect(heading?.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText(/fees are in it only as the flat 0\.5% you set\.$/)).toBeTruthy();
    expect(screen.getAllByText(CREDIT)).toHaveLength(1);
    expect(screen.queryByText(PORTFOLIO)).toBeNull();
  });

  it("credits Kraken alone after a run over Kraken's closes alone, and adds the clause over a mixed range", async () => {
    await mount(files({ BTC: { ok: true, value: dataset('BTC', 60, {}) } }));
    await choose({ Bitcoin: '100' });
    await act(async () => run());
    expect(screen.getAllByText(KRAKEN)).toHaveLength(1);
    expect(screen.queryByText(CREDIT)).toBeNull();
    await act(async () => add('Solana'));
    type(box('Bitcoin share (%)'), '50');
    type(box('Solana share (%)'), '50');
    await act(async () => run());
    expect(screen.getAllByText(MIXED)).toHaveLength(1);
  });

  it("credits the start-date table's days too: Kraken's closes alone before the start make the credit mixed", async () => {
    // BTC's first 10 days are Kraken's alone, before the start typed; the table's rows start up to 11 months earlier.
    await mount(files({ BTC: { ok: true, value: dataset('BTC', 60, { twoFrom: 10 }) } }));
    await choose({ Bitcoin: '100' });
    type(screen.getByLabelText('Start'), '2026-03-12');
    await act(async () => run());
    expect(result()).toBeTruthy();
    expect(screen.getAllByText(MIXED)).toHaveLength(1);
  });

  it("credits only the shown days of its funded coins: none after the end, none of a 0 % coin's", async () => {
    // BTC's days from 21 Apr 2026 are Kraken's alone, after the end typed; SOL's are all Kraken's, at 0 %.
    await mount(
      files({
        BTC: { ok: true, value: dataset('BTC', 60, { twoFrom: 0, aloneFrom: 50 }) },
        SOL: { ok: true, value: dataset('SOL', 60, {}) },
      }),
    );
    await choose({ Bitcoin: '100', Solana: '0' });
    type(screen.getByLabelText('End'), '2026-04-20');
    await act(async () => run());
    expect(result()).toBeTruthy();
    expect(screen.getAllByText(CREDIT)).toHaveLength(1);
  });

  it('an edit after a run removes the result', async () => {
    await mount(files());
    await choose({ Bitcoin: '100' });
    await act(async () => run());
    expect(result()).toBeTruthy();
    type(box('Monthly amount (EUR)'), '200');
    expect(result()).toBeNull();
    expect(screen.queryByText(CREDIT)).toBeNull();
  });

  it("a 0 % coin's closes arriving after a run leave the dates the result was run on", async () => {
    // SOL's closes start on 22 Mar, inside BTC's: a window over every chosen coin would move the start there.
    const inside = { ...dataset('SOL'), days: dataset('SOL').days.slice(20) } as Dataset;
    const pending = deferred();
    await mount((coin) => (coin === 'SOL' ? pending.load() : files()(coin)));
    await choose({ Bitcoin: '100', Solana: '0' });
    await act(async () => run());
    const ran = [dates('Start'), dates('End'), buyDay()];
    expect(ran).toEqual(['2026-03-02', '2026-04-30', '2']);
    await act(async () => pending.settle({ ok: true, value: inside }));
    expect([dates('Start'), dates('End'), buyDay()]).toEqual(ran);
    expect(result()).toBeTruthy();
  });

  it("a funded coin's closes still bound the dates and the data-from line", async () => {
    const inside = { ...dataset('SOL'), days: dataset('SOL').days.slice(20) } as Dataset;
    await mount(files({ SOL: { ok: true, value: inside } }));
    await choose({ Bitcoin: '50', Solana: '50' });
    expect([dates('Start'), dates('End'), buyDay()]).toEqual(['2026-03-22', '2026-04-30', '22']);
    expect(screen.getByText("Data from 22 Mar 2026, the first day with Kraken's close.")).toBeTruthy();
    // At 0 %, Solana's closes no longer bound them.
    type(box('Solana share (%)'), '0');
    type(box('Bitcoin share (%)'), '100');
    expect([dates('Start'), dates('End'), buyDay()]).toEqual(['2026-03-02', '2026-04-30', '2']);
  });

  // Kraken's US dollar close converted at the ECB's rate (`from: 'USD'`): the line names each coin as its row in
  // `Coins & split` does, the plan's own name after a fill, as the fill line names it on the same screen.
  it("names a converted day's coin by the plan's own name for it after a fill", async () => {
    const usd = dataset('BTC', 60, {});
    const converted = { ...usd, days: usd.days.map((day) => ({ ...day, from: 'USD' })) } as Dataset;
    await mount(files({ BTC: { ok: true, value: converted } }), { withPlan: true, bitcoin: 'Bitcoin (cold wallet)' });
    await screen.findByRole('button', { name: 'Run the simulation' });
    await act(async () => press('Fill in from your plan'));
    await act(async () => run());
    expect(
      screen.getByText(
        "Bitcoin (cold wallet): Kraken's closes in US dollars, converted to euros at the ECB's reference rate of each day. A weekend or holiday uses the last rate before it.",
      ),
    ).toBeTruthy();
  });

  it('after a fill, the Portfolio line stands under the result, goes with it on an edit, and nothing is written', async () => {
    const { write } = await mount(files(), { withPlan: true });
    await screen.findByRole('button', { name: 'Run the simulation' });
    await act(async () => press('Fill in from your plan'));
    await act(async () => run());
    const shown = area();
    expect(within(shown).getByText(PORTFOLIO)).toBeTruthy();
    expect(result()).toBeTruthy();
    type(box('Fee (%)'), '1');
    expect(screen.queryByText(PORTFOLIO)).toBeNull();
    expect(write).not.toHaveBeenCalled();
  });
});

// The run's currency (EDUCATION §7): the plan's pay currency, EUR without a plan. Another currency converts every
// coin's closes with the ECB's rates of that currency before the window, the form and the run.
describe('the simulator screen in the plan’s currency', () => {
  it('a USD plan runs in dollars on closes converted from 12 Mar, the first day with a rate, with the FX credit and line', async () => {
    const rates = vi.fn(async () => RATES);
    await mount(files(), { currency: 'USD', rates });
    await choose({ Bitcoin: '100' }, '100', 'USD');
    expect(rates.mock.calls).toEqual([['USD']]);
    expect(dates('Start')).toBe('2026-03-12');
    expect(screen.getByText("Data from 12 Mar 2026, the first day with Kraken's close.")).toBeTruthy();
    await act(async () => run());
    expect(result()).toBeTruthy();
    // Two buys of 100 dollars, on 12 Mar and 12 Apr, at BTC's closes of 110 and 141 euros times the rate of 2, valued at
    // 159 euros times 2 on 30 Apr; the plan's country, Portugal, writes the amounts.
    expect(screen.getByText('Simulated value of 257,31 US$ on 30 Apr 2026 for 200,00 US$ invested.')).toBeTruthy();
    expect(screen.queryByText(/€/u)).toBeNull();
    expect(screen.getAllByText(`${CREDIT}; FX: ECB reference rates`)).toHaveLength(1);
    expect(screen.getAllByText(FX)).toHaveLength(1);
  });

  it.each([
    ['a EUR plan', true],
    ['no plan', false],
  ])('%s runs in euros on the closes as published, with neither the FX credit nor the line', async (_, withPlan) => {
    const rates = vi.fn(async () => RATES);
    await mount(files(), { withPlan, rates });
    await choose({ Bitcoin: '100' });
    expect(dates('Start')).toBe('2026-03-02');
    await act(async () => run());
    expect(screen.getAllByText(CREDIT)).toHaveLength(1);
    expect(screen.queryByText(/FX: ECB/u)).toBeNull();
    expect(screen.queryByText(FX)).toBeNull();
    expect(rates).not.toHaveBeenCalled();
  });

  it('a 404 on the rates shows the unpublished state, as the closes’ own 404 does', async () => {
    // The 404 answers 20 ms after the closes, while the busy area still holds the line's place unseen.
    const rates = async (): Promise<Rates> => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return { ok: false, error: { kind: 'unpublished' } };
    };
    await mount(files(), { currency: 'USD', rates });
    expect(await unpublishedLine()).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Run the simulation' })).toBeNull();
    expect(area().getAttribute('aria-busy')).toBe('false');
  });

  it.each(['offline', 'invalid'] as const)('rates that fail (%s) show the failed state with Reload', async (kind) => {
    await mount(files(), { currency: 'USD', rates: async () => ({ ok: false, error: { kind } }) });
    expect(await screen.findByText(FAILED)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy();
  });
});

// The dataset's index (EDUCATION §7, Form; ADR-0052): advisory lines in the picker and on the fill; each coin's own
// file decides what runs.
describe('the simulator screen with the dataset index', () => {
  const search = (text: string) =>
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find a coin' }), { target: { value: text } });
  const describedBy = (name: RegExp) => {
    const id = screen.getByRole('button', { name }).getAttribute('aria-describedby');
    return id === null ? null : document.getElementById(id)?.textContent;
  };

  it('gives each coin to add its first close from the index, or says it has none yet', async () => {
    await mount(files(), { index: INDEX });
    await screen.findByRole('button', { name: 'Run the simulation' });
    await act(async () => search('Bitcoin'));
    // The date as the app writes dates, its spaces no-break ones (CONTENT-STYLE §4).
    expect(describedBy(/^Add Bitcoin \(BTC\)$/)).toMatch(/^Reference closes from 10\sSept\s2013$/u);
    await act(async () => search('Decred'));
    expect(describedBy(/^Add Decred \(DCR\)$/)).toBe('No reference closes yet');
  });

  it('shows no line while the index answers 404, as it does before the hosts serve the dataset', async () => {
    await mount(files());
    await screen.findByRole('button', { name: 'Run the simulation' });
    await act(async () => search('Decred'));
    expect(describedBy(/^Add Decred \(DCR\)$/)).toBeNull();
    expect(screen.queryByText('No reference closes yet')).toBeNull();
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it('an index that fails shows no line and leaves the form, never the failed state', async () => {
    await mount(files(), { index: { ok: false, error: { kind: 'offline' } } });
    await screen.findByRole('button', { name: 'Run the simulation' });
    await act(async () => search('Bitcoin'));
    expect(describedBy(/^Add Bitcoin \(BTC\)$/)).toBeNull();
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it('a fill names the plan’s coins the index does not list', async () => {
    const btcOnly = INDEX.ok
      ? { ok: true as const, value: { ...INDEX.value, coins: INDEX.value.coins.slice(0, 1) } }
      : INDEX;
    await mount(files({ ETH: { ok: false, error: { kind: 'unpublished' } } }), { withPlan: true, index: btcOnly });
    await screen.findByRole('button', { name: 'Run the simulation' });
    await act(async () => press('Fill in from your plan'));
    const line = screen.getByText('No reference closes for Ethereum yet.');
    expect(line.getAttribute('role')).toBe('status');
  });

  // The line names only coins with a row in the split, whatever told the screen a removed one has no closes (20p).
  it.each([
    ['the index leaves it out', { ok: true as const, value: { currency: 'EUR' as const, coins: [] } }],
    ['the index lists it and its file answers none', INDEX],
    ['the index read fails', { ok: false as const, error: { kind: 'offline' as const } }],
  ])('a coin removed after the fill leaves the line when %s', async (_, index) => {
    await mount(files({ ETH: { ok: false, error: { kind: 'unpublished' } } }), { withPlan: true, index });
    await screen.findByRole('button', { name: 'Run the simulation' });
    await act(async () => press('Fill in from your plan'));
    await screen.findByText('No reference closes for Ethereum yet.');
    await act(async () => press('Remove Ethereum'));
    expect(screen.queryByText(/Ethereum yet\.$/u)).toBeNull();
  });

  it('with Decred alone at 100 %, Run shows its own line and no date error (20b)', async () => {
    await mount(files({ DCR: { ok: false, error: { kind: 'unpublished' } } }), { index: INDEX });
    await choose({ Decred: '100' });
    await act(async () => run());
    expect(screen.getByText(/^No reference closes for Decred yet\. Set/)).toBeTruthy();
    expect(screen.queryByText('Choose a full date: day, month, and year.')).toBeNull();
    expect(document.activeElement).toBe(box('Decred share (%)'));
  });
});
