# apps/web

The Proof of Calm application on Vite (ADR-0045): the planner's document (`planner.html`, named in `lib/documents.ts`; ADR-0071) and its entry
(`src/main.tsx`: the services over the browser's adapters, `packages/app`'s shell under the browser
location, the service-worker registration handed to the shell), the new app's document (`app.html`, served
for `/app` and everything under it; until the app is built it is a page that says so in both languages,
out of search, with no manifest link, no worker registration and nothing stored:
`e2e/app-document.spec.ts`) and its entry (`src/next.ts`), the
prerendered site pages (`src/site`), the one API function (`server/api.ts`, loaded by `api/index.mjs`), the counting middleware
(`middleware.ts`, ADR-0063),
the service worker (`src/sw.ts`, the kill switch `public/serwist/sw.js`) and `vercel.json`, written by
`scripts/vercel-config.ts` with the headers, the hashed CSP, the UK routes, the route for a wrong address under `/pt` and the rewrites. `pnpm build`
runs `scripts/build.ts`; `node ../../tools/serve/vercel-local.ts` serves the result as Vercel would
for the e2e suite and Lighthouse. Created in milestone M0 (see `docs/ROADMAP.md`). Boundaries and
folder layout: `docs/ARCHITECTURE.md`.
