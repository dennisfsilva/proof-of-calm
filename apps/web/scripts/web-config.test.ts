import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DOCUMENTS, type DocumentName } from '../lib/documents.ts';

const root = resolve(import.meta.dirname, '..');
const NAMES = Object.keys(DOCUMENTS) as DocumentName[];

afterEach(() => {
  vi.doUnmock('../lib/documents.ts');
  vi.resetModules();
});

describe('webConfig', () => {
  it('builds each document of DOCUMENTS from its own file', async () => {
    const { webConfig } = await import('../vite.config.ts');
    expect(NAMES).toEqual(['planner', 'app']);
    for (const name of NAMES) {
      expect(webConfig(name).build?.rolldownOptions?.input).toBe(resolve(root, DOCUMENTS[name].file));
    }
  });

  // packages/config names the files itself, since a package does not import from an app.
  it('stops when the host table and DOCUMENTS name different files', async () => {
    vi.resetModules();
    vi.doMock('../lib/documents.ts', () => ({
      DOCUMENTS: { ...DOCUMENTS, app: { file: 'other.html', path: '/app' } },
    }));
    const { webConfig } = await import('../vite.config.ts');
    expect(() => webConfig('planner')).not.toThrow();
    expect(() => webConfig('app')).toThrow(/other\.html/);
  });
});
