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
/** A list inside the text, with a disc before each item; its page gives the space between two items. */
export const BULLETS = 'flex max-w-[29.5em] list-disc flex-col ps-[1.25em] marker:text-ink-3';
/**
 * The look of a link inside a sentence, for the element that holds the text, with the faint underline of a link on a line
 * of its own. Words that `unbroken` keeps together take the underline again: it does not reach into them by itself.
 */
export const LINKS =
  '[&_a]:underline [&_a]:decoration-[1.5px] [&_a]:decoration-current/42 [&_a]:underline-offset-[0.24em] [&_a:hover]:decoration-current [&_a_span]:[text-decoration:inherit]';

/**
 * A name or a date joined by no-break spaces stays on one line while a line holds it. Where large text leaves no such
 * line, it breaks between its words: with the no-break spaces themselves it would break inside one. A no-break space at
 * the text's start or end stays: it joins the word there to the link beside it.
 */
export const unbroken = (text: string) =>
  text.split(/([^ \u00a0]+(?:\u00a0[^ \u00a0]+)+)/).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="inline-block">
        {part.replaceAll('\u00a0', ' ')}
      </span>
    ) : (
      part
    ),
  );

/**
 * A heading of the second level, for the body of a section: 28 px under what stands before it and 8 px over its text. It
 * is at most 9 % of the window, so with larger text it stays under its section's.
 */
export const Subheading = ({ id, title }: { id: string; title: string }) => (
  <h3
    id={id}
    className="mt-3.5 -mb-1.5 max-w-[23em] scroll-mt-5 text-balance text-[length:min(1.1875rem,9vw)] leading-[1.28] tracking-[-0.01em] min-[56.25rem]:text-[length:min(1.3125rem,9vw)] print:break-after-avoid"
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
          <h2 id={id} className="max-w-[23em] scroll-mt-5 text-balance text-chapter print:break-after-avoid">
            {unbroken(title)}
          </h2>
          <div className="mt-2 flex flex-col gap-3.5">{body}</div>
        </section>
      ))}
    </div>
  );
}
