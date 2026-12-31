import type { WorthTranslator } from './words';

/** Whose closes the figures come from, one of the three lines of packages/data/DATA-LICENSE.md, Credit. */
export const creditText = (t: WorthTranslator, credit: 'both' | 'kraken' | 'mixed'): string => t(`credit.${credit}`);
