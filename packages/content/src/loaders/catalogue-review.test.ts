import { describe, expect, it } from 'vitest';
import review from '../../coins-review.json' with { type: 'json' };
import { CatalogueReviewSchema } from '../schema/coin.ts';
import { CATALOGUE_REVIEWED } from './catalogue-review.ts';

describe('CATALOGUE_REVIEWED', () => {
  it('is null until the first review writes the catalogue', () => {
    expect(CATALOGUE_REVIEWED).toBeNull();
    expect(CatalogueReviewSchema.safeParse(review).success).toBe(true);
  });

  it.each([
    [{ reviewed: '2027-01-05' }, true],
    [{ reviewed: null }, true],
    [{ reviewed: '5 Jan 2027' }, false],
    [{ reviewed: '2027-02-30' }, false],
    [{}, false],
    [{ reviewed: null, by: 'someone' }, false],
  ])('the schema takes %j: %s', (value, ok) => {
    expect(CatalogueReviewSchema.safeParse(value).success).toBe(ok);
  });
});
