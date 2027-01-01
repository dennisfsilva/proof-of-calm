import type { ReactNode } from 'react';

// The long text of the public site: the one place that holds its look (docs/DESIGN.md §5). A page gives its sections;
// each paragraph, link and list inside takes its look from here.

export type TextSection = {
  readonly id: string;
  readonly title: string;
  readonly body: ReactNode;
  /** The headings under this one that the list "On this page" names too; the body holds them as `Subheading`. */
  readonly under?: readonly { readonly id: string; readonly title: string }[];
};

/** A line is at most 29.5em long, and a word longer than the line breaks. */
const TEXT =
  'wrap-break-word flex flex-col gap-11 text-long min-[56.25rem]:gap-15 [&_p]:max-w-[29.5em] [&_p]:text-pretty';
/**
 * What a section says, under its heading. On paper this is a plain column with the same room between its parts: the browser
 * keeps a heading with its text only there. Such a column does not add its room to a part's own margin, as the other does,
 * so a heading and a table take both there, and a box around a table names its own.
 */
const BODY =
  'mt-2 flex flex-col gap-3.5 print:mt-0 print:block print:pt-2 print:[&>*+*:not(div)]:mt-3.5 print:[&>*+:is(h3,table)]:mt-7';
/** A list inside the text, with a disc before each item; its page gives the space between two items. */
export const BULLETS = 'flex max-w-[29.5em] list-disc flex-col ps-[1.25em] marker:text-ink-3';
/**
 * The look of a link inside a sentence, for the element that holds the text, with the faint underline of a link on a line
 * of its own.
 */
export const LINKS =
  '[&_a]:underline [&_a]:decoration-[1.5px] [&_a]:decoration-current/42 [&_a]:underline-offset-[0.24em] [&_a:hover]:decoration-current';

/**
 * A name or a date joined by no-break spaces stays on one line while a line holds it. Where large text leaves no such
 * line, it breaks between its words: with the no-break spaces themselves it would break inside one. Where a line is so
 * short that `PageMain` lets words take a hyphen, it is no box any more, and goes on from the word before it.
 *
 * A word with a soft hyphen, and the signs that touch it, is a box at every width: it goes to the next line whole, and
 * breaks at its hyphen only where it is wider than that line. On its own it would break wherever a line ends in it.
 *
 * An underline does not reach into such a box, so the box takes the one of the element around it. And a browser may break
 * the line at its edge, whatever stands there, so a box has a space or the end of the text on each side. Words
 * that touch a link keep their no-break spaces, and so do the words of a link, which a comma or a bracket may follow:
 * `linkBefore` and `linkAfter` say that a link stands beside the text.
 */
export const unbroken = (text: string, { linkBefore = false, linkAfter = false } = {}) => {
  const starts = linkBefore ? '(?<= )' : '(?<![^ ])';
  const ends = linkAfter ? '(?= )' : '(?![^ ])';
  const word = '[^ \\u00a0]+';
  const joined = new RegExp(`${starts}(${word}(?:\\u00a0${word})+|[^ \\u00a0]*\\u00ad${word})${ends}`);
  return text.split(joined).map((part, index) =>
    index % 2 === 1 ? (
      <span
        key={index}
        className={`inline-block [text-decoration-line:inherit] [text-decoration-thickness:inherit] ${part.includes('\u00a0') ? '@max-[15em]/page:inline' : 'max-w-full'}`}
      >
        {part.replaceAll('\u00a0', ' ')}
      </span>
    ) : (
      part
    ),
  );
};

/**
 * A heading of the second level, for the body of a section: 28 px under what stands before it and 8 px over its text. It
 * is at most 9 % of the window, so with larger text it stays under its section's.
 */
export const Subheading = ({ id, title }: { id: string; title: string }) => (
  <h3
    id={id}
    className="mt-3.5 -mb-1.5 max-w-[23em] scroll-mt-5 text-balance text-[length:min(1.1875rem,9vw)] leading-[1.28] tracking-[-0.01em] min-[56.25rem]:text-[length:min(1.3125rem,9vw)] print:break-inside-avoid print:break-after-avoid"
  >
    {unbroken(title)}
  </h3>
);

type LongTextProps = {
  /** What a reader meets before the first section: a paragraph on the whole of the text. */
  before?: ReactNode;
  sections: readonly TextSection[];
};

/** The sections in the order given, each a region named by its heading, which carries the id an address can name. */
export function LongText({ before, sections }: LongTextProps) {
  return (
    <div className={`${TEXT} ${LINKS}`}>
      {before && <div className="-mb-2 min-[56.25rem]:-mb-6">{before}</div>}
      {sections.map(({ id, title, body }) => (
        <section key={id} aria-labelledby={id}>
          {/* From 900 px the text has seven twelfths of the page, and its longest words, such as «indemnização», take 7.1 times their size. */}
          <h2
            id={id}
            className="max-w-[23em] scroll-mt-5 text-balance text-chapter min-[56.25rem]:text-[length:min(var(--type-chapter),100cqi/12.5)] print:break-inside-avoid print:break-after-avoid"
          >
            {unbroken(title)}
          </h2>
          <div className={BODY}>{body}</div>
        </section>
      ))}
    </div>
  );
}
