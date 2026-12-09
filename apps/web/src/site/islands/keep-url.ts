// The keep page's download URL, bundled into the keep island (.claude/rules/record-page.md). On an iPhone Safari asks
// whether to download and reads the Blob URL only after the person answers, which can outlast any timer, so no timer
// revokes it: the current file's URL stays until the next press makes a new one or the page is left (pagehide).

/** The two `URL` statics the download uses; the island passes `URL` itself. */
export type BlobUrls = {
  createObjectURL(blob: Blob): string;
  revokeObjectURL(url: string): void;
};

/** The holder of the current file's URL: `make` revokes the previous one, and the page's pagehide revokes the last. */
export function keptUrl(urls: BlobUrls, page: EventTarget) {
  let current: string | null = null;
  const drop = () => {
    if (current !== null) urls.revokeObjectURL(current);
    current = null;
  };
  page.addEventListener('pagehide', drop);
  return {
    /** A new URL for `blob`, the previous press's revoked. */
    make(blob: Blob): string {
      drop();
      current = urls.createObjectURL(blob);
      return current;
    },
  };
}
