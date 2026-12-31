import { Fold } from '@proofofcalm/ui/components/fold';
import type { ReactNode } from 'react';
import { appTranslator } from '../../lib/app-messages';
import { APP_OPENS } from '../../lib/site/opening';
import type { PageLanguage } from '../../lib/site/pages';
import { siteTranslator, useSiteLanguage } from '../../lib/site-messages';
import { SiteFrame } from './frame';
import { ownerValues } from './legal';
import { longDate } from './long-date';
import { LINKS, unbroken } from './long-text';
import { Mail } from './mail';
import { PageMain } from './page';

// Help before the app opens (docs/UX.md §3): nine questions, each closed over its answer, and where to write. The
// questions and answers are the app's own (`packages/app/src/features/help`); the title and the day are the site's.

/** Each group and its questions, in the order of the page; the names are the message keys. */
const GROUPS = [
  { group: 'writing', questions: ['years', 'sell', 'moved'] },
  { group: 'figures', questions: ['price', 'invested', 'shades'] },
  { group: 'safe', questions: ['where', 'phone', 'recover'] },
] as const;

type Group = (typeof GROUPS)[number];
/** The message of each question, its key checked against its own group's. */
type QuestionKey = { [G in Group as G['group']]: `${G['group']}.${G['questions'][number]}` }[Group['group']];

/** What the app links to a screen of its own is plain words here: there is no app to lead into yet. */
const plain = (chunks: ReactNode) => chunks;
const IN_THE_APP = { import: plain, transfer: plain, backup: plain, move: plain };

/** No wider than a tenth of the window, as the page's title is, so large text never leaves it larger than that. */
const HEADING =
  'wrap-break-word text-[length:min(var(--type-title),10vw)] leading-(--type-title-leading) tracking-(--type-title-tracking) min-[56.25rem]:text-[length:min(1.375rem,10vw)]';

/** `owner` is the owner file; a test passes a filled one. */
export function HelpPage({ owner }: { owner?: ReturnType<typeof ownerValues> }) {
  const language: PageLanguage = useSiteLanguage() === 'pt-PT' ? 'pt-PT' : 'en';
  const site = siteTranslator('help', language);
  const t = appTranslator('help', language);
  const { email } = owner ?? ownerValues(language);
  return (
    <SiteFrame page="help" language={language}>
      <PageMain
        title={site('title')}
        lead={unbroken(site('lead', { date: longDate(language)(APP_OPENS) }))}
        asideLast
        aside={
          <section aria-labelledby="more" className="mt-11 min-[56.25rem]:mr-16">
            <h2 id="more" className={HEADING}>
              {t('more.title')}
            </h2>
            <p className={`${LINKS} wrap-break-word mt-1.25 max-w-[34em]`}>
              {t.rich('more.p1', { email, mail: (chunks) => <Mail address={email}>{chunks}</Mail> })}
            </p>
          </section>
        }
      >
        <div className="wrap-break-word flex flex-col gap-8">
          {GROUPS.map(({ group, questions }) => (
            <section key={group} aria-labelledby={group}>
              <h2 id={group} className={`${HEADING} pb-2`}>
                {t(`groups.${group}.title`)}
              </h2>
              {questions.map((question) => {
                const key = `${group}.${question}` as QuestionKey;
                return (
                  <Fold key={key} title={t(`groups.${key}.q`)} className="[&>p]:max-w-[40em]">
                    <p>{t.rich(`groups.${key}.a1`, IN_THE_APP)}</p>
                    {key === 'writing.years' && <p>{t.rich('groups.writing.years.a2', IN_THE_APP)}</p>}
                  </Fold>
                );
              })}
            </section>
          ))}
        </div>
      </PageMain>
    </SiteFrame>
  );
}
