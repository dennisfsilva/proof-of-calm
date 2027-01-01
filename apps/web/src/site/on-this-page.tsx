import { Fold } from '@proofofcalm/ui/components/fold';
import { useId } from 'react';
import type { PageLanguage } from '../../lib/site/pages';
import { siteTranslator } from '../../lib/site-messages';
import { type TextSection, unbroken } from './long-text';

// The list of a long page's sections (docs/DESIGN.md §8), each a link to its heading. A phone has it in a closed fold
// under the way to the page's siblings, and from 900 px it stands open in the left column and stays in sight. The page
// runs no script that could move one list between the two places, so it is written twice, and one is always gone. Paper
// has neither: it follows no link.

type OnThisPageProps = { sections: readonly TextSection[]; language: PageLanguage };

type Entries = readonly Pick<TextSection, 'id' | 'title' | 'under'>[];

/** The entries of one level; `inset` stands them one step in, under the section they belong to. */
function Sections({ sections, inset = false }: { sections: Entries; inset?: boolean }) {
  return (
    <ol className={inset ? 'pl-4.5' : undefined}>
      {sections.map(({ id, title, under = [] }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            className="group/entry flex min-h-target items-center text-pretty py-1.25 leading-[1.3] no-underline"
          >
            <span className="wrap-break-word min-w-0 decoration-[1.5px] group-hover/entry:underline">
              {unbroken(title)}
            </span>
          </a>
          {under.length > 0 && <Sections sections={under} inset />}
        </li>
      ))}
    </ol>
  );
}

export function OnThisPage({ sections, language }: OnThisPageProps) {
  const label = siteTranslator('site', language)('frame.index');
  const heading = useId();
  return (
    <>
      <Fold title={label} className="mt-3 border-b min-[56.25rem]:hidden print:hidden">
        <nav aria-label={label} className="pb-2">
          <Sections sections={sections} />
        </nav>
      </Fold>
      {/* The room at its sides and its end moves no letter: it keeps the ring of a link whole where the list scrolls in
          itself, and `scroll-py` keeps as much between a link that takes the focus and the edge. The margin at its right and that room are together the `AIR`
          of `page.tsx`, so larger text cuts no word of the list. */}
      <nav
        aria-labelledby={heading}
        className="sticky top-6 mt-7.5 mr-[clamp(0.25rem,100cqi/2.4-12.5rem,3.5rem)] -ml-2 hidden max-h-[calc(100vh-3rem)] scroll-py-2 overflow-y-auto px-2 pb-2 min-[56.25rem]:block print:hidden"
      >
        <p id={heading} className="font-semibold text-[1rem] text-ink-2">
          {label}
        </p>
        <Sections sections={sections} />
      </nav>
    </>
  );
}
