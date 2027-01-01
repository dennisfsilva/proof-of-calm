import { CHECKED_DAY, type Guide, type GuideBlock, type GuidePart, type GuideText } from '@proofofcalm/content/guides';
import type { CalendarDate } from '@proofofcalm/core';
import { Fragment, type ReactNode } from 'react';
import { FRONT_IS_LANDING, PAGES, type PageLanguage } from '../../lib/site/pages';
import { FactsTable } from './facts-table';
import { SiteFrame } from './frame';
import { longDate } from './long-date';
import { BULLETS, LINKS, LongText, Subheading, unbroken } from './long-text';
import { OnThisPage } from './on-this-page';
import { CLOSING, PageMain } from './page';
import { SharesQuestion } from './question';

// The guide to tax in Portugal (docs/UX.md §12), drawn from its text in packages/content/guides: the answer first, then
// the way to a reader's own case, then the sections. No script, and no word of its own: what it says is in that text.

type GuideProps = { guide: Guide; language: PageLanguage };

/** The section a reader's first open question leads to. */
const OPEN_SECTION = '#g-open';

/** A list of sources, and what is said after it: smaller and quieter than the text it stands behind. */
const SOURCES = 'text-pretty text-ink-2 text-small [&_a]:text-inherit';

/**
 * Whether an address of ours has its page, in the language the address is in. One the table does not know is a mistake.
 * The guide calls the landing page the front page, so it leads there only from the day it is.
 */
function hasPage(href: string): boolean {
  if (!href.startsWith('/')) return true;
  const [address] = href.split('#');
  for (const { name, path, built } of PAGES) {
    const language = (['en', 'pt-PT'] as const).find((each) => (path as Record<string, string>)[each] === address);
    if (language === undefined) continue;
    return (name !== 'landing' || FRONT_IS_LANDING) && (built as readonly PageLanguage[]).includes(language);
  }
  throw new Error(`the guide links ${href}, which is no page of this site (lib/site/pages.ts)`);
}

const allBuilt = (text: GuideText) => text.every((piece) => typeof piece === 'string' || hasPage(piece.href));

/** The block, unless it is a paragraph that leads to a page which is not built: then the page does without it. */
function shown(block: GuideBlock): boolean {
  if (block.kind === 'table' && !block.rows.flat().every(allBuilt)) {
    throw new Error(`the guide's table on line ${block.line} links a page that is not built`);
  }
  return block.kind !== 'text' || allBuilt(block.text);
}

/** A paragraph the page has a place of its own for, so it cannot do without it. */
function needed(block: GuideBlock): GuideBlock {
  if (shown(block)) return block;
  throw new Error(
    `the guide's paragraph on line ${block.line} links a page that is not built, and it cannot be left out`,
  );
}

/** A text's plain words, with the day of the check where the text asks for it. */
const dated = (words: string, { lastReviewed }: Guide, language: PageLanguage) =>
  words.replaceAll(CHECKED_DAY, longDate(language)(lastReviewed as CalendarDate));

/** A paragraph that is one link and nothing else, as the sources are. */
const onlyLink = (block: GuideBlock) =>
  block.kind === 'text' && block.text.length === 1 && typeof block.text[0] === 'object';

/** The blocks in order, with neighbours that are one link each kept together: those make a list. */
function grouped(blocks: readonly GuideBlock[]): GuideBlock[][] {
  const groups: GuideBlock[][] = [];
  for (const block of blocks.filter(shown)) {
    const before = groups.at(-1);
    if (before?.[0] && onlyLink(before[0]) && onlyLink(block)) before.push(block);
    else groups.push([block]);
  }
  return groups;
}

