import { resolve } from 'node:path';
import { createHostConfig } from '@proofofcalm/config/vite';
import { parseModule } from '@proofofcalm/content/modules';
import { PUBLISH } from '@proofofcalm/data/publish';
import { defineConfig } from 'vite';
import { devApi } from './scripts/dev-api-plugin.ts';

// The web host's Vite configuration (ADR-0045 §12): the shared factory with the Learn modules' parser
// (ADR-0048) and the reference closes served at /data/prices/ only while PUBLISH.display is on, the dev
// server on port 3000 with the API answered from server/api.ts (scripts/dev-api-plugin.ts), `dist` as
// the output Vercel serves (§1).
const host = createHostConfig({
  host: 'web',
  root: import.meta.dirname,
  parseModule,
  prices: { dir: resolve(import.meta.dirname, '../../packages/data/prices'), publish: PUBLISH.display },
});

export default defineConfig({
  ...host,
  plugins: [...(host.plugins ?? []), devApi()],
  server: { port: 3000, strictPort: true },
});
