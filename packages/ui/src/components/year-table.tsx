import { type ReactElement, useId } from 'react';
import { ageShade } from '#lib/age-shade';
import { cn } from '#lib/utils';
import { Amount } from './amount';

// The table by year of purchase (docs/DESIGN.md §8). It needs no script, so it also stands on the site's pages: where
// its own place is under 17rem wide, a container query puts the cells of a year under each other.

type YearTableRow = {
  readonly year: string;
  /** For its shade. */
  readonly years: number;
  /**
   * An amount as the formatter wrote it. Where there is none, words without a digit, such as "not known": they are
   * drawn smaller and stay when amounts are hidden.
   */
  readonly invested: string;
  /** As `invested`. */
  readonly value: string;
};

type YearTableProps = {
  /** Read out, not seen: "Invested and value today, by the year of purchase". */
  readonly caption: string;
  readonly heads: { readonly year: string; readonly invested: string; readonly value: string };
  readonly rows: readonly YearTableRow[];
  /** Its cells are given as a year's are. */
  readonly foot: { readonly label: string; readonly invested: string; readonly value: string };
  readonly className?: string;
};

const LINE = '@max-[17rem]:block @max-[17rem]:pt-2.5 @max-[17rem]:pb-3';
const CELL = 'pt-1.75 pb-2 align-baseline @max-[17rem]:p-0';
const HEAD = 'pt-1 pb-2 align-baseline font-normal text-ink-2 text-small';

// biome-ignore-start lint/a11y/noRedundantRoles: `display: block` takes the parts' own roles away in some browsers
type CellProps = { name: string; strong?: boolean; children: string };

function Cell({ name, strong = false, children }: CellProps) {
  return (
    <td
      role="cell"
      className={cn(
        CELL,
        'nums @max-[17rem]:flex @max-[17rem]:flex-wrap @max-[17rem]:gap-x-[0.3em] pl-2 @max-[17rem]:text-left text-right',
        strong && 'font-strong',
      )}
    >
      {/* The table's heads say it to a screen reader already. */}
      <span aria-hidden="true" className="@max-[17rem]:inline hidden font-normal text-ink-2">
        {`${name}:`}
      </span>
      {/\d/.test(children) ? (
        <span className="wrap-break-word min-w-0">
          <Amount>{children}</Amount>
        </span>
      ) : (
        <span className="font-normal text-ink-2 text-small">{children}</span>
      )}
    </td>
  );
}

function YearTable({ caption, heads, rows, foot, className }: YearTableProps): ReactElement {
  const id = useId();
  return (
    <div data-slot="year-table" className={cn('@container relative', className)}>
      {/* Named by its caption's id, since a table that is laid out as a block can lose the caption too. */}
      <table role="table" aria-labelledby={id} className="@max-[17rem]:block w-full border-collapse text-body">
        <caption id={id} className="sr-only">
          {caption}
        </caption>
        <thead role="rowgroup" className="@max-[17rem]:sr-only">
          <tr role="row">
            <th role="columnheader" scope="col" className={cn(HEAD, 'text-left')}>
              {heads.year}
            </th>
            <th role="columnheader" scope="col" className={cn(HEAD, 'pl-2 text-right')}>
              {heads.invested}
            </th>
            <th role="columnheader" scope="col" className={cn(HEAD, 'pl-2 text-right')}>
              {heads.value}
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup" className="@max-[17rem]:block">
          {rows.map(({ year, years, invested, value }) => (
            <tr key={year} role="row" className={cn(LINE, 'border-line border-t')}>
              <th role="rowheader" scope="row" className={cn(CELL, '@max-[17rem]:block text-left font-strong')}>
                <svg width={8} height={18} aria-hidden="true" className="mr-2.5 inline-block align-[-3px]">
                  <rect width={8} height={18} className={ageShade(years).fill} />
                </svg>
                {year}
              </th>
              <Cell name={heads.invested}>{invested}</Cell>
              <Cell name={heads.value} strong>
                {value}
              </Cell>
            </tr>
          ))}
        </tbody>
        <tfoot role="rowgroup" className="@max-[17rem]:block">
          <tr role="row" className={cn(LINE, 'border-ink border-t-[1.5px]')}>
            <th role="rowheader" scope="row" className={cn(CELL, '@max-[17rem]:block text-left font-strong')}>
              {foot.label}
            </th>
            <Cell name={heads.invested} strong>
              {foot.invested}
            </Cell>
            <Cell name={heads.value} strong>
              {foot.value}
            </Cell>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

// biome-ignore-end lint/a11y/noRedundantRoles: see above

export { YearTable, type YearTableProps, type YearTableRow };
