import { type ReactElement, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { drawAll } from '#lib/draw-shapes';
import { watchPicture } from '#lib/picture-measure';
import { readStrip } from '#lib/read-strip';
import type { Shape } from '#lib/shape';
import { measureStrip } from '#lib/strip-measure';
import {
  LIST_HEIGHTS,
  RISES,
  raisedShapes,
  SERVER_FRAME,
  type StripeFace,
  SUM,
  stripPicture,
  veilBars,
  YEARS,
  yearRow,
} from '#lib/strip-shapes';
import { cn } from '#lib/utils';
import { useAmountsHidden } from './amount';
import { TextLink } from './text-link';

// The purchases still held, as stripes (docs/DESIGN.md §8). The server's picture fits any width; the browser measures
// before the first paint and draws in px.

/** Each of the raised stripe's two bars while none is raised. */
const REST: Shape = { tag: 'rect', attrs: {} };

/**
 * The look of every link and button in the list, said once for all of them: a page can hold hundreds. On paper each covers
 * the list again: the script's px are the window's, and past the edge of a sheet they make Chromium print the page smaller.
 */
const LINKS =
  '*:*:pointer-events-none *:*:absolute *:*:inset-y-0 *:*:left-0 *:*:w-full *:*:overflow-hidden *:*:opacity-0 not-data-used:*:*:focus:pointer-events-auto *:*:data-over:pointer-events-auto *:*:data-over:left-0! *:*:data-over:w-full! print:*:*:left-0! print:*:*:w-full!';

type StripeLink = {
  /** "Bitcoin. 2 years, 11 months. Bought 3 January 2024, €1,500.00."; without the amount while hidden. */
  name: (hidden: boolean) => string;
  /** Absent in a sample, which opens nothing. */
  href?: string;
  /** The line's link: "Open this purchase". */
  open?: string;
};

type StripProps = {
  /** Oldest first. The caller writes the words of each: a whole amount without cents, a day of this year without it. */
  stripes: readonly (StripeFace & StripeLink)[];
  /** The list's name: "Your purchases, oldest first". */
  label: string;
  /** What stands under it: a strip never stands without its line (docs/BRAND.md §5). */
  line: ReactElement;
  /** The id of a stripe that always stands taller. */
  raised?: string;
  /** The words in an empty strip. */
  hollow?: string;
  /** How many of them had been bought by the day that a chart beside the strip reads: the others step back. */
  bought?: number | null;
  /** No row for the years: the first visit, the forms. */
  bare?: boolean;
  /** For a page whose script comes later: no link and no button, only words, until `scriptStrip` makes buttons of them. */
  plain?: boolean;
  /** The id of the stripe that somebody raises, and null once they rest. */
  onShow?: (id: string | null) => void;
  className?: string;
};

/**
 * The purchases by name, unseen, over the picture and its years. Never one hidden pixel in a corner: WebKit would scroll
 * the strip out of sight. A link covers all of it until the script lays it over its own stripe, and may then reach past
 * the list, which `clip` cuts without a scroll to it. The ring round the list is the screen's: Chromium would print it.
 */
type ListProps = Pick<StripProps, 'stripes' | 'label' | 'plain'> & { years: boolean; resting: number };

function StripList({ stripes, label, plain, years, resting }: ListProps) {
  const hidden = useAmountsHidden();
  const stop = resting === -1 ? stripes.length - 1 : resting;
  return (
    <ol
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes it from a list without markers, and the name with it
      role="list"
      data-slot="strip-list"
      aria-label={label}
      hidden={stripes.length === 0}
      className={cn(
        'absolute inset-x-0 top-0 touch-pan-y select-none overflow-clip outline-offset-1 [-webkit-touch-callout:none] not-print:has-focus-visible:outline-(length:--focus-width) has-focus-visible:outline-focus not-print:has-focus-visible:outline-solid',
        LINKS,
        LIST_HEIGHTS[years ? 1 : 0],
      )}
    >
      {stripes.map(({ id, name, href }, at) => {
        if (plain)
          return (
            <li key={id}>
              <span>{name(hidden)}</span>
            </li>
          );
        const item = { tabIndex: at === stop ? 0 : -1, children: name(hidden) };
        return (
          <li key={id}>{href ? <a href={href} draggable={false} {...item} /> : <button type="button" {...item} />}</li>
        );
      })}
    </ol>
  );
}

function Strip({
  stripes,
  label,
  line,
  raised,
  bought = null,
  hollow,
  bare = false,
  plain = false,
  onShow,
  className,
}: StripProps) {
  const root = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(SERVER_FRAME);
  useLayoutEffect(() => {
    const strip = root.current;
    if (!strip) return;
    // Measured when told: an updater may wait for the next render, and the page can have moved by then.
    const measure = () => {
      const measured = measureStrip(strip);
      if (measured) setFrame(measured);
    };
    measure();
    return watchPicture(strip, measure, strip.querySelector('[data-slot="strip-line"]') ?? strip);
  }, []);

  const picture = stripPicture(stripes, frame, useAmountsHidden());
  const years = bare ? [] : yearRow(picture);
  const [veil, yearsVeil] = veilBars(picture, bought, frame);
  const resting = stripes.findIndex(({ id }) => id === raised);
  // Drawn once, for the server: from then on the script raises, and React must not take it back.
  const [first] = useState(() => ({ up: resting, bars: raisedShapes(picture, resting, frame) }));

  const [shown, setShown] = useState<string | null>(null);
  const chosen = stripes.find(({ id }) => id === shown);
  const drawing = useEffectEvent(() => ({ picture, frame, resting }));
  const show = useEffectEvent((index: number | null) => {
    const id = index === null ? null : (stripes[index]?.id ?? null);
    setShown(id);
    onShow?.(id);
  });
  const script = useRef<ReturnType<typeof readStrip>>(null);
  useLayoutEffect(() => {
    if (!root.current) return;
    const reading = readStrip(root.current, {
      picture: () => drawing().picture,
      frame: () => drawing().frame,
      resting: () => drawing().resting,
      show: (index) => show(index),
    });
    script.current = reading;
    return reading.destroy;
  }, []);
  useLayoutEffect(() => script.current?.refresh(), [picture, resting]);

  return (
    <div ref={root} data-slot="strip" className={cn('@container', className)}>
      <div
        data-slot="strip-picture"
        className={cn('relative min-h-[calc(var(--strip-height)+var(--strip-rise))] gap-x-(--strip-gap)', YEARS)}
      >
        <svg width="100%" aria-hidden="true" className="absolute inset-0 h-full">
          {stripes.length === 0 && <rect y="14" width="100%" height="100%" opacity={0.26} className="fill-age-0" />}
          {drawAll(picture.stripes)}
          {/* Always there, so that a stripe can be raised without drawing the picture again. */}
          <g
            data-slot="strip-raised"
            data-up={first.bars ? '' : undefined}
            className={cn('invisible data-up:visible', RISES)}
          >
            {drawAll(first.bars ?? [REST, REST])}
          </g>
          <g data-slot="strip-words" className="font-medium font-sans">
            {/* Empty: an amount's type, for the script to read before any stripe speaks. */}
            <g data-slot="strip-sum" className={SUM} />
            {drawAll(
              picture.words.map(({ attrs, ...group }) => ({
                ...group,
                attrs: attrs['data-words'] === first.up ? { ...attrs, 'data-up': '' } : attrs,
              })),
            )}
          </g>
        </svg>
        {/* Over the stripes, their words and the years, and under the list. Always there, for the script to lay. */}
        <svg
          data-slot="strip-veil"
          width="100%"
          opacity={0.76}
          aria-hidden="true"
          className={cn(
            'absolute inset-x-0 top-0 fill-background print:hidden',
            LIST_HEIGHTS[years.length > 0 ? 1 : 0],
          )}
        >
          <rect {...veil} className="h-[calc(var(--strip-height)+var(--strip-rise))]" />
          {/* The years have their own, which cuts no name. */}
          <rect {...yearsVeil} height="100%" className="[y:calc(var(--strip-height)+var(--strip-rise))]" />
        </svg>
        {stripes.length === 0 && hollow !== undefined && (
          <p className="relative px-pad pt-6 pb-4 font-serif font-strong text-title min-[56.25rem]:text-head">
            {hollow}
          </p>
        )}
        <StripList stripes={stripes} label={label} plain={plain} years={years.length > 0} resting={resting} />
      </div>
      {drawAll(years)}
      <div data-slot="strip-line" className="grid grid-cols-[100%] px-pad pt-1.5">
        <div className={cn('col-start-1 row-start-1', chosen?.open && 'invisible')}>{line}</div>
        {chosen?.open && (
          // As tall as a thumb, and it takes no height. The keys open a purchase in the list, so this is no second stop.
          <TextLink
            href={chosen.href}
            tabIndex={-1}
            className="col-start-1 row-start-1 mt-[calc((1lh-var(--target))/2)] -mb-target self-start justify-self-start"
          >
            {chosen.open}
          </TextLink>
        )}
      </div>
    </div>
  );
}

export { Strip, type StripProps };
