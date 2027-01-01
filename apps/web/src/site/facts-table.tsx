import { type ReactNode, useId } from 'react';

// A table of facts in the long text of a page: three columns of words (docs/DESIGN.md §8). Under 600 px each row is a
// block, its first cell in semibold and each other cell after the name of its column.

export type FactsTableProps = {
  /** What a screen reader calls the table: the title of its section. */
  caption: string;
  /** On a phone each name but the first stands before its cell with a colon, and one that asks with its "?" alone. */
  head: readonly [string, string, string];
  /** A cell with nothing to say is '': on a phone it names no column, and a screen reader still finds it empty. */
  rows: readonly (readonly [ReactNode, ReactNode, ReactNode])[];
};

// Drawn as blocks, a table loses its meaning for a screen reader, so each part states its role again.
const TABLE = { role: 'table' };
const GROUP = { role: 'rowgroup' };
const ROW = { role: 'row' };
const COLUMN_NAME = { role: 'columnheader' };
const ROW_NAME = { role: 'rowheader' };
const CELL = { role: 'cell' };

const LINE = 'block border-line border-t pt-3 pb-3.25 min-[37.5rem]:table-row min-[37.5rem]:border-t-0';
/** From 900 px the table stands beside a column, so there the room between two cells gives way before a word does. */
const PART =
  'block text-start align-top min-[37.5rem]:table-cell min-[37.5rem]:border-line min-[37.5rem]:border-t min-[37.5rem]:pt-2.5 min-[37.5rem]:pb-2.75 min-[37.5rem]:not-last:pe-4 min-[56.25rem]:not-last:pe-[min(1rem,1.8vw)]';

export function FactsTable({ caption, head, rows }: FactsTableProps): ReactNode {
  const name = useId();
  const [what, ...others] = head;
  return (
    <table
      {...TABLE}
      aria-labelledby={name}
      className="nums mt-3.5 block w-full border-collapse text-[1rem]/[1.4] min-[37.5rem]:table"
    >
      <caption id={name} className="sr-only">
        {caption}
      </caption>
      <thead {...GROUP} className="sr-only min-[37.5rem]:not-sr-only">
        <tr {...ROW}>
          {[what, ...others].map((column) => (
            <th
              {...COLUMN_NAME}
              key={column}
              scope="col"
              className="not-last:pe-4 pb-2.75 text-start align-top font-semibold text-ink-2 text-small"
            >
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody {...GROUP} className="block min-[37.5rem]:table-row-group">
        {rows.map(([first, ...rest], row) => (
          <tr {...ROW} key={row} className={LINE}>
            <th {...ROW_NAME} scope="row" className={`${PART} font-semibold`}>
              {first}
            </th>
            {rest.map((cell, index) => (
              <td {...CELL} key={others[index]} className={`${PART} mt-1`}>
                {/* The column's own name is read out with the cell, so this one is for the eye. */}
                {cell !== '' && (
                  <span aria-hidden="true" className="text-ink-2 min-[37.5rem]:hidden">
                    {others[index]?.endsWith('?') ? `${others[index]} ` : `${others[index]}: `}
                  </span>
                )}
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
