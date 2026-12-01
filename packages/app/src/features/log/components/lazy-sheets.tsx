import { lazy } from 'react';

// The Log's sheets, loaded on the first tap that opens one, as Today's are (today/components/primary-action.tsx): their
// forms are not part of /log's first paint, whose largest element is the table's header (#644). The screen holds the
// `log` messages already, so no namespace loads with them. No prefetch, as Today has none: an installed client has
// every chunk precached (ADR-0033), and a fetch after the paint would compete with the price requests on a slow line.
// A failed import takes the path a lazy screen's does (ADR-0045 §9): a reload on a new deployment, else the route's
// error state with Reload.

/** The entry sheet, with the skip sheet it swaps to. */
export const LazyEntrySheet = lazy(() => import('./entry-sheet').then((m) => ({ default: m.EntrySheet })));
/** The move sheet. */
export const LazyMoveSheet = lazy(() => import('./move-sheet').then((m) => ({ default: m.MoveSheet })));
