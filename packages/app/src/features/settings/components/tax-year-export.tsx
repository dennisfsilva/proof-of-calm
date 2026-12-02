import {
  assertNever,
  type CalendarDate,
  type CoinId,
  compareDates,
  defaultTaxYear,
  type Result,
  taxYearSpan,
  taxYears,
} from '@proofofcalm/core';
import type { DatasetIndex } from '@proofofcalm/data';
import { Button } from '@proofofcalm/ui/components/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@proofofcalm/ui/components/select';
import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'use-intl';
import { BRAND } from '../../../lib/brand';
import type { LoadFileCloses } from '../../../lib/closes/file-closes';
import type { ClosesFailure } from '../../../lib/closes/reference-closes';
import { reportError } from '../../../lib/errors';
import {
  useFormatters,
  useProfileLoad,
  useRules,
  useRulesSettled,
  useServices,
  useSnapshot,
  useToday,
} from '../../../lib/services';
import { dataActions } from '../actions';
import { logCoins, useTaxYearWords } from '../tax-year';

// The tax-year export under Your data's export buttons (docs/DOMAIN.md §3.13), below the one export line that
// covers it (docs/LEGAL.md §4): the ui Select of the country's tax years, newest first, the latest ended one
// chosen, then the button. A year across two calendar years reads as the UK card writes it, "2026 to 2027".
// Once a load has settled without the country's rules or profile it says they are not on the device and offers
// nothing; while either loads (the profile after boot, the rules after a change of country) it renders nothing.
// Every computation model has a file (settings/tax-year.ts): the per-lot one, France's cessions and the
// Netherlands' snapshot; the switch ends in assertNever, so a new model fails the typecheck here first.
// Not a native <select>: one mounting in WebKit records a style-src-attr violation under the hashed CSP
// (docs/SECURITY.md §4); the ui Select does not.
// For France and the Netherlands, while the data package's csv switch is on, the dataset's index loads once and
// one line under the button says how far the reference closes reach and which of the log's coins have none
// (docs/DOMAIN.md §3.13); nothing shows while it loads or after a failure, so the button never moves.

type LoadIndex = () => Promise<Result<DatasetIndex, ClosesFailure>>;

// Loaded on demand, as tax-year.ts loads the closes: the reader is the simulator's, kept out of Today's chunks. The
// publish switch is read there too, from the closes' module, so the data package's PUBLISH stays in its chunk.
const indexFromSite: LoadIndex = async () => (await import('../../../lib/closes/reference-closes')).loadDatasetIndex();
const csvOn = async () => (await import('../../../lib/closes/file-closes')).PUBLISH.csv;

/** How far the published closes of the log's coins reach (the earliest last close) and the coins with none. */
function closesReach(index: DatasetIndex, coins: readonly CoinId[]) {
  const last = new Map(index.coins.map(({ coin, last }) => [coin, last]));
  const dates = coins.flatMap((coin) => last.get(coin) ?? []).sort(compareDates);
  return { date: dates[0] ?? null, missing: coins.filter((coin) => !last.has(coin)) };
}

/** The index of the dataset while a valued file (France, the Netherlands) is offered and the switch is on. */
function useDatasetIndex(valued: boolean, loadIndex: LoadIndex): DatasetIndex | null {
  const [index, setIndex] = useState<DatasetIndex | null>(null);
  useEffect(() => {
    if (!valued) return;
    let cancelled = false;
    void csvOn()
      .then((on) => (on && !cancelled ? loadIndex() : null))
      .then(
        (result) => {
          if (!cancelled && result?.ok) setIndex(result.value);
        },
        () => undefined,
      );
    return () => {
      cancelled = true;
    };
  }, [valued, loadIndex]);
  return valued ? index : null;
}

export function TaxYearExport({
  loadCloses,
  loadIndex = indexFromSite,
}: {
  loadCloses?: LoadFileCloses;
  loadIndex?: LoadIndex;
} = {}) {
  const t = useTranslations('settings.data');
  const tErrors = useTranslations('errors');
  const format = useFormatters();
  const words = useTaxYearWords();
  const services = useServices();
  const actions = useMemo(() => dataActions(services), [services]);
  const rules = useRules();
  const rulesSettled = useRulesSettled();
  const { profile, settled: profileSettled } = useProfileLoad(rules?.code);
  const plan = useSnapshot((snapshot) => snapshot.plan);
  const entries = useSnapshot((snapshot) => snapshot.entries);
  const today = useToday();
  const [chosen, setChosen] = useState<number | null>(null);
  const [failed, setFailed] = useState<'not-saved' | 'unknown' | null>(null);
  const kind = rules?.computationModel.kind;
  const index = useDatasetIndex(kind === 'portfolio-wide' || kind === 'wealth-snapshot', loadIndex);

  const notLoaded = <p className="text-ink-2">{t('taxYear.notLoaded')}</p>;
  if (rules === null) return rulesSettled ? notLoaded : null;
  const model = rules.computationModel;
  switch (model.kind) {
    case 'per-lot':
    case 'portfolio-wide':
    case 'wealth-snapshot':
      break;
    default:
      return assertNever(model);
  }
  if (profile === null) return profileSettled ? notLoaded : null;
  const years = taxYears(entries, rules.taxYear, today);
  if (years.length === 0) return <p className="text-ink-2">{t('taxYear.noEntries')}</p>;
  const year = chosen !== null && years.includes(chosen) ? chosen : defaultTaxYear(entries, rules.taxYear, today);

  const label = (endingIn: number) => {
    const span = taxYearSpan(rules.taxYear, endingIn);
    const from = span.from.slice(0, 4);
    const name = from === String(endingIn) ? from : t('taxYear.span', { from, to: String(endingIn) });
    return today <= span.to ? t('taxYear.running', { year: name }) : name;
  };

  const coins = index === null || plan === null ? [] : logCoins(plan, entries);
  const closes = index === null ? null : closesReach(index, coins);
  const reach =
    closes === null || coins.length === 0
      ? null
      : t('taxYear.closes', {
          // `none` selects the wording for a log whose coins have no published closes at all.
          date: closes.date === null ? 'none' : format.date(closes.date as CalendarDate),
          coins: format.list(closes.missing),
          count: closes.missing.length,
        });

  const exportYear = async () => {
    if (year === null) return;
    try {
      setFailed((await actions.exportTaxYear(year, words, loadCloses)) ? null : 'not-saved');
    } catch (error) {
      reportError(error);
      setFailed('unknown');
    }
  };

  return (
    <div className="flex flex-col gap-stack-sm">
      <div className="flex flex-col gap-stack-xs">
        <Select<number> value={year} onValueChange={(value) => value !== null && setChosen(value)}>
          <SelectLabel>{t('taxYear.label')}</SelectLabel>
          <SelectTrigger>
            <SelectValue>{(value: number | null) => (value === null ? null : label(value))}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {years.map((endingIn) => (
              <SelectItem key={endingIn} value={endingIn}>
                {label(endingIn)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap gap-target-gap">
        <Button variant="secondary" onClick={() => void exportYear()}>
          {t('taxYear.export')}
        </Button>
      </div>
      {reach !== null && <p className="text-ink-2">{reach}</p>}
      {failed !== null && (
        <p role="alert" className="text-ink">
          {failed === 'unknown' ? tErrors('unknown', { product: BRAND.name }) : t('exportNotSaved')}
        </p>
      )}
    </div>
  );
}
