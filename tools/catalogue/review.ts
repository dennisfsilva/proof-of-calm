// `node tools/catalogue/review.ts [--write] [--today YYYY-MM-DD] [--size 100] [--keep 125]`: the quarterly
// catalogue review (packages/content/README.md, The catalogue). A dry run by default: it prints each URL with
// its UTC time and each change with its position, never a price, market value or volume. `--write` applies
// the proposal to packages/content/coins.json and tools/data/pairs.json and sets coins-review.json's date to
// the review's (files.ts). Exit 2: a source it cannot read.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { CoinCatalogueSchema } from '@proofofcalm/content';
import * as z from 'zod/mini';
import { COINS, PAIRS, reviewFiles } from './files.ts';
import { type Pairs, propose } from './propose.ts';
import { report } from './report.ts';
import { readSnapshot, SourceError } from './sources.ts';

const Entry = z.strictObject({ geckoId: z.string(), reason: z.string().check(z.minLength(1)) });
const Confirmed = z.strictObject({
  id: z.string(),
  symbols: z.array(z.string()),
  reason: z.string().check(z.minLength(1)),
});
const OverridesSchema = z.strictObject({ keep: z.array(Entry), exclude: z.array(Entry), bitstamp: z.array(Confirmed) });
const read = (url: URL): unknown => JSON.parse(readFileSync(url, 'utf8'));

const { values } = parseArgs({
  options: {
    write: { type: 'boolean', default: false },
    today: { type: 'string', default: new Date().toISOString().slice(0, 10) },
    size: { type: 'string', default: '100' },
    keep: { type: 'string', default: '125' },
  },
});
const [size, keep] = [Number(values.size), Number(values.keep)];
if (!/^\d{4}-\d{2}-\d{2}$/.test(values.today) || !Number.isInteger(size) || !Number.isInteger(keep) || keep < size) {
  console.error('usage: review.ts [--write] [--today YYYY-MM-DD] [--size 100] [--keep 125], keep at least size');
  process.exit(1);
}
const current = CoinCatalogueSchema.parse(read(COINS));
const overrides = OverridesSchema.parse(read(new URL('./overrides.json', import.meta.url)));
const io = {
  fetch,
  sleep: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  now: () => new Date(),
  log: (line: string) => console.log(line),
  key: process.env.COINGECKO_API_KEY || undefined,
};

try {
  const snapshot = await readSnapshot(io);
  // pairs.json's schema is tools/data/pairs.ts's, checked by its test; a plain read keeps this script hook-free.
  const proposal = propose(snapshot, current, read(PAIRS) as Pairs, overrides, { size, keep, today: values.today });
  for (const line of report(proposal)) console.log(line);
  for (const [url, text] of reviewFiles(values.write, current, proposal, values.today)) writeFileSync(url, text);
  const counts = `${proposal.enter.length} enter, ${proposal.restore.length} restore, ${proposal.retire.length} retire`;
  const notes = `${proposal.drift.length} drift, ${proposal.needsHuman.length} need a human`;
  const written = 'coins.json, pairs.json and coins-review.json written; run pnpm lint:fix';
  const done = values.write ? written : 'dry run, nothing written';
  console.log(`review ${values.today}, size ${size}, keep ${keep}: ${counts}, ${notes}; ${done}`);
} catch (error) {
  if (!(error instanceof SourceError)) throw error;
  console.error(`a source could not be read: ${error.message}`);
  process.exit(2);
}
