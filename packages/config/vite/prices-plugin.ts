import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export type PricesPluginOptions = {
  /** `packages/data/prices`: one `<COIN>-EUR.json` per coin, `EUR-<CUR>.json` per ECB rate and `index.json`. */
  dir: string;
  /** `PUBLISH.display` of `@proofofcalm/data`: nothing is written or served while it is off. */
  publish: boolean;
};

/** Where the hosts serve the files: `/data/prices/<name>`. */
const PRICES_PATH = '/data/prices/';
/**
 * A coin's file, an ECB rates file or the index; no other name is copied or served, so no path can leave
 * the folder.
 */
const PRICE_FILE = /^(?:[A-Z0-9]+-EUR|EUR-(?:USD|GBP|CHF)|index)[.]json$/;

/**
 * Serves the published reference closes at `/data/prices/` (`packages/data/README.md`, D8; ADR-0045's
 * Deviations of 2026-12-01) only while `publish` is on. The client build copies the folder's files to
 * `<outDir>/data/prices/`; the dev server answers the same names and 404s every other one, a traversal
 * included. Dev follows `publish` too, so a screen that reads the files fails in dev as it would in the
 * build while the switch is off.
 */
export function pricesPlugin({ dir, publish }: PricesPluginOptions): Plugin {
  const names = () => readdirSync(dir).filter((name) => PRICE_FILE.test(name));
  return {
    name: 'poc:prices',
    apply: (_config, { isSsrBuild }) => isSsrBuild !== true,
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith(PRICES_PATH)) return next();
        const name = url.slice(PRICES_PATH.length).split('?')[0] ?? '';
        if (!publish || !PRICE_FILE.test(name) || !existsSync(join(dir, name))) {
          res.statusCode = 404;
          res.end();
          return;
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(readFileSync(join(dir, name)));
      });
    },
    writeBundle(options) {
      if (!publish || options.dir === undefined) return;
      const out = join(options.dir, 'data', 'prices');
      mkdirSync(out, { recursive: true });
      for (const name of names()) copyFileSync(join(dir, name), join(out, name));
    },
  };
}
