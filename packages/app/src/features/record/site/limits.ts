// The record page's caps on a file it reads (docs/DOMAIN.md §3.11, the record page's file read).

/** The largest text the page reads: a CSV file's size, or a ZIP's one CSV file once unpacked. */
export const PAGE_FILE_MAX_BYTES = 5_000_000;

/** The most purchases the page's record holds; a file that would pass it is refused whole. Provisional. */
export const PAGE_MAX_PURCHASES = 1_000;
