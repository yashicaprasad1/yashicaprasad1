import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ExternalLink, Newspaper, Video } from "lucide-react";
import { getNews } from "@/lib/news.functions";
import { getVideos } from "@/lib/videos.functions";
import { NEWS_TABS, newsSymbols, STARTER_TICKERS, parseNewsTab, relativeTime } from "@/lib/news";
import { useWatchlist } from "@/hooks/use-watchlist";
import { hasRealHistory } from "@/lib/candles";
import { UserThemeControl } from "@/components/UserThemeControl";
import { GlobalSearch } from "@/components/GlobalSearch";
import { VideoGrid } from "@/components/VideoGrid";
import { VideoFeedStatus } from "@/components/VideoFeedStatus";
import { formatFullDate } from "@/lib/date-format";
import { useRememberedSelection } from "@/hooks/use-remembered-selection";

export const Route = createFileRoute("/news")({
  validateSearch: (search: Record<string, unknown>): { tab?: string; view?: "videos" | "articles" } => ({
    ...(search["tab"] ? { tab: String(search["tab"]) } : {}),
    ...(["videos", "articles"].includes(String(search["view"])) ? { view: search["view"] as "videos" | "articles" } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Market news & videos | YashInvesting" },
      { name: "description", content: "Latest headlines and financial videos for your watchlist, earnings and major market sectors." },
      { property: "og:title", content: "Market news & videos | YashInvesting" },
      { property: "og:description", content: "Watchlist, earnings and sector headlines and videos in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewsPage,
});

function NewsPage() {
  const search = Route.useSearch();
  const [tab] = useRememberedSelection("news-category", NEWS_TABS.map((item) => item.value), "yours", search.tab !== undefined ? parseNewsTab(search.tab) : undefined);
  const [view] = useRememberedSelection("news-format", ["videos", "articles"] as const, "videos", search.view);
  const { userId, symbols: watchlist, isLoading: wlLoading } = useWatchlist();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);

  const ownTickers = watchlist.slice(0, 20);
  const usingStarter = tab === "yours" && (userId === null || (!!userId && !wlLoading && ownTickers.length === 0));
  const symbols = newsSymbols(tab, usingStarter || ownTickers.length === 0 ? STARTER_TICKERS : ownTickers);
  const ready = tab !== "yours" || usingStarter || (!!userId && !wlLoading);

  const news = useQuery({
    queryKey: ["news", tab, symbols],
    enabled: view === "articles" && ready && symbols.length > 0,
    queryFn: () => getNews({ data: { symbols, earnings: tab === "earnings", macro: tab === "macro" || tab === "all", tab } }),
    staleTime: 5 * 60_000,
  });
  const videos = useQuery({
    queryKey: ["videos", tab, symbols],
    enabled: view === "videos" && ready && symbols.length > 0,
    queryFn: () => getVideos({ data: { symbols, tab } }),
    staleTime: 10 * 60_000,
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link to="/" className="font-display text-xl font-semibold tracking-tight">Yash<span className="text-primary">Investing</span></Link>
          <nav className="flex flex-wrap items-center gap-4 text-sm">
            <GlobalSearch />
            <Link to="/" className="text-muted-foreground hover:text-foreground">Markets</Link>
            <Link to="/compare" className="text-muted-foreground hover:text-foreground">Compare</Link>
            <Link to="/watchlist" className="text-muted-foreground hover:text-foreground">Watchlist</Link>
            <UserThemeControl />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="flex items-center gap-3 font-display text-4xl font-semibold tracking-tight">
          {view === "articles" ? <Newspaper className="h-8 w-8 text-primary" /> : <Video className="h-8 w-8 text-primary" />}
          Market {view === "articles" ? "news" : "videos"}
        </h1>
        <div className="mt-4 inline-flex rounded-lg border border-border bg-card p-1" role="tablist" aria-label="News format">
          <Link to="/news" search={{ view: "videos", tab }} resetScroll={false} role="tab" aria-selected={view === "videos"}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm ${view === "videos" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            <Video className="h-4 w-4" aria-hidden />Videos
          </Link>
          <Link to="/news" search={{ view: "articles", tab }} resetScroll={false} role="tab" aria-selected={view === "articles"}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-1.5 text-sm ${view === "articles" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            <Newspaper className="h-4 w-4" aria-hidden />Articles
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1" role="tablist" aria-label={`${view === "articles" ? "News" : "Video"} categories`}>
          {NEWS_TABS.map((item) => (
            <Link key={item.value} to="/news" search={{ view, tab: item.value }} resetScroll={false} role="tab" aria-selected={tab === item.value}
              className={`rounded-md px-4 py-1.5 text-sm ${tab === item.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{item.label}</Link>
          ))}
        </div>

        {tab === "all" && <p className="mt-4 text-xs text-muted-foreground">Combined recent feeds from your stocks, all sectors, Macro and Crypto, newest first without duplicates.</p>}
        {usingStarter && (
          <div className="mt-4 rounded-lg border border-border bg-card p-4 text-sm">
            {userId === null
              ? <><Link to="/auth" className="text-primary underline">Sign in</Link> and add stocks to your watchlist to see your own {view === "articles" ? "news" : "videos"}. Showing AAPL, NVDA and MSFT for now.</>
              : <>Your watchlist is empty. <Link to="/" className="text-primary underline">Add stocks</Link> to personalise this feed. Showing AAPL, NVDA and MSFT for now.</>}
          </div>
        )}
        {tab === "yours" && !usingStarter && ownTickers.length > 0 && <p className="mt-4 text-xs text-muted-foreground">From your watchlist: {ownTickers.join(", ")}{watchlist.length > 20 ? " (first 20)" : ""}</p>}

        {view === "articles" ? (
          <section className="mt-6 space-y-3" aria-live="polite">
            {(news.isLoading || !ready) && [0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-lg border border-border bg-card" />)}
            {news.isError && <p className="text-sm text-loss">News couldn’t load right now. Please try again shortly.</p>}
            {news.data && news.data.items.length === 0 && <p className="rounded-lg border border-border bg-card p-6 text-center text-muted-foreground">{tab === "earnings" ? "No earnings headlines right now." : "No headlines right now."}</p>}
            {news.data && news.data.failed > 0 && news.data.failed < news.data.total && <p className="text-xs text-muted-foreground">Some feeds didn’t respond; showing what loaded.</p>}
            {news.data?.items.map((item) => (
              <article key={item.link} className="rounded-lg border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {item.tickers.map((ticker) => hasRealHistory(ticker)
                    ? <Link key={ticker} to="/asset/$symbol" params={{ symbol: ticker }} className="rounded border border-border px-2 py-0.5 font-mono font-semibold text-foreground hover:border-primary hover:text-primary">{ticker}</Link>
                    : <span key={ticker} className="rounded border border-border px-2 py-0.5 font-mono font-semibold">{ticker}</span>)}
                  <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">{item.source}</span>
                  <span>{now ? relativeTime(item.published, now) : formatFullDate(item.published)}</span>
                </div>
                <h2 className="mt-2 font-medium leading-snug">
                  <a href={item.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 hover:text-primary">{item.title}<ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0" aria-hidden /><span className="sr-only">(opens in new tab)</span></a>
                </h2>
                {item.summary && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.summary}</p>}
              </article>
            ))}
          </section>
        ) : (
          <section className="mt-6" aria-live="polite">
            {(videos.isLoading || !ready) && <div className="grid gap-4 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-lg border border-border bg-card sm:aspect-square" />)}</div>}
            <VideoFeedStatus failed={videos.data?.failed ?? 0} stale={videos.data?.stale ?? 0} total={videos.data?.total ?? 4} isError={videos.isError} isFetching={videos.isFetching} onRetry={() => { void videos.refetch(); }} />
            {videos.data && videos.data.failed === 0 && videos.data.stale === 0 && videos.data.items.length === 0 && <p className="rounded-lg border border-border bg-card p-6 text-center text-muted-foreground">No recent videos match this category. Try another category or check back after the next uploads.</p>}
            {videos.data && videos.data.items.length > 0 && <VideoGrid items={videos.data.items} now={now} />}
          </section>
        )}
      </main>
    </div>
  );
}
