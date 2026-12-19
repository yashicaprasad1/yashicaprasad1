import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { hasRealHistory } from "@/lib/candles";
import { formatFullDate } from "@/lib/date-format";
import { relativeTime } from "@/lib/news";
import type { VideoItem } from "@/lib/videos";
import { VideoPlayerDialog } from "@/components/VideoPlayerDialog";

interface VideoGridProps {
  items: VideoItem[];
  now: number | null;
}

/** Video thumbnails and titles open one shared inline player. */
export function VideoGrid({ items, now }: VideoGridProps) {
  const [selected, setSelected] = useState<VideoItem | null>(null);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((video) => (
          <article key={video.id} className="overflow-hidden rounded-lg border border-border bg-card">
            <button
              type="button"
              onClick={() => setSelected(video)}
              className="group relative block aspect-video w-full overflow-hidden bg-muted text-left"
              aria-label={`Play video: ${video.title}`}
            >
              <img src={video.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]" />
              <span className="absolute inset-0 flex items-center justify-center bg-background/10 transition-colors group-hover:bg-background/20">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-background/90 text-foreground shadow-lg">
                  <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden />
                </span>
              </span>
            </button>
            <div className="p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">{video.source}</span>
                <span>{video.published ? <>{video.publishedEstimated ? "About " : ""}{now ? relativeTime(video.published, now) : formatFullDate(video.published)}</> : "Upload date unavailable"}</span>
              </div>
              <h2 className="mt-2 font-medium leading-snug">
                <button type="button" onClick={() => setSelected(video)} className="line-clamp-2 text-left hover:text-primary">{video.title}</button>
              </h2>
              {video.tickers.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {video.tickers.map((ticker) => hasRealHistory(ticker)
                    ? <Link key={ticker} to="/asset/$symbol" params={{ symbol: ticker }} className="rounded border border-border px-2 py-0.5 font-mono text-xs font-semibold hover:border-primary hover:text-primary">{ticker}</Link>
                    : <span key={ticker} className="rounded border border-border px-2 py-0.5 font-mono text-xs font-semibold">{ticker}</span>)}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      <VideoPlayerDialog video={selected} onClose={() => setSelected(null)} />
    </>
  );
}
