// The HTML document of each app this host serves (ADR-0071 item 2): the file the build writes into `dist/`, and the
// address `cleanUrls` answers it at. The build, the rewrites, the worker and its precache read the names here, because
// a worker that falls back to an address outside its precache never installs (scripts/bundle-worker.test.ts).
// Plain node loads this module, so it imports nothing.
export const DOCUMENTS = {
  planner: { file: 'planner.html', path: '/planner' },
  app: { file: 'app.html', path: '/app' },
} as const;

export type DocumentName = keyof typeof DOCUMENTS;
