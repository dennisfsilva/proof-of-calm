import type { ReactNode } from 'react';

// A part of the landing page under its first screen: its heading, and what the part holds beside it. Two columns from
// 900 px and only while the text leaves room for both, which the width in the page's own text size says: five and seven
// twelfths of the page without its right side, so the second column ends where the page's text does. The heading's row is
// as high as the heading, and what stands in the second column over both rows never parts it from what follows.

/**
 * The longest line there is, "and what it won’t", takes 8.64 times the size of its text. So the size is at most the
 * column, `100cqi/2.4-4.96rem` wide without the page's side, divided by 9.6: at 900 px that line ends 29 px before the
 * second column, and 24 px with letters 0.3 px wider. What the column has over 9.6 times the largest size, up to the
 * page's side, is air at the heading's right.
 */
const HEADING =
  'min-[56.25rem]:@min-[49rem]/page:pr-[clamp(0rem,100cqi/2.4-32.56rem,3.5rem)] min-[56.25rem]:@min-[49rem]/page:text-[length:min(2.875rem,(100cqi/2.4-4.96rem)/9.6)]';

type PartProps = {
  id: string;
  title: ReactNode;
  /** The rows of a part that holds more than one thing in a column. */
  rows?: string;
  children?: ReactNode;
};

const ROWS = 'min-[56.25rem]:@min-[49rem]/page:grid-rows-[auto_1fr]';

export function Part({ id, title, rows = ROWS, children }: PartProps) {
  return (
    <section
      aria-labelledby={id}
      className={`${rows} pt-16 min-[56.25rem]:@min-[49rem]/page:grid min-[56.25rem]:@min-[49rem]/page:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[56.25rem]:@min-[49rem]/page:items-start min-[56.25rem]:@min-[49rem]/page:pr-pad min-[56.25rem]:pt-26`}
    >
      <h2
        id={id}
        className={`${HEADING} wrap-break-word scroll-mt-6 text-balance px-pad font-serif font-strong text-[length:min(2.125rem,10vw)] leading-[1.08] tracking-[-0.026em] min-[56.25rem]:text-[length:min(2.875rem,10vw)] print:break-inside-avoid print:break-after-avoid`}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