export function GuidePage({ guide, language }: GuideProps): ReactNode {
  const parts = guide.sections.flatMap((section) => [section, ...section.under]);
  const inOrder = [guide.lead, guide.checked, guide.ways, guide.general, ...parts.flatMap(({ blocks }) => blocks)];
  const firstOpen = inOrder.find((block) => block.kind === 'text' && block.open !== undefined && shown(block));
  if (firstOpen && !parts.some(({ id }) => `#${id}` === OPEN_SECTION)) {
    throw new Error(
      `the guide has an open question on line ${firstOpen.line}, and no section ${OPEN_SECTION} on what is open`,
    );
  }

  const words = (text: GuideText): ReactNode =>
    text.map((piece, index) => {
      if (typeof piece === 'string') {
        const links = { linkBefore: index > 0, linkAfter: index < text.length - 1 };
        return <Fragment key={index}>{unbroken(dated(piece, guide, language), links)}</Fragment>;
      }
      const away = piece.href.startsWith('https:') && { target: '_blank', rel: 'noopener noreferrer' };
      return (
        <a key={index} href={piece.href} {...away}>
          {piece.text}
        </a>
      );
    });

  /** A paragraph's words, its open question marked first; nothing for a paragraph the page does without. */
  const paragraph = (block: GuideBlock): ReactNode => {
    if (block.kind !== 'text' || !shown(block)) return null;
    const open = block === firstOpen ? <a href={OPEN_SECTION}>{block.open}</a> : block.open;
    return (
      <>
        {open && <b className="font-semibold">{open}</b>}
        {words(block.text)}
      </>
    );
  };

  /** A cell: '' where the text has none, and a paragraph where it links, as every link inside a sentence stands. */
  const cell = (text: GuideText): ReactNode => {
    if (text.length === 0) return '';
    return text.some((piece) => typeof piece === 'object') ? <p className="inline">{words(text)}</p> : words(text);
  };

  const body = ({ title, blocks }: GuidePart): ReactNode => {
    const groups = grouped(blocks);
    const list = groups.findIndex(([block]) => block !== undefined && onlyLink(block));
    return groups.map((group, index) => {
      const [block] = group;
      if (block === undefined) return null;
      if (onlyLink(block)) {
        return (
          <ul key={block.line} className={`${BULLETS} ${SOURCES}`}>
            {group.map((each) => (
              <li
                key={each.line}
                className="[&_a]:block [&_a]:min-h-target [&_a]:w-fit [&_a]:max-w-full [&_a]:py-2.75 print:[&_a]:min-h-0 print:[&_a]:py-0.5"
              >
                {paragraph(each)}
              </li>
            ))}
          </ul>
        );
      }
      if (block.kind === 'text') {
        const afterList = list !== -1 && index > list;
        return (
          <p key={block.line} className={afterList ? SOURCES : undefined}>
            {paragraph(block)}
          </p>
        );
      }
      if (block.kind === 'table') {
        const rows = block.rows.map(([one, two, three]) => [cell(one), cell(two), cell(three)] as const);
        return <FactsTable key={block.line} caption={title} head={block.head} rows={rows} />;
      }
      // The law is quoted in its own language on both pages.
      return (
        <blockquote key={block.line} lang="pt-PT" className="border-line-2 border-l-3 pl-4.5 font-serif">
          <p>{unbroken(block.text)}</p>
        </blockquote>
      );
    });
  };

  const sections = guide.sections.map((section) => ({
    id: section.id,
    title: section.title,
    under: section.under.filter(({ inIndex }) => inIndex),
    body: (
      <>
        {body(section)}
        {section.under.map((part) => (
          <Fragment key={part.id}>
            <Subheading id={part.id} title={part.title} />
            {body(part)}
          </Fragment>
        ))}
      </>
    ),
  }));

  return (
    <SiteFrame page="guide" language={language} source>
      <PageMain
        title={guide.title}
        lead={paragraph(needed(guide.lead))}
        note={
          <p className={`${LINKS} wrap-break-word text-pretty text-ink-2 text-small`}>
            {paragraph(needed(guide.checked))}
          </p>
        }
        ways={<p>{paragraph(needed(guide.ways))}</p>}
        aside={<OnThisPage sections={sections} language={language} />}
      >
        <LongText before={<p>{paragraph(needed(guide.general))}</p>} sections={sections} />
        <div className={`${LINKS} mt-14 border-line border-t pt-5 print:mt-4 print:pt-3`}>
          <p className={CLOSING}>{paragraph(needed(guide.end))}</p>
        </div>
        {language === 'pt-PT' && <SharesQuestion />}
      </PageMain>
    </SiteFrame>
  );
}

/** What a search engine says under the title: the guide's first sentences, as plain words. */
export function guideDescription(guide: Guide, language: PageLanguage): string {
  if (guide.lead.kind !== 'text') return '';
  const words = guide.lead.text.map((piece) => (typeof piece === 'string' ? piece : piece.text));
  return dated(words.join(''), guide, language);
}
