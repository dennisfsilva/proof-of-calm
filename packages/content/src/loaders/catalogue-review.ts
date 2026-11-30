// The date of the catalogue's last quarterly review (packages/content/coins-review.json), which
// `node tools/catalogue/review.ts --write` sets; null until the first review writes the catalogue. The picker's
// rule dates its last sentence from it (docs/CONTENT-STYLE.md, "Coins & split"). A module of its own, so the
// rule's date never brings the catalogue into a chunk; `pnpm validate:content` checks the file's shape.
import review from '../../coins-review.json' with { type: 'json' };
import type { CatalogueReview } from '../schema/coin.ts';

export const CATALOGUE_REVIEWED: string | null = (review as CatalogueReview).reviewed;
