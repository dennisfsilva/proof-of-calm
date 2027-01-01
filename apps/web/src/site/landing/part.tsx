import type { ReactNode } from 'react';

// A part of the landing page under its first screen: its heading, and what the part holds beside it. Two columns from
// 900 px and only while the text leaves room for both, which the width in the page's own text size says. In the
// left one the heading is never larger than its longest word allows: «Experimenta» is 6.6 times the size of its text.

type PartProps = {
  id: string;
  title: ReactNode;
  children?: ReactNode;
};

export function Part({ id, title, children }: PartProps) {
  return (
    <section
      aria-labelledby={id}
      className="pt-16 min-[56.25rem]:@min-[49rem]/page:grid min-[56.25rem]:@min-[49rem]/page:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[56.25rem]:@min-[49rem]/page:items-start min-[56.25rem]:pt-26"
    >
      <h2
        id={id}
        className="wrap-break-word scroll-mt-6 text-balance px-pad font-serif font-strong text-[length:min(2.125rem,10vw)] leading-[1.08] tracking-[-0.026em] min-[56.25rem]:@min-[49rem]/page:pr-0 min-[56.25rem]:@min-[49rem]/page:text-[length:min(2.875rem,(100cqi/2.4-3.5rem)/6.9)] min-[56.25rem]:text-[length:min(2.875rem,10vw)] print:break-after-avoid"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
