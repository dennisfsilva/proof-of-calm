import { describe, expect, it } from 'vitest';
import { PUBLISH } from './publish';

// Kraken answered each question yes (ADR-0036, Reading of 2026-11-30, questions 1 to 4); a flag turns on
// by the pull request that cites that answer once the work behind it is ready, and changes this test.
describe('the publish switch', () => {
  it('has one flag per Kraken question', () => {
    expect(Object.keys(PUBLISH).sort()).toEqual(['csv', 'display', 'krakenOnly', 'repository']);
  });

  it('publishes the dataset with its Kraken-only days, shows the closes and values the tax-year files', () => {
    expect(PUBLISH).toEqual({ display: true, csv: true, repository: true, krakenOnly: true });
  });

  it('cannot be changed at run time', () => {
    expect(Object.isFrozen(PUBLISH)).toBe(true);
  });
});
