import { actionClasses } from '@proofofcalm/ui/components/action-button';
import { pageLink } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';

// Do you also hold shares or ETFs? The one question of the public site (docs/PRODUCT.md §8, ADR-0074 item 4), at the
// foot of a page in Portuguese. Each answer is a link to a small page of its own (answer.tsx) whose openings are
// counted, and nothing else is kept: no form, script, cookie or query. `nofollow` asks crawlers not to press for anyone.

const ANSWERS = [
  { page: 'answer-yes', label: 'yes' },
  { page: 'answer-no', label: 'no' },
] as const;

/** In Portuguese whatever page it stands on; nothing while an answer has no page to lead to. */
export function SharesQuestion() {
  const t = siteTranslator('question', 'pt-PT');
  const ways = ANSWERS.flatMap(({ page, label }) => {
    const href = pageLink(page, 'pt-PT');
    return href === null ? [] : [{ href, label: t(label) }];
  });
  if (ways.length < ANSWERS.length) return null;
  return (
    <section
      aria-labelledby="shares"
      className="mt-16 border-line border-t pt-5 min-[56.25rem]:col-start-2 print:hidden"
    >
      <h2
        id="shares"
        className="wrap-break-word text-[length:min(var(--text-title),10vw)] leading-(--type-title-leading) tracking-(--type-title-tracking)"
      >
        {t('title')}
      </h2>
      <p className="wrap-break-word mt-1.5 max-w-[34em] text-pretty">{t('why')}</p>
      <div className="mt-4 flex flex-wrap gap-2.5">
        {ways.map(({ href, label }) => (
          <a key={href} href={href} rel="nofollow" className={`${actionClasses({ variant: 'plain' })} min-w-26`}>
            {label}
          </a>
        ))}
      </div>
    </section>
  );
}
