import {
  type CalendarDate,
  type CoinId,
  type CurrencyCode,
  compareDates,
  convertCloses,
  type Percent,
  type PriceHistory,
  type Result,
  type SensitivityRow,
  type Simulation,
  simulate,
  startDateSensitivity,
} from '@proofofcalm/core';
import type { Dataset, DatasetIndex, FxCurrency, FxFile } from '@proofofcalm/data';
import { Button } from '@proofofcalm/ui/components/button';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'use-intl';
import {
  type ClosesCredit,
  type ClosesFailure,
  creditOf,
  firstCloses,
  loadDatasetIndex,
  loadRates,
  loadReferenceCloses,
  toPriceHistory,
  usdCoinsOf,
} from '../../../lib/closes/reference-closes';
import { useFormatters, usePlatform, useSnapshot } from '../../../lib/services';
import { type ClosesRange, defaultWindow } from '../lib/simulator-dates';
import type { ClosesByCoin, SimulatorInputs } from '../lib/simulator-form';
import { SimulationView } from './simulation-view';
import { SimulatorForm } from './simulator-form';

// The simulator at /learn/simulator (docs/EDUCATION.md §7), its own chunk under Learn's. Learn's index row for
// the module `simulator` links here while the publish switch's `display` is on (packages/data/README.md). BTC's file decides the screen: not published
// yet, failed with Reload, or the form; each coin the form adds has its file asked once, and a file that fails for
// any reason but a 404 fails the screen as BTC's does. A run shows the result under its heading until an edit. The
// run's currency is the plan's pay currency, EUR without a plan: in another, the ECB's rates of that currency are asked
// once, their 404 or failure reads as the closes' own, and every coin's closes are converted before the window, the
// form's ranges and the run (EDUCATION §7 and §8).

/** The coin whose file is asked first: its answer says whether the closes are published at all. */
const FIRST_COIN = 'BTC' as CoinId;

type Loaded = Result<Dataset, ClosesFailure>;
type Rates = Result<FxFile, ClosesFailure>;
type Shown = {
  readonly simulation: Simulation;
  readonly sensitivity: readonly SensitivityRow[];
  readonly feePercent: Percent;
  readonly closesFrom: CalendarDate;
  readonly credit: ClosesCredit;
  /** The funded coins with a day in that span converted from Kraken's US dollar close, as their rows name them. */
  readonly usdNames: readonly string[];
};

export type SimulatorScreenProps = {
  /** The dataset's loader; the tests pass their own. */
  readonly load?: (coin: CoinId) => Promise<Loaded>;
  /** The dataset index's loader; the tests pass their own. */
  readonly loadIndex?: () => Promise<Result<DatasetIndex, ClosesFailure>>;
  /** The ECB rates' loader for a plan in another currency than EUR; the tests pass their own. */
  readonly loadRates?: (currency: FxCurrency) => Promise<Rates>;
};

/** The first and last day of a history; null for one without a day (converted closes no rate reaches). */
function rangeOf(history: PriceHistory): ClosesRange | null {
  const [first, last] = [history[0], history.at(-1)];
  return first === undefined || last === undefined ? null : { first: first[0], last: last[0] };
}

const failure = (result: Loaded | Rates | undefined, unpublished: boolean) =>
  result !== undefined && !result.ok && (result.error.kind === 'unpublished') === unpublished;

function Failed() {
  const t = useTranslations('learn.simulator');
  const shell = useTranslations('shell.screenError');
  const platform = usePlatform();
  return (
    <div className="flex flex-col items-start gap-stack-lg">
      <p className="text-16">{t('failed')}</p>
      <Button variant="secondary" onClick={() => platform.reload()}>
        {shell('reload')}
      </Button>
    </div>
  );
}

export function SimulatorScreen(props: SimulatorScreenProps) {
  const currency = useSnapshot((snapshot) => snapshot.plan?.payCurrency ?? 'EUR');
  // A plan that arrives or changes its currency starts the screen over in that currency.
  return <Simulator key={currency} currency={currency} {...props} />;
}

