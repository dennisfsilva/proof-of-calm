import { ChevronRightIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '#lib/utils';

// One row of a list (docs/DESIGN.md §8): a purchase, a coin, or a sample that opens nothing. It is an `<li>`, and the
// caller owns the list. With an address the whole row is one link. The lead and the chevron keep their width in pixels,
// since they are pictures and large text needs the room. A sum that does not fit beside its words goes below them, and
// words that do not fit beside the lead go below it.

type RowProps = Pick<ComponentProps<'a'>, 'href' | 'onClick'> & {
  title: ReactNode;
  /** Under the title, small and quiet. Units, here or in `valueUnder`, take a plain space before their code. */
  under?: ReactNode;
  /** At the right of the title: a sum. */
  value?: ReactNode;
  /** At the right of `under`. */
  valueUnder?: ReactNode;
  /** A third line, from the title's left edge to the value's right one, in the style of `under`. */
  last?: ReactNode;
  /** A picture at the left, 84 px wide and 56 px on the smallest phones. Colour in it is an age. */
  lead?: ReactNode;
  className?: string;
};

// The smaller step keeps '2 anos e 11 meses' and its sum on one line in the 280 px that a 320 px phone leaves a list.
const ROW =
  'flex flex-wrap gap-x-3 border-line border-t pt-2.5 pb-2.75 text-body max-[372px]:gap-x-2 max-[372px]:text-small';
// The wash of a pressed row runs 10 px past both sides, as drawn; a shadow moves nothing.
const LINK =
  'group/row min-h-target content-center no-underline active:bg-wash active:shadow-[-10px_0_0_var(--wash),10px_0_0_var(--wash)]';
const SMALL = 'text-ink-2 text-small';

type LineProps = { words: ReactNode; sum: ReactNode; opens?: boolean; className: string };

/** Words at the left, a sum at the right. The spaces keep the pieces apart in the row's name. */
function Line({ words, sum, opens = false, className }: LineProps) {
  if (words === undefined && sum === undefined) return null;
  return (
    <span className={cn('flex flex-wrap items-baseline gap-x-2', className)}>
      <span className={cn('min-w-0', opens && 'decoration-[1.5px] group-hover/row:underline')}>{words} </span>
      {sum !== undefined && <span className="nums ml-auto min-w-0 text-right">{sum} </span>}
    </span>
  );
}

function Row({ title, under, value, valueUnder, last, lead, href, onClick, className }: RowProps) {
  const opens = href !== undefined;
  const inside = (
    <>
      {lead !== undefined && (
        <span className="flex h-[1lh] w-[84px] shrink-0 items-center max-[372px]:w-[56px]">{lead}</span>
      )}
      <span className="grid min-w-0 flex-[1_1_8.5em] grid-cols-[minmax(0,1fr)_auto] items-center wrap-break-word">
        <span>
          <Line words={title} sum={value} opens={opens} className="font-strong" />
          <Line words={under} sum={valueUnder} className={SMALL} />
        </span>
        {/* 18 px high, without the 4 px that are empty at its right. The colour stands around it, since a picture
            keeps a colour of its own in forced colours. */}
        {opens && (
          <span className="ml-[12px] text-ink-2 max-[372px]:ml-[8px]">
            <ChevronRightIcon
              aria-hidden
              strokeWidth={2}
              preserveAspectRatio="xMinYMid slice"
              className="h-[18px] w-[14px]"
            />
          </span>
        )}
        {last !== undefined && <span className={cn('col-start-1', SMALL)}>{last}</span>}
      </span>
    </>
  );
  return (
    <li data-slot="row" className={className}>
      {opens ? (
        <a href={href} onClick={onClick} className={cn(ROW, LINK)}>
          {inside}
        </a>
      ) : (
        <div className={ROW}>{inside}</div>
      )}
    </li>
  );
}

export { Row, type RowProps };
