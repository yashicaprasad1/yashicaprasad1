interface VideoFeedStatusProps {
  failed: number;
  stale: number;
  total: number;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

/** Consistent provider-outage messaging across News, assets and Compare. */
export function VideoFeedStatus({ failed, stale, total, isError, isFetching, onRetry }: VideoFeedStatusProps) {
  if (!isError && failed === 0 && stale === 0) return null;
  return <div role="status" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted p-3 text-sm">
    <p>{isError || failed === total
      ? "Video feeds are temporarily unreachable. Please try again shortly."
      : stale > 0 ? "Some channels couldn’t refresh. Previously loaded videos are still available."
      : "Some channels are temporarily unreachable; showing the videos that loaded."}</p>
    <button type="button" disabled={isFetching} onClick={onRetry} className="shrink-0 rounded border border-border px-3 py-1 font-medium text-primary disabled:opacity-50">{isFetching ? "Retrying…" : "Retry videos"}</button>
  </div>;
}