function Simulator({
  load = loadReferenceCloses,
  loadIndex = loadDatasetIndex,
  loadRates: askRates = loadRates,
  currency,
}: SimulatorScreenProps & { readonly currency: CurrencyCode }) {
  const t = useTranslations('learn.simulator');
  const f = useFormatters();
  const plan = useSnapshot((snapshot) => snapshot.plan);
  const [files, setFiles] = useState<Readonly<Record<CoinId, Loaded>>>({});
  const [chosen, setChosen] = useState<readonly CoinId[]>([]);
  const [funded, setFunded] = useState<readonly CoinId[]>([]);
  const [shown, setShown] = useState<Shown | null>(null);
  const [filled, setFilled] = useState(false);
  const [runs, setRuns] = useState(0);
  const [firsts, setFirsts] = useState<ReadonlyMap<CoinId, CalendarDate>>();
  const [rates, setRates] = useState<Rates>();
  const fx = currency === 'EUR' ? null : currency;
  const heading = useRef<HTMLHeadingElement>(null);
  const asked = useRef(new Set<CoinId>());
  const alive = useRef(true);

  // Each coin's file once: a coin removed and added again keeps the answer it had.
  const ask = useCallback(
    (coin: CoinId) => {
      if (asked.current.has(coin)) return;
      asked.current.add(coin);
      const settle = (result: Loaded) => {
        if (alive.current) setFiles((current) => ({ ...current, [coin]: result }));
      };
      load(coin).then(settle, () => settle({ ok: false, error: { kind: 'offline' } }));
    },
    [load],
  );
  useEffect(() => {
    alive.current = true;
    ask(FIRST_COIN);
    return () => {
      alive.current = false;
    };
  }, [ask]);
  // The index is advisory: one that fails, stalls or answers 404 leaves the picker without lines, never the screen.
  useEffect(() => {
    let live = true;
    loadIndex().then(
      (result) => {
        if (live && result.ok) setFirsts(firstCloses(result.value));
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [loadIndex]);
  useEffect(() => {
    if (fx === null) return;
    let live = true;
    const settle = (result: Rates) => live && setRates(result);
    askRates(fx).then(settle, () => settle({ ok: false, error: { kind: 'offline' } }));
    return () => {
      live = false;
    };
  }, [fx, askRates]);
  useEffect(() => {
    if (runs > 0) heading.current?.focus();
  }, [runs]);
  // Each loaded coin's closes in the run's currency; a close no rate reaches is a gap (packages/core convertCloses).
  const histories = useMemo(() => {
    const convert = (history: PriceHistory) => (rates?.ok ? convertCloses(history, rates.value.days) : history);
    return new Map(
      Object.entries(files).flatMap(([coin, result]) =>
        result.ok ? [[coin as CoinId, convert(toPriceHistory(result.value))] as const] : [],
      ),
    );
  }, [files, rates]);
  const rangeFor = (coin: CoinId) => {
    const history = histories.get(coin);
    return history === undefined ? null : rangeOf(history);
  };

  const first = files[FIRST_COIN];
  // Only a 404 or a dataset with no day says a coin has no closes; anything else is the network or the file.
  const broken = [...Object.values(files), rates].some((result) => failure(result, false));
  const closes: ClosesByCoin = Object.fromEntries(
    chosen.flatMap((coin) => (files[coin] === undefined ? [] : [[coin, rangeFor(coin) ?? 'none']])),
  );
  // The window over the funded coins alone, as readForm bounds the dates: a 0 % coin's closes never move them.
  const ranges = funded.flatMap((coin) => {
    const range = closes[coin];
    return range === undefined || range === 'none' ? [] : [range];
  });
  const window = defaultWindow(ranges);
  // BTC's first day only while no coin is chosen; a split with no window has no day to give.
  const dataFrom = chosen.length > 0 ? window?.first : rangeFor(FIRST_COIN)?.first;

  const onCoins = (ids: CoinId[], bought: CoinId[]) => {
    setChosen(ids);
    setFunded(bought);
    for (const id of ids) ask(id);
  };
  const onRun = (input: SimulatorInputs, names: ReadonlyMap<CoinId, string>) => {
    const coins = Object.fromEntries(
      chosen.flatMap((coin) => {
        const history = histories.get(coin);
        return history === undefined ? [] : [[coin, history]];
      }),
    );
    const full = { ...input, histories: { currency, coins } };
    const simulation = simulate(full);
    // readForm checks what the core checks, so a refusal here is not expected; it shows no result.
    if (!simulation.ok) return setShown(null);
    // The credit names whose closes the Result shows: the funded coins' alone, over the chart's days and every table
    // row's, so from the earliest row's start to the run's end (a day before a coin's closes does not exist).
    const bought = funded.flatMap((coin) => {
      const result = files[coin];
      return result?.ok ? [result.value] : [];
    });
    const sensitivity = startDateSensitivity(full);
    const from = sensitivity.reduce(
      (earliest, row) => (compareDates(row.startDate, earliest) < 0 ? row.startDate : earliest),
      input.startDate,
    );
    setShown({
      simulation: simulation.value,
      sensitivity,
      feePercent: input.feePercent ?? ('0' as Percent),
      closesFrom: window?.first ?? input.startDate,
      credit: creditOf(bought, from, input.endDate),
      usdNames: usdCoinsOf(bought, from, input.endDate).map((coin) => names.get(coin) ?? coin),
    });
    setRuns((count) => count + 1);
  };

  const busy = first === undefined || (fx !== null && rates === undefined);
  const body = () => {
    if (busy) {
      // The unpublished line's length, unseen, keeps the area's place while the closes are asked for.
      return (
        <p aria-hidden className="invisible text-16">
          {t('unpublished')}
        </p>
      );
    }
    if (failure(first, true) || failure(rates, true)) return <p className="text-16">{t('unpublished')}</p>;
    if (broken) return <Failed />;
    return (
      <>
        <SimulatorForm
          closes={closes}
          window={window}
          plan={plan}
          currency={currency}
          onCoins={onCoins}
          onRun={onRun}
          onEdit={() => setShown(null)}
          onFill={() => setFilled(true)}
          firstCloses={firsts}
          {...(dataFrom === undefined ? {} : { startDescription: t('dataFrom', { date: f.date(dataFrom) }) })}
        />
        {shown !== null && (
          <section className="flex flex-col gap-stack-md">
            <h2 ref={heading} tabIndex={-1} className="text-20">
              {t('result.heading')}
            </h2>
            <SimulationView
              simulation={shown.simulation}
              sensitivity={shown.sensitivity}
              currency={currency}
              converted={fx !== null}
              closesFrom={shown.closesFrom}
              feePercent={shown.feePercent}
              credit={shown.credit}
              usdNames={shown.usdNames}
            />
            {filled && <p className="text-16">{t('result.portfolio')}</p>}
          </section>
        )}
      </>
    );
  };
  return (
    <>
      <h1 className="text-28">{t('title')}</h1>
      <div data-testid="simulator-result" aria-busy={busy} className="flex flex-col gap-stack-lg">
        {body()}
      </div>
    </>
  );
}
