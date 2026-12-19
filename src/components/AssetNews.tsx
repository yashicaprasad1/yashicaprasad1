import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, useId } from "react";
import { ExternalLink, Newspaper, Video } from "lucide-react";
import { getNews } from "@/lib/news.functions";
import { getVideos } from "@/lib/videos.functions";
import { relativeTime, type SectorTab } from "@/lib/news";
import { getAsset } from "@/lib/market-data";
import { VideoGrid } from "@/components/VideoGrid";
import { VideoFeedStatus } from "@/components/VideoFeedStatus";
import { formatFullDate } from "@/lib/date-format";
import { useRememberedSelection } from "@/hooks/use-remembered-selection";

function relatedVideoTab(symbol: string): SectorTab {
  const sector = getAsset(symbol)?.sector.toLowerCase() ?? "";
  if (/tech|semiconductor|software/.test(sector)) return "technology";
  if (/health|pharma|biotech|medical/.test(sector)) return "healthcare";
  if (/energy|oil|gas/.test(sector)) return "energy";
  if (/industrial|aerospace|defense|transport|machinery/.test(sector)) return "industrials";
  if (/consumer discretionary/.test(sector)) return "consumer-discretionary";
  if (/consumer staples/.test(sector)) return "consumer-staples";
  if (/communication/.test(sector)) return "communication";
  if (/materials/.test(sector)) return "materials";
  if (/utilities/.test(sector)) return "utilities";
  if (/real estate/.test(sector)) return "real-estate";
  return "finance";
}

/** Latest articles and matching videos for one symbol, shown at the bottom of its asset page. */
export function AssetNews({ symbol }: { symbol: string }) {
  return <RelatedMedia symbols={[symbol]} />;
}

export function ComparisonNews({ symbols }: { symbols: string[] }) {
  return <RelatedMedia symbols={symbols} comparison />;
}

function RelatedMedia({ symbols, comparison = false }: { symbols: string[]; comparison?: boolean }) {
  const symbol = symbols.join(", ");
  const headingId = useId();
  const [view, setView] = useRememberedSelection(comparison ? "compare-format" : "asset-format", ["videos", "articles"] as const, "videos");
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const news = useQuery({
    queryKey: ["news", "related", symbols],
    enabled: view === "articles",
    queryFn: () => getNews({ data: { symbols, earnings: false } }),
    staleTime: 5 * 60_000,
  });
  const fallbackTab = relatedVideoTab(symbols[0] ?? "");
  const videos = useQuery({
    queryKey: ["videos", "related", symbols],
    enabled: view === "videos",
    queryFn: () => getVideos({ data: { symbols, tab: "yours" } }),
    staleTime: 10 * 60_000,
  });
  const relatedVideos = useQuery({
    queryKey: ["videos", "sector-related", symbols, fallbackTab],
    enabled: !comparison && view === "videos" && videos.data?.items.length === 0 && videos.data.failed < videos.data.total,
    queryFn: () => getVideos({ data: { symbols, tab: fallbackTab } }),
    staleTime: 10 * 60_000,
  });

  const items = news.data?.items.slice(0, comparison ? 60 : 10) ?? [];
  const usingFallback = !comparison && videos.data?.items.length === 0 && (relatedVideos.data?.items.length ?? 0) > 0;
  const videoItems = (usingFallback ? relatedVideos.data?.items : videos.data?.items)?.slice(0, comparison ? 60 : 6) ?? [];
  const videosLoading = videos.isLoading || (!comparison && videos.data?.items.length === 0 && relatedVideos.isLoading);
  const videosError = videos.isError || (!comparison && videos.data?.items.length === 0 && relatedVideos.isError);
  const videoStatus = usingFallback ? relatedVideos.data : videos.data;
  const incomplete = (videoStatus?.failed ?? 0) > 0 || (videoStatus?.stale ?? 0) > 0;

  return (
    <section className="mt-6 rounded-lg border border-border bg-card p-5" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={headingId} className="font-display text-lg font-semibold">{comparison ? "Compared stocks" : symbol} {view === "articles" ? "news" : "videos"}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-md border border-border p-0.5" role="tablist" aria-label={`${symbol} news format`}>
            <button type="button" role="tab" aria-selected={view === "videos"} onClick={() => setView("videos")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs ${view === "videos" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              <Video className="h-3.5 w-3.5" aria-hidden />Videos
            </button>
            <button type="button" role="tab" aria-selected={view === "articles"} onClick={() => setView("articles")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs ${view === "articles" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              <Newspaper className="h-3.5 w-3.5" aria-hidden />Articles
            </button>
          </div>
          <Link to="/news" search={{ view }} className="text-sm text-primary hover:underline">More market {view === "articles" ? "news" : "videos"}</Link>
        </div>
      </div>

      {comparison && <p className="mt-3 text-xs text-muted-foreground">Related to {symbol}. Videos must mention at least one selected stock; no general-sector fallback is used.</p>}
      {view === "articles" ? (
        <div className="mt-4 divide-y divide-border" aria-live="polite">
          {news.isLoading && [0, 1, 2].map((i) => <div key={i} className="my-3 h-16 animate-pulse rounded bg-muted" />)}
          {news.isError && <p className="text-sm text-loss">News couldn’t load right now. Please try again shortly.</p>}
          {news.data && items.length === 0 && <p className="text-sm text-muted-foreground">No recent headlines for {symbol}.</p>}
          {items.map((item) => (
            <article key={item.link} className="py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {comparison && item.tickers.filter((ticker) => symbols.includes(ticker)).map((ticker) => <Link key={ticker} to="/asset/$symbol" params={{ symbol: ticker }} className="rounded border border-border px-2 py-0.5 font-mono text-foreground">{ticker}</Link>)}
                <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">{item.source}</span>
                <span>{now ? relativeTime(item.published, now) : formatFullDate(item.published)}</span>
              </div>
              <h3 className="mt-1.5 font-medium leading-snug">
                <a href={item.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 hover:text-primary">{item.title}<ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0" aria-hidden /><span className="sr-only">(opens in new tab)</span></a>
              </h3>
              {item.summary && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.summary}</p>}
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-4" aria-live="polite">
          {videosLoading && <div className="grid gap-4 sm:grid-cols-2">{[0, 1].map((i) => <div key={i} className="aspect-video animate-pulse rounded-lg bg-muted" />)}</div>}
          <VideoFeedStatus failed={videoStatus?.failed ?? 0} stale={videoStatus?.stale ?? 0} total={videoStatus?.total ?? 4} isError={videosError} isFetching={videos.isFetching || relatedVideos.isFetching} onRetry={() => { void videos.refetch(); if (!comparison && relatedVideos.data) void relatedVideos.refetch(); }} />
          {!videosLoading && !videosError && !incomplete && videoItems.length === 0 && <p className="text-sm text-muted-foreground">No recent videos for {symbol}{comparison ? "." : " or its related sector."}</p>}
          {usingFallback && <p className="mb-3 text-xs text-muted-foreground">No direct {symbol} mentions in recent uploads. Showing related {fallbackTab} videos.</p>}
          {videoItems.length > 0 && <VideoGrid items={videoItems} now={now} />}
        </div>
      )}
    </section>
  );
}
