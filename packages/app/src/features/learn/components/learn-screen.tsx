import { lazy, type ReactNode } from 'react';
import { useTranslations } from 'use-intl';
import { loadNamespace } from '../../../lib/i18n';
import { Link, Redirect, Route, Switch } from '../../../lib/navigation';
import { useServices } from '../../../lib/services';
import { useModuleBody, useModuleIndex } from '../lib/bodies';
import { TAXES_MODULE } from '../lib/taxes';
import { BACK_LINK, CountryList, CountryRoute, CountryRows, PlanCountryCard } from './country-library';
import { ModuleIndex } from './module-index';
import { ModuleView } from './module-view';
import { FALL_MODULE, ThisFallPage, useFallModel } from './this-fall-page';

const PAGE = 'mx-auto flex w-full max-w-reading flex-col gap-stack-lg px-gutter py-stack-lg';
// The index from inside the nest, absolute: `/` here would resolve to `/learn/`, with the trailing slash.
const INDEX = '~/learn';

// Its own chunk, which holds the dataset's schema: the Learn chunk stays as it was, and the screen suspends to the
// route table's empty fallback until it arrives (ADR-0045 §9). Its words are in the learn namespace already loaded,
// and the form's coin editor, amount and buy day reuse the plan namespace's, loaded with the chunk.
const SimulatorScreen = lazy(() =>
  Promise.all([import('./simulator-screen'), loadNamespace('plan'), loadNamespace('closes')]).then(([m]) => ({
    default: m.SimulatorScreen,
  })),
);

const fallLink = (chunks: ReactNode) => (
  <Link href="/fall-under-way" className="text-ink underline underline-offset-4 hover:text-ink-2">
    {chunks}
  </Link>
);

/** On the route of When the market drops alone, never in its sheet: a line to the fall page while a fall is under way. */
function FallUnderWayLine() {
  const t = useTranslations('learn.module');
  const model = useFallModel();
  if (model?.state !== 'episode') return null;
  return <p className="text-16">{t.rich('fallUnderWay', { page: fallLink })}</p>;
}

// What stands above a module's text on its route: the fall line, and the card of the plan's country for the tax module,
// which also ends with the library's rows (docs/EDUCATION.md §4).
const LEADS: Partial<Record<string, () => ReactNode>> = {
  [FALL_MODULE]: () => <FallUnderWayLine />,
  [TAXES_MODULE]: () => <PlanCountryCard />,
};

function ModuleRoute({ slug }: { slug: string }) {
  const t = useTranslations('learn');
  const shown = useModuleBody(slug, useServices().language);
  if (shown === undefined) return <Redirect to={INDEX} replace />;
  return (
    <div className={PAGE}>
      <Link href={INDEX} className={BACK_LINK}>
        {t('module.back')}
      </Link>
      <ModuleView module={shown.module} Body={shown.Body} language={shown.language} lead={LEADS[slug]?.()} />
      {slug === TAXES_MODULE && <CountryRows />}
    </div>
  );
}

/**
 * The index, each module in the person's language where it has a translation (ADR-0057), with the fall page's row
 * while a fall of the held coins is under way on this device.
 */
function IndexRoute() {
  const model = useFallModel();
  const modules = useModuleIndex(useServices().language);
  return (
    <div className={PAGE}>
      <ModuleIndex modules={modules} thisFall={model?.state === 'episode'} />
    </div>
  );
}

/** The link back to the index, above a page that is not a module's. */
function BackToIndex() {
  const t = useTranslations('learn.module');
  return (
    <Link href={INDEX} className={BACK_LINK}>
      {t('back')}
    </Link>
  );
}

// Learn's routes, nested under `/learn` by the route table: the index, the country library, the fall page and the
// simulator ahead of the modules' `/:slug`, one module, and back to the index from anything else below it.
export function LearnScreen() {
  return (
    <Switch>
      <Route path="/">
        <IndexRoute />
      </Route>
      <Route path="/countries">
        <div className={PAGE}>
          <CountryList />
        </div>
      </Route>
      <Route path="/countries/:code">
        {({ code }) => (
          <div className={PAGE}>
            <CountryRoute code={code} />
          </div>
        )}
      </Route>
      <Route path="/fall-under-way">
        <div className={PAGE}>
          <ThisFallPage />
        </div>
      </Route>
      <Route path="/simulator">
        <div className={PAGE}>
          <BackToIndex />
          <SimulatorScreen />
        </div>
      </Route>
      <Route path="/:slug">{({ slug }) => <ModuleRoute slug={slug} />}</Route>
      <Route>
        <Redirect to={INDEX} replace />
      </Route>
    </Switch>
  );
}
