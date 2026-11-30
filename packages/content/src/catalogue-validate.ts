// The coin catalogue's checks (validate.ts): coins.json and coins-review.json, the date of its last review.
import { hyphenProblems } from './hyphen-validate.ts';
import { bannedProblems, type Problem, schemaProblems } from './problem.ts';
import { CatalogueReviewSchema, CoinCatalogueSchema } from './schema/coin.ts';

type JsonFile = { readonly path: string; readonly json: unknown };

/** The last review's date, or null before the first; a review writes it on its own day, never later. */
export function catalogueReview(file: JsonFile, today: string): Problem[] {
  const parsed = CatalogueReviewSchema.safeParse(file.json);
  if (!parsed.success) return schemaProblems(file.path, parsed.error.issues);
  const { reviewed } = parsed.data;
  return reviewed !== null && reviewed > today
    ? [{ path: file.path, code: 'coin-review-later', detail: reviewed }]
    : [];
}

/** Unique tickers and CoinGecko ids, in ticker order: a neutral order that ranks no coin, and stable diffs. */
export function coinCatalogue(file: JsonFile, today: string): Problem[] {
  const parsed = CoinCatalogueSchema.safeParse(file.json);
  if (!parsed.success) return schemaProblems(file.path, parsed.error.issues);
  const { path } = file;
  const problems: Problem[] = [];
  const ids = new Set<string>();
  const geckoIds = new Set<string>();
  parsed.data.forEach((coin, index) => {
    const previous = parsed.data[index - 1];
    if (previous !== undefined && previous.id > coin.id) {
      problems.push({ path, code: 'coin-order', detail: `${coin.id} after ${previous.id}` });
    }
    if (ids.has(coin.id)) problems.push({ path, code: 'duplicate-coin', detail: coin.id });
    if (geckoIds.has(coin.geckoId)) problems.push({ path, code: 'duplicate-gecko-id', detail: coin.geckoId });
    if (coin.retired !== undefined && coin.retired > today) {
      problems.push({ path, code: 'coin-retired-later', detail: `${coin.id} ${coin.retired}` });
    }
    ids.add(coin.id);
    geckoIds.add(coin.geckoId);
    // The plan's coin list shows the name, and a template's coins must match it (docs/CONTENT-STYLE.md §4).
    problems.push(
      ...bannedProblems(path, `${index}.name`, coin.name),
      ...hyphenProblems(path, `${index}.name`, coin.name),
    );
  });
  return problems;
}
