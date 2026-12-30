import type { ReactNode } from 'react';

// The long text of the public site: the one place that holds its look (docs/DESIGN.md §5). A page gives its sections;
// each paragraph, link and list inside takes its look from here.

export type TextSection = { readonly id: string; readonly title: string; readonly body: ReactNode };

/** A line is at most 29.5em long, and a word longer than the line breaks. */
const TEXT =
  'wrap-break-word flex flex-col gap-11 text-long min-[56.25rem]:gap-15 [&_p]:max-w-[29.5em] [&_p]:text-pretty';
/** A list inside the text, with a disc before each item; its page gives the space between two items. */
export const BULLETS = 'flex max-w-[29.5em] list-disc flex-col ps-[1.25em] marker:text-ink-3';
/** The look of a link inside a sentence, for the element that holds the text, with the faint underline of a link on a line of its own. */
export const LINKS =
  '[&_a]:underline [&_a]:decoration-[1.5px] [&_a]:decoration-current/42 [&_a]:underline-offset-[0.24em] [&_a:hover]:decoration-current';

/**
 * A name or a date joined by no-break spaces stays on one line while a line holds it. Where large text leaves no such
 * line, it breaks between its words: with the no-break spaces themselves it would break inside one.
 */
export const unbroken = (text: string) =>
  text.split(/( )/).map((part) =>
    part.includes('\u00a0') ? (
      <span key={part} className="inline-block">
        {part.replaceAll('\u00a0', ' ')}
      </span>
    ) : (
      part
    ),
  );

/** The sections in the order given, each a region named by its heading, which carries the id an address can name. */
export function LongText({ sections }: { sections: readonly TextSection[] }) {
  return (
    <div className={`${TEXT} ${LINKS}`}>
      {sections.map(({ id, title, body }) => (
        <section key={id} aria-labelledby={id}>
          <h2 id={id} className="max-w-[23em] scroll-mt-5 text-balance text-chapter">
            {unbroken(title)}
          </h2>
          <div className="mt-2 flex flex-col gap-3.5">{body}</div>
        </section>
      ))}
    </div>
  );
}
