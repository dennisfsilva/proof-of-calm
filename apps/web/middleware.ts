// Vercel's Routing Middleware (ADR-0045, Deviations recorded on 2026-12-10): the measurement record's
// counter, lib/counts/count.ts, in front of the counted paths only. It runs on the Node.js runtime, as
// the API function does, from the bundle scripts/bundle-api.ts builds under `react-server`, so
// `server-only` resolves to its empty module as it does in api/index.mjs.
import type countMiddleware from './lib/counts/count';
// @ts-expect-error The bundle is built before Vercel reads this file and is not typed: its types are lib/counts/count.ts's.
import bundled from './server-dist/middleware.mjs';

export default bundled as typeof countMiddleware;

// A literal array, read at build time; lib/counts/fields.test.ts holds it to the table in lib/counts/fields.ts.
export const config = {
  matcher: [
    '/en/door/bitcoin-address',
    '/pt/door/bitcoin-address',
    '/en/door/bitpanda',
    '/pt/door/bitpanda',
    '/en/door/other-assets',
    '/pt/door/other-assets',
    '/en/door/my-exchange',
    '/pt/door/my-exchange',
    '/en/door/tax-figures',
    '/pt/door/tax-figures',
    '/en/door/projection',
    '/pt/door/projection',
    '/en/keep',
    '/pt/keep',
    '/en/price',
    '/pt/price',
    '/en',
    '/pt',
    '/en/pricing',
    '/pt/preco',
    '/en/what-to-keep',
    '/pt/o-que-guardar-para-o-irs',
    '/en/crypto-tax-portugal',
    '/pt/irs-cripto',
    '/pt/acoes-e-etfs/sim',
    '/pt/acoes-e-etfs/nao',
    '/data/p/:file([A-Z0-9]+-EUR\\.json)',
  ],
};
