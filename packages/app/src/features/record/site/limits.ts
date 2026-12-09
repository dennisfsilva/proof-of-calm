// The record page's caps on a file it reads (docs/DOMAIN.md §3.11, the record page's file read), each the largest whose
// read stayed within 2,000 ms at a 6x CPU throttle (docs/ENGINEERING.md §4, apps/web/e2e/record-file-cap.spec.ts).

/** The largest text the page reads: a CSV file's size, or a ZIP's one CSV file once unpacked. */
export const PAGE_FILE_MAX_BYTES = 2_000_000;

/** The most purchases the page's record holds; a file that would pass it is refused whole. */
export const PAGE_MAX_PURCHASES = 2_000;
