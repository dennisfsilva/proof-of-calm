import { resolve } from 'node:path';
import { createHostConfig } from '@proofofcalm/config/vite';
import { parseModule } from '@proofofcalm/content/modules';
import { PUBLISH } from '@proofofcalm/data/publish';
import { defineConfig, type UserConfig } from 'vite';
import { DOCUMENTS, type DocumentName } from './lib/documents.ts';
import { devApi } from './scripts/dev-api-plugin.ts';

// The web host's Vite configuration (ADR-0045 §12): the shared factory with the Learn modules' parser
// (ADR-0048) and the reference closes served at /data/prices/ only while PUBLISH.display is on, the dev
// server on port 3000 with the API answered from server/api.ts (scripts/dev-api-plugin.ts), `dist` as
// the output Vercel serves (§1).
const root = import.meta.dirname;

/** The configuration that builds one document of `DOCUMENTS` (ADR-0071 item 2); `scripts/build.ts` runs one pass each. */
export function webConfig(document: DocumentName): UserConfig {
  const host = createHostConfig({
    host: 'web',
    root,
    document,
    parseModule,
    prices: { dir: resolve(root, '../../packages/data/prices'), publish: PUBLISH.display },
  });
  // The factory names the files itself, since a package does not import from an app.
  const { file } = DOCUMENTS[document];
  if (host.build?.rolldownOptions?.input !== resolve(root, file))
    throw new Error(`packages/config/vite/host-config.ts builds another file for "${document}" than ${file}`);
  return { ...host, plugins: [...(host.plugins ?? []), devApi()], server: { port: 3000, strictPort: true } };
}

/** The dev server and the prerender, which name no document, take the planner's; the dev server answers both files. */
export default defineConfig(webConfig('planner'));
