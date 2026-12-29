import { useId } from 'react';
import { cn } from '#lib/utils';

// The mark (docs/BRAND.md §4): four stripes in a rounded square, the oldest first. Between them the ground shows, so
// nothing is drawn there. It says nothing to a screen reader: the name stands beside it, or on what holds it.

const SIDE = 32;
const STRIPES = [
  { x: 0, width: 10.4, fill: 'fill-mark-1' },
  { x: 11.6, width: 7.4, fill: 'fill-mark-2' },
  { x: 20.2, width: 5.6, fill: 'fill-mark-3' },
  { x: 27, width: 5, fill: 'fill-mark-4' },
];

function Mark({ size, className }: { size: number; className?: string }) {
  const clip = useId();
  return (
    <svg
      data-slot="mark"
      viewBox={`0 0 ${SIDE} ${SIDE}`}
      width={size}
      height={size}
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <clipPath id={clip}>
        <rect width={SIDE} height={SIDE} rx={7.4} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {STRIPES.map(({ x, width, fill }) => (
          <rect key={x} x={x} width={width} height={SIDE} className={fill} />
        ))}
      </g>
    </svg>
  );
}

export { Mark };
