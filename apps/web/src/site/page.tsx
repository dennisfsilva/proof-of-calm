import type { ReactNode } from 'react';
import { LINKS } from './long-text';

// What stands between the header and the foot of a page of the public site: its title, one sentence, and the rest. One
// column on a phone; from 900 px the title stands over both columns and the rest keeps to the right one. On
// paper it is one column again, with its sizes in points.

/**
 * The title's size at any width and any size of text. It is never wider than a tenth of the window, so that a long
 * word fits a small phone, until the reader's own larger text would leave it smaller than the sentence under it. Then it
 * takes at most 12 % of the window, where that sentence stops too (`--text-intro`).
 */
const TITLE = 'text-[length:min(var(--type-page),max(10vw,min(1.9rem,12vw)))]';

/** Both columns of the page from 900 px, for an element that lays out its own parts in them. */
export const ACROSS = 'min-[56.25rem]:col-span-2 min-[56.25rem]:grid min-[56.25rem]:grid-cols-subgrid';

/**
 * The air at the right of what stands in the page's left column from 900 px. That column is five twelfths of the page,
 * `100cqi/2.4`: large text leaves it 12 of its own rem, and the air is what is over, from 0.75rem to 4rem.
 */
export const AIR = 'min-[56.25rem]:pr-[clamp(0.75rem,100cqi/2.4-12rem,4rem)]';

/**
 * The heading of a part of a page: no wider than a tenth of the window, as the page's title is, so large text never
 * leaves it larger than that. Beside a column a tenth is too much: the longest word there, «transferência», takes 6.9
 * times the size of its text, so from 900 px it is no larger than the left column without its least air, divided by 7.2.
 */
export const HEADING =
  'wrap-break-word text-[length:min(var(--type-title),10vw)] leading-(--type-title-leading) tracking-(--type-title-tracking) min-[56.25rem]:text-[length:min(1.375rem,10vw,(100cqi/2.4-0.75rem)/7.2)] print:break-inside-avoid print:break-after-avoid';

/** What a page says at its end: a step under the lead, and no larger than it in large text. */
export const CLOSING =
  'wrap-break-word max-w-[27em] text-pretty font-serif text-[length:min(1.25rem,12vw)] leading-[1.4] tracking-[-0.012em] min-[56.25rem]:text-[1.375rem]';

/**
 * The running text of every page, where large text leaves less than 15em to a line: there a word too long for what is left of
 * its line takes a hyphen, from ten letters on, so a month stays whole. The width asked is that of the page's column in
 * its own text size, which no window width says. `unbroken` in long-text.tsx asks for it too.
 *
 * Headings, tables and lists of facts, as an address is, take none, wherever they stand: a list item around one would hand
 * its own down. Their value is `manual` and not `none`, which would switch off the soft hyphens of the headings.
 */
export const HYPHENS =
  '@container/page print:[container-type:normal] [hyphenate-limit-chars:10] @max-[15em]/page:[&_:is(p,li):not(:is(table,dl)_*)]:hyphens-auto @max-[15em]/page:[&_:is(h1,h2,h3,h4,h5,h6,table,dl)]:hyphens-manual';

type PageMainProps = {
  title: ReactNode;
  lead: ReactNode;
  /** A small line under the lead, in the left column from 900 px: a date. */
  note?: ReactNode;
  /** A line that leads on from the lead: under the note on a phone, and from 900 px under the lead, in its column. */
  ways?: ReactNode;
  /** What stands before the rest, and beside it in the left column from 900 px: the way to a page's siblings. */
  aside?: ReactNode;
  /** The aside stands after the rest on a phone and to the keyboard; from 900 px it keeps its place in the left column. */
  asideLast?: boolean;
  /** The rest takes both columns from 900 px, as a grid of the same two, and each of its parts names its own. */
  wide?: boolean;
  children: ReactNode;
};

export function PageMain(props: PageMainProps) {
  const { title, lead, note, ways, aside, asideLast = false, wide = false, children } = props;
  const beside = aside && (
    <div className={`min-[56.25rem]:col-start-1 ${ways ? 'min-[56.25rem]:row-start-4' : 'min-[56.25rem]:row-start-3'}`}>
      {aside}
    </div>
  );
  return (
    <main
      id="main"
      className={`${HYPHENS} grid flex-1 grid-cols-1 content-start px-pad pt-6.5 min-[56.25rem]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[56.25rem]:pt-8.5 print:block print:p-0`}
    >
      <h1
        className={`${TITLE} wrap-break-word -ml-[0.02em] text-balance leading-(--type-page-leading) tracking-(--type-page-tracking) min-[56.25rem]:col-span-2 print:break-inside-avoid print:break-after-avoid print:text-[26pt]`}
      >
        {title}
      </h1>
      <p
        className={`${LINKS} wrap-break-word mt-4 text-pretty font-serif text-intro min-[56.25rem]:col-start-2 min-[56.25rem]:mt-6.5 min-[56.25rem]:max-w-[27em] print:mt-2 print:max-w-none print:text-[13pt]`}
      >
        {lead}
      </p>
      {note && (
        <div
          className={`mt-3 min-[56.25rem]:col-start-1 min-[56.25rem]:mt-8.5 min-[56.25rem]:pr-12 print:mt-1.5 print:pr-0 ${ways ? 'min-[56.25rem]:row-[2/4]' : 'min-[56.25rem]:row-start-2'}`}
        >
          {note}
        </div>
      )}
      {ways && (
        <div
          className={`${LINKS} wrap-break-word mt-3 text-pretty text-long min-[56.25rem]:col-start-2 min-[56.25rem]:mt-5 min-[56.25rem]:max-w-[29.5em] print:mt-1.5 print:max-w-none`}
        >
          {ways}
        </div>
      )}
      {!asideLast && beside}
      <div
        className={`mt-8.5 min-[56.25rem]:mt-11 print:mt-4.5 print:block ${wide ? ACROSS : 'min-[56.25rem]:col-start-2'}`}
      >
        {children}
      </div>
      {asideLast && beside}
    </main>
  );
}

export type Way = { href: string; name: string; line: string };

/** The ways on: where a page leads next, each a name and what is there. */
export function WaysOn({ label, ways }: { label: string; ways: readonly Way[] }) {
  return (
    <nav aria-label={label}>
      <ul className="border-line border-b">
        {ways.map(({ href, name, line }) => (
          <li key={href}>
            <a
              href={href}
              className="group block border-line border-t pt-3.5 pb-3.75 no-underline min-[56.25rem]:grid min-[56.25rem]:grid-cols-2 min-[56.25rem]:items-baseline min-[56.25rem]:gap-x-5 min-[56.25rem]:pt-4.5 min-[56.25rem]:pb-4.75"
            >
              <span className="block font-serif font-strong text-title group-hover:underline min-[56.25rem]:text-[1.375rem]">
                {name}
              </span>{' '}
              <span className="mt-0.5 block text-ink-2 min-[56.25rem]:mt-0">{line}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** For the mark <nw> in a message: words that stay on one line, such as a verb and its pronoun («Abre-o»). */
export const together = (chunks: ReactNode) => <span className="whitespace-nowrap">{chunks}</span>;

/** Words that stay on one line wherever a line holds them, as a name or a short sentence, and break as others do where none does. */
export const whole = (words: ReactNode) => <span className="inline-block">{words}</span>;
