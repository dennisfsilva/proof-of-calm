import { ChevronDownIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import type { WithClassName } from '#lib/types';
import { cn } from '#lib/utils';

// What stands one tap away (docs/DESIGN.md §8), on the browser's own `<details>`: it opens before any script and on the
// site's pages, which have none. What stands in it is left alone, so a table or a list keeps its own look; only the
// paragraphs directly inside take the drawn text.

type FoldProps = Omit<WithClassName<ComponentProps<'details'>>, 'title'> & {
  title: ReactNode;
  /** At the right of the title, on the line shape only: a count. */
  aside?: ReactNode;
  /** A line over the whole width, or a small one as wide as its words. */
  shape?: 'line' | 'small';
  /** The small shape only: for what few people open. */
  quiet?: boolean;
};

// WebKit draws its own triangle whatever the list style says.
const SUMMARY = 'cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden';
const LINE = 'group/summary flex min-h-action gap-3 py-2 leading-[1.3]';
// It begins 4 px to the left of its place, so it may be that much wider than the place.
const SMALL = '-ml-1 flex min-h-target w-fit max-w-[calc(100%+--spacing(1))] gap-1 rounded-control pr-2 text-small';

function Fold({ title, aside, shape = 'line', quiet = false, className, children, ...props }: FoldProps) {
  const line = shape === 'line';
  // It answers to the fold it stands in and to no fold around that one.
  const chevron = (
    <ChevronDownIcon
      aria-hidden
      strokeWidth={1.8}
      className={cn(
        'size-5 shrink-0 transition-[rotate] duration-(--duration-base) [details[open]>summary>&]:rotate-180',
        line && 'print:hidden',
      )}
    />
  );
  return (
    <details
      data-slot="fold"
      className={cn(
        '[&>p]:text-ink-2',
        // Nobody taps a sheet of paper: there a line is open, and no sheet ends between its question and its answer
        // (Chromium leaves out a `break-after` on a summary).
        line
          ? 'w-full border-line border-t print:break-inside-avoid print:details-content:[content-visibility:visible] [&>p]:text-pretty [&>p]:pr-8 [&>p]:pb-3'
          : 'max-w-full [&>p]:pb-2.5 [&>p]:text-small',
        className,
      )}
      {...props}
    >
      {line ? (
        <summary className={cn(SUMMARY, LINE)}>
          <span className="wrap-break-word mr-auto min-w-0 font-semibold decoration-[1.5px] group-hover/summary:underline">
            {title}
          </span>
          {aside !== undefined && <span className="text-ink-2 text-small">{aside}</span>}
          {chevron}
        </summary>
      ) : (
        <summary className={cn(SUMMARY, SMALL, quiet ? 'font-medium text-ink-2 hover:text-ink' : 'font-semibold')}>
          {chevron}
          <span className="wrap-break-word min-w-0">{title}</span>
        </summary>
      )}
      {children}
    </details>
  );
}

export { Fold, type FoldProps };
