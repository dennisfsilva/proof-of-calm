import { createElement, Fragment, type ReactElement, useLayoutEffect, useRef, useState } from 'react';
import { measureStrip, watchStrip } from '#lib/strip-measure';
import { RISES, raisedShapes, SERVER_FRAME, type Shape, type StripeFace, SUM, stripPicture } from '#lib/strip-shapes';
import { cn } from '#lib/utils';
import { useAmountsHidden } from './amount';

// The purchases still held, as stripes (docs/DESIGN.md §8). The server's picture fits any width; the browser measures
// before the first paint and draws in px.

/** The years' type, on the picture too, where the script reads it: a strip may have no row of years. */
const YEARS = 'font-semibold font-serif text-(length:--strip-year)';

/** Each of the raised stripe's two bars while none is raised. */
const REST: Shape = { tag: 'rect', attrs: {} };

type StripProps = {
  /** Oldest first. The caller writes the words of each: a whole amount without cents, a day of this year without it. */
  stripes: readonly StripeFace[];
  /** What stands under it: a strip never stands without its line (docs/BRAND.md §5). */
  line: ReactElement;
  /** The id of a stripe that always stands taller. */
  raised?: string;
  /** The words in an empty strip. */
  hollow?: string;
  /** No row for the years: the first visit, the forms. */
  bare?: boolean;
  className?: string;
};

function draw({ tag, attrs, inside }: Shape): ReactElement {
  const { class: className, 'font-size': fontSize, ...rest } = attrs;
  return createElement(tag, { ...rest, className, fontSize }, typeof inside === 'object' ? drawAll(inside) : inside);
}

/** As children and not as a list, so that no shape needs a key. */
const drawAll = (shapes: readonly Shape[]) => createElement(Fragment, null, ...shapes.map(draw));

function Strip({ stripes, line, raised, hollow, bare = false, className }: StripProps) {
  const root = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(SERVER_FRAME);
  useLayoutEffect(() => {
    const strip = root.current;
    if (!strip) return;
    const measure = () => setFrame((last) => measureStrip(strip) ?? last);
    measure();
    return watchStrip(strip, measure);
  }, []);

  const picture = stripPicture(stripes, frame, useAmountsHidden());
  const up = stripes.findIndex(({ id }) => id === raised);
  const bars = raisedShapes(picture, up, frame);
  return (
    <div ref={root} data-slot="strip" className={className}>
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
            data-up={bars ? '' : undefined}
            className={cn('invisible data-up:visible', RISES)}
          >
            {drawAll(bars ?? [REST, REST])}
          </g>
          <g data-slot="strip-words" className="font-medium font-sans">
            {/* Empty: an amount's type, for the script to read before any stripe speaks. */}
            <g data-slot="strip-sum" className={SUM} />
            {drawAll(
              picture.words.map(({ attrs, ...group }) => ({
                ...group,
                attrs: attrs['data-words'] === up ? { ...attrs, 'data-up': '' } : attrs,
              })),
            )}
          </g>
        </svg>
        {stripes.length === 0 && hollow !== undefined && (
          <p className="relative px-pad pt-6 pb-4 font-serif font-strong text-title min-[56.25rem]:text-head">
            {hollow}
          </p>
        )}
      </div>
      {!bare && picture.years.length > 0 && (
        <svg
          width="100%"
          aria-hidden="true"
          className={cn('block h-[calc(1.28em+7px)] fill-current *:tracking-[-0.015em]', YEARS)}
        >
          {drawAll(picture.years)}
        </svg>
      )}
      <div data-slot="strip-line" className="px-pad pt-1.5">
        {line}
      </div>
    </div>
  );
}

export { Strip, type StripProps };
