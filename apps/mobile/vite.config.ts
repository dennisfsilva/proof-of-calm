import { resolve } from 'node:path';
import { createHostConfig } from '@proofofcalm/config/vite';
import { parseModule } from '@proofofcalm/content/modules';
import { PUBLISH } from '@proofofcalm/data/publish';
import { defineConfig } from 'vite';

// The wrapper host's Vite configuration (ADR-0045 §10 and §12): the shared factory with the mobile
// document, API origin and worker switch, the Learn modules' parser (ADR-0048) and the reference closes
// at /data/prices/ only while PUBLISH.display is on; `dist` is what Capacitor copies (M3).
export default defineConfig(
  createHostConfig({
    host: 'mobile',
    root: import.meta.dirname,
    parseModule,
    prices: { dir: resolve(import.meta.dirname, '../../packages/data/prices'), publish: PUBLISH.display },
  }),
);
