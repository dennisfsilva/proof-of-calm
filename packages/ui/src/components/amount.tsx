import { createContext, type ReactNode, use } from 'react';
import { cn } from '#lib/utils';

// An amount that can be hidden (docs/DESIGN.md §8). While it is, a solid bar stands in its place and the page holds no
// figure, not even an invisible one. A sentence with amounts in it stands in a `Steady`, so that nothing below it moves.

/** `room` is an amount nobody sees: every digit is a 0, the widest one, so it never takes fewer lines than the real one. */
type State = 'shown' | 'hidden' | 'room';

const Amounts = createContext<{ state: State; word: string }>({ state: 'shown', word: '' });

/** A word joiner. A browser may break a line on either side of a picture: this keeps a full stop beside its bar. */
const JOINER = '\u2060';

/** Around a page: whether its amounts are hidden, and the word a screen reader hears in place of one. */
function AmountsHidden({ hidden, word, children }: { hidden: boolean; word: string; children: ReactNode }) {
  return <Amounts value={{ state: hidden ? 'hidden' : 'shown', word }}>{children}</Amounts>;
}

/** One amount, as the formatter wrote it. `units` when it counts coins. */
function Amount({ children, units = false }: { children: string; units?: boolean }) {
  const { state, word } = use(Amounts);
  if (state === 'shown') return children;
  if (state === 'room') return children.replace(/\d/g, '0');
  return (
    <>
      <span className="sr-only">{word}</span>
      {/* One width for every amount, since a measured one would tell how large it is. */}
      <span aria-hidden="true" className="whitespace-nowrap">
        {/* The width is a span's: a row that lacks room squeezes a picture, however wide it says it is. */}
        <span className={cn('inline-block max-w-full align-[-0.02em]', units ? 'w-[6.6em]' : 'w-[4.6em]')}>
          <svg aria-hidden="true" width="100%" height="0.74em" className="block">
            <rect width="100%" height="100%" rx="1.5" fill="currentColor" />
          </svg>
        </span>
        {JOINER}
      </span>
    </>
  );
}

type SteadyProps = {
  /** The words for either state. Called up to three times for one drawing: no `id` in it, and nothing but words. */
  say: (hidden: boolean) => ReactNode;
  className?: string;
};

const LAYER = 'col-start-1 row-start-1';

/** Words with amounts in them that take the same room whether these are hidden or not. */
function Steady({ say, className }: SteadyProps) {
  const { state, word } = use(Amounts);
  const unseen = (as: State) => (
    <span aria-hidden="true" className={cn(LAYER, 'invisible')}>
      <Amounts value={{ state: as, word }}>{say(as === 'hidden')}</Amounts>
    </span>
  );
  return (
    // A column of 100 %, since `1fr` tells a row that the words may get as narrow as it likes.
    <span className={cn('wrap-break-word grid grid-cols-[100%]', className)}>
      <span className={LAYER}>{say(state === 'hidden')}</span>
      {state === 'shown' && unseen('hidden')}
      {unseen('room')}
    </span>
  );
}

export { Amount, AmountsHidden, Steady };
