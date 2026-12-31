import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FactsTable } from './facts-table';

// The markup of the table; what a narrow window makes of it is read in e2e/site-frame.spec.ts.

const markup = renderToStaticMarkup(
  createElement(FactsTable, {
    caption: 'What leaves',
    head: ['What', 'Who receives it', 'Kept for'],
    rows: [
      ['An email', 'The mail host', '24 months'],
      ['A report', 'Proof of Calm', '1 day'],
    ],
  }),
);

/** The text of every part with this role, in order, each once with what a screen reader is spared. */
const parts = (role: string, html = markup) =>
  [
    ...html.matchAll(
      new RegExp(`<(\\w+)[^>]* role="${role}"[^>]*>(.*?)</\\1>|<(\\w+) role="${role}"[^>]*>(.*?)</\\3>`, 'g'),
    ),
  ].map((match) => match[2] ?? match[4] ?? '');
const plain = (html: string) => html.replace(/<[^>]+>/g, '');

describe('FactsTable', () => {
  it('is named by its caption, and has a header for each column and each row', () => {
    const [, id, caption] = markup.match(/<caption id="([^"]+)"[^>]*>(.*?)<\/caption>/) ?? [];
    expect(caption).toBe('What leaves');
    expect(markup).toMatch(new RegExp(`^<table [^>]*aria-labelledby="${id}"`));
    expect(parts('columnheader').map(plain)).toEqual(['What', 'Who receives it', 'Kept for']);
    expect(parts('rowheader').map(plain)).toEqual(['An email', 'A report']);
    expect(markup.match(/<th [^>]*scope="col"/g)).toHaveLength(3);
    expect(markup.match(/<th [^>]*scope="row"/g)).toHaveLength(2);
  });

  it('states the role of every part, since a table drawn as blocks loses its own', () => {
    const roles = [...markup.matchAll(/<(table|thead|tbody|tr|th|td)\b([^>]*)>/g)].map(
      ([, tag, rest = '']) => `${tag} ${rest.match(/role="(\w+)"/)?.[1]}`,
    );
    const row = ['tr row', 'th rowheader', 'td cell', 'td cell'];
    const head = ['thead rowgroup', 'tr row', 'th columnheader', 'th columnheader', 'th columnheader'];
    expect(roles).toEqual(['table table', ...head, 'tbody rowgroup', ...row, ...row]);
  });

  it('writes the name of its column before each cell for a narrow window, for the eye alone', () => {
    const cells = parts('cell');
    expect(cells.map(plain)).toEqual([
      'Who receives it: The mail host',
      'Kept for: 24 months',
      'Who receives it: Proof of Calm',
      'Kept for: 1 day',
    ]);
    const read = cells.map((cell) => plain(cell.replace(/<span aria-hidden="true"[^>]*>.*?<\/span>/, '')));
    expect(read).toEqual(['The mail host', '24 months', 'Proof of Calm', '1 day']);
  });

  it('puts no colon after a column that asks, and names no column before an empty cell, which stays a cell', () => {
    const html = renderToStaticMarkup(
      createElement(FactsTable, {
        caption: 'Teapots',
        head: ['Pot', 'Lid', 'Pours?'],
        rows: [
          ['Red', '', 'Yes'],
          ['Blue', 'round', ''],
        ],
      }),
    );
    expect(parts('cell', html).map(plain)).toEqual(['', 'Pours? Yes', 'Lid: round', '']);
  });
});
