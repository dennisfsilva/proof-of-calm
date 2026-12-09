// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { IntlProvider } from 'use-intl';
import { describe, expect, it } from 'vitest';
import record from '../../../messages/en/record.json';
import { type FileProblem, LEFT_OUT_GROUPS } from './file';
import { FilePart } from './file-part';

// The file part's templates against the file read's codes (#770, wave 2's decision 4): every refusal the page's island
// can show has its template, and every template answers a code the island can show.

/** Each code the island can show, once: a code added to the file read fails the typecheck here until it is listed. */
const SHOWN: Record<FileProblem, true> = {
  'too-large': true,
  'zip-no-csv': true,
  'zip-several-csv': true,
  'zip-unsupported': true,
  'zip-too-large': true,
  'not-recognised': true,
  'kraken-trades': true,
  columns: true,
  'no-rows': true,
  'too-many': true,
  failed: true,
};

const doc = new DOMParser().parseFromString(
  renderToStaticMarkup(
    <IntlProvider locale="en" messages={{ record }} timeZone="UTC">
      <FilePart otherAssets="/en/door/other-assets" />
    </IntlProvider>,
  ),
  'text/html',
);
const valuesOf = (selector: string, attribute: string) =>
  [...doc.querySelectorAll(selector)].map((each) => each.getAttribute(attribute));

describe('FilePart', () => {
  it('holds one problem template for each code the island can show, and none other', () => {
    const codes = valuesOf('template[data-file-problem]', 'data-file-problem');
    expect(codes.toSorted()).toEqual(Object.keys(SHOWN).toSorted());
  });

  it('holds one group template for each left-out group, in the file read’s display order', () => {
    expect(valuesOf('template[data-left-group]', 'data-left-group')).toEqual([...LEFT_OUT_GROUPS]);
  });
});
