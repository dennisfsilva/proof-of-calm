// The review starts the way packages/content/README.md (The catalogue) writes it: `node tools/catalogue/review.ts`
// from the repository root, with no loader hook. An argument it refuses ends it before any request.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

it('starts as documented and refuses a size that is not a number with its usage line', () => {
  const result = spawnSync(process.execPath, ['tools/catalogue/review.ts', '--size', 'x'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  expect(result.stderr).not.toContain('ERR_MODULE_NOT_FOUND');
  expect(result.stderr).toContain('usage: review.ts');
  expect(result.status).toBe(1);
}, 30_000);
