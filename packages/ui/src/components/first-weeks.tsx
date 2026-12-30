import { createElement, type ReactElement } from 'react';
import { cn } from '#lib/utils';
import { useAmountsHidden } from './amount';

// A record's first weeks (docs/DESIGN.md §8): the calendar that stands in the chart's place while the record is under a
// month old, each purchase on its own day. The caller gives the weeks and the words.

export type FirstWeeksDay = {
  readonly date: string;
  readonly day: number;
  /** The month's short name, where the core says it stands. */
  readonly month?: string;
  readonly today?: boolean;
  readonly later?: boolean;
  /** What is read out: "3 January, today: €1,500.00 of Bitcoin". Without the amount while hidden. */
  readonly name?: (hidden: boolean) => string;
  /** There were purchases on it. */
  readonly bought?: boolean;
  /** One purchase: its page. Several: Holdings. Absent in a sample. */
  readonly href?: string;
};

export type FirstWeeksProps = {
  readonly label: string;
  /** From Monday. */
  readonly weekdays: readonly [string, string, string, string, string, string, string];
  readonly weeks: readonly (readonly (FirstWeeksDay | null)[])[];
  /** The day whose purchase a finger raises on the strip. */
  readonly raised?: string | null;
  readonly className?: string;
};

// Seven days 44 px wide on a phone of 360 px, which leaves 2 px between them; the 5 px of the drawing from 378 px on.
const GRID = 'grid grid-cols-7 gap-x-[clamp(2px,(100%-308px)/6,5px)] gap-y-[5px] leading-none';
// Over its neighbours when it grows, and when it has the focus, whose ring they would cover.
const OPENS = 'no-underline hover:z-1 focus-visible:z-1';

// The numbers grow with the text until two digits fill a day, and today's until they are 2 px from its frame: "20" is
// 1.25 em wide in the serif, and any two figures 1.04 em in the other face.
const PLAIN = 'text-[length:min(var(--type-lead),10cqi)]';
const PLAIN_TODAY = 'font-strong text-[length:min(var(--type-lead),9.5cqi)] text-ink';
const BOUGHT = 'text-[length:min(var(--type-title),10cqi)]';
const BOUGHT_TODAY = 'text-[length:min(var(--type-title),8cqi)]';

function look({ bought, today, later }: FirstWeeksDay): string {
  if (bought) return cn('bg-age-0 font-serif font-strong text-on-age-0', today ? BOUGHT_TODAY : BOUGHT);
  if (today) return PLAIN_TODAY;
  return cn(PLAIN, later ? 'text-ink-3' : 'text-ink-2');
}

function place(day: FirstWeeksDay | null, hidden: boolean, raised: boolean): ReactElement {
  if (!day) return <span />;
  const { bought = false, today = false, month } = day;
  const said = bought || today;
  const href = bought ? day.href : undefined;
  const inside = (
    <>
      <span aria-hidden="true">{day.day}</span>
      {month !== undefined && (
        <span aria-hidden="true" className="@min-[17rem]:block hidden font-medium font-sans text-fine leading-none">
          {month}
        </span>
      )}
      {said && <span className="sr-only">{day.name?.(hidden)}</span>}
    </>
  );
  const className = cn(
    'relative grid h-target place-content-center justify-items-center gap-px transition-transform',
    look(day),
    today && 'border-2 border-ink',
    bought && raised && 'z-1 scale-114',
    href !== undefined && cn(OPENS, !raised && 'hover:scale-108'),
  );
  return href === undefined ? (
    <span aria-hidden={said ? undefined : 'true'} className={className}>
      {inside}
    </span>
  ) : (
    <a href={href} className={className}>
      {inside}
    </a>
  );
}

const letter = (name: string) => (
  <span aria-hidden="true" className="grid h-6 place-content-center text-ink-3 text-small leading-none">
    {name}
  </span>
);

export function FirstWeeks({ label, weekdays, weeks, raised, className }: FirstWeeksProps): ReactElement {
  const hidden = useAmountsHidden();
  const days = weeks.flat().map((day) => place(day, hidden, day !== null && day.date === raised));
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form's controls
    <div role="group" aria-label={label} data-slot="first-weeks" className={cn('@container', className)}>
      {/* As children and not as a list: a letter comes twice, and an empty place has no name for a key. */}
      {createElement('div', { className: GRID }, ...weekdays.map(letter), ...days)}
    </div>
  );
}
