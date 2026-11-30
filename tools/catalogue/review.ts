// `node tools/catalogue/review.ts [--write] [--today YYYY-MM-DD] [--size 100] [--keep 125]`: the quarterly
// catalogue review (packages/content/README.md, The catalogue). A dry run by default: it prints each URL with
// its UTC time and each change with its position, never a price, market value or volume. `--write` applies
// the proposal to packages/content/coins.json and tools/data/pairs.json. Exit 2: a source it cannot read.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { CoinCatalogueSchema } from '@proofofcalm/content';
import * as z from 'zod/mini';
import { apply, type Pairs, propose } from './propose.ts';
import { readSnapshot, SourceError } from './sources.ts';

const COINS = new URL('../../packages/content/coins.json', import.meta.url);
const PAIRS = new URL('../data/pairs.json', import.meta.url);
const Entry = z.strictObject({ geckoId: z.string(), reason: z.string().check(z.minLength(1)) });
const OverridesSchema = z.strictObject({ keep: z.array(Entry), exclude: z.array(Entry) });
const read = (url: URL): unknown => JSON.parse(readFileSync(url, 'utf8'));
// One line per coin, as the files hold them; Biome wraps a line past 120 characters (`pnpm lint:fix`).
const inline = (value: unknown): string =>
  typeof value === 'object' && value !== null
    ? `{ ${Object.entries(value)
        .map(([key, child]) => `${JSON.stringify(key)}: ${inline(child)}`)
        .join(', ')} }`
    : JSON.stringify(value);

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
  for (const { position, coin, bitstamp } of proposal.enter) {
    const beside = bitstamp === undefined ? '' : `, Bitstamp "${bitstamp}"`;
    console.log(`enter ${position} ${coin.id} "${coin.name}" ${coin.geckoId}, ${coin.decimals} decimals${beside}`);
  }
  for (const { id, position } of proposal.restore) console.log(`restore ${position} ${id}`);
  for (const { id, date, why } of proposal.retire) console.log(`retire ${id} ${date}: ${why}`);
  for (const line of proposal.drift) console.log(`drift ${line}`);
  for (const line of proposal.needsHuman) console.log(`needs a human: ${line}`);
  if (values.write) {
    writeFileSync(COINS, `[\n  ${apply(current, proposal).map(inline).join(',\n  ')}\n]\n`);
    const ids = Object.keys(proposal.pairs).sort();
    writeFileSync(PAIRS, `{\n  ${ids.map((id) => `"${id}": ${inline(proposal.pairs[id])}`).join(',\n  ')}\n}\n`);
  }
  const counts = `${proposal.enter.length} enter, ${proposal.restore.length} restore, ${proposal.retire.length} retire`;
  const notes = `${proposal.drift.length} drift, ${proposal.needsHuman.length} need a human`;
  const done = values.write ? 'coins.json and pairs.json written; run pnpm lint:fix' : 'dry run, nothing written';
  console.log(`review ${values.today}, size ${size}, keep ${keep}: ${counts}, ${notes}; ${done}`);
} catch (error) {
  if (!(error instanceof SourceError)) throw error;
  console.error(`a source could not be read: ${error.message}`);
  process.exit(2);
}
