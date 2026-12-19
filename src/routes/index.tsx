import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { TYPE_LABEL, fmtPrice, getAsset } from "@/lib/market-data";
import {
  liveQuotesQueryOptions,
  marketSizesQueryOptions,
  marketYtdQueryOptions,
  topMoversQueryOptions,
} from "@/lib/market-movers";
import type { Mover } from "@/lib/market-movers.functions";
import { formatFullDate } from "@/lib/date-format";
import {
  getMarketPage,
  marketSort,
  nextSort,
  validateMarketSearch,
  withLiveQuote,
  withSnapshot,
  type MarketFilter,
  type MarketSort,
} from "@/lib/market-list";
import { nyDate } from "@/lib/market-hours";
import { useHoldings } from "@/hooks/use-holdings";
import { RotatingSubtitle } from "@/components/RotatingSubtitle";
import { marketSnapshotsQueryOptions } from "@/lib/market-snapshots";
import { ListPagination } from "@/components/ListPagination";
import { Change } from "@/components/Change";
import { IndexTicker } from "@/components/IndexTicker";
import { Sparkline } from "@/components/Sparkline";
import { WatchButton } from "@/components/WatchButton";
import { Star } from "lucide-react";
import { UserThemeControl } from "@/components/UserThemeControl";
import { GlobalSearch } from "@/components/GlobalSearch";
import { indicesQueryOptions } from "@/lib/indices";
import { Button } from "@/components/ui/button";

const FILTERS: { value: MarketFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "stock", label: "Nasdaq 100" },
  { value: "dow30", label: "DOW 30" },
  { value: "sp500", label: "S&P 500" },
  { value: "etf", label: "ETFs" },
  { value: "fund", label: "Funds" },
];

export const Route = createFileRoute("/")({
  validateSearch: validateMarketSearch,
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(indicesQueryOptions),
      context.queryClient.ensureQueryData(marketSizesQueryOptions),
      context.queryClient.ensureQueryData(marketYtdQueryOptions),
    ]),
  head: () => ({
    meta: [
      { title: "YashInvesting — Agentic Markets & Investment Research" },
      {
        name: "description",
        content: "Market overview with prices, returns and key figures for stocks, ETFs and mutual funds.",
      },
      { property: "og:title", content: "YashInvesting — Agentic Markets & Investment Research using" },
      { property: "og:description", content: "Market overview for stocks, ETFs and mutual funds." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { type = "all", q = "" } = search;
  const { data: sizes } = useSuspenseQuery(marketSizesQueryOptions);
  const { data: ytd } = useSuspenseQuery(marketYtdQueryOptions);
  const pageData = getMarketPage(search, undefined, sizes, ytd);
  const snapshots = useQuery(marketSnapshotsQueryOptions(pageData.rows.map((a) => a.symbol)));
  const live = useQuery(liveQuotesQueryOptions(pageData.rows.map((a) => a.symbol)));
  const now = new Date();
  const rows = pageData.rows.map((a) => {
    const stored = withSnapshot(a, snapshots.data?.[a.symbol]);
    const row = withLiveQuote(stored, live.data?.[a.symbol], now);
    const points = snapshots.data?.[a.symbol]?.points;
    return { ...row, points: row !== stored && points ? [...points, { date: nyDate(now), close: row.price }] : points };
  });
  const held = useHoldings();
  const setPage = (page: number) =>
    navigate({ to: ".", resetScroll: false, search: (prev) => ({ ...prev, page: page > 1 ? page : undefined }) });
  const movers = useQuery(topMoversQueryOptions);
  const [showAll, setShowAll] = useState(false);
  const count = showAll ? 10 : 5;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link to="/" className="font-display text-xl font-semibold tracking-tight">
            Yash<span className="text-primary">Investing</span>
          </Link>
          <div className="flex flex-wrap items-center gap-4">
            <GlobalSearch />
            <Button asChild variant="outline" size="sm">
              <Link to="/news">News</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/compare">Compare</Link>
            </Button>
            <Link
              to="/watchlist"
              className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm hover:border-primary"
            >
              <Star className="h-4 w-4 text-primary" />
              Watchlist
            </Link>
            <UserThemeControl />
          </div>
        </div>
        <IndexTicker />
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Markets today.</h1>
        <RotatingSubtitle messages={SUBTITLES} />

        <section className="mt-8">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { title: "Top gainers", list: movers.data?.gainers ?? [] },
              { title: "Top losers", list: movers.data?.losers ?? [] },
            ].map((g) => (
              <div key={g.title} className="rounded-lg border border-border bg-card p-5">
                <h2 className="text-sm font-medium text-muted-foreground">{g.title}</h2>
                {movers.isPending ? (
                  <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
                ) : movers.data?.error ? (
                  <p role="status" className="mt-3 text-sm text-muted-foreground">
                    {movers.data.error}
                  </p>
                ) : g.list.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">No movers today.</p>
                ) : (
                  <MoverList list={g.list.slice(0, count)} />
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {movers.data?.live
                ? "Today’s session so far"
                : movers.data?.gainers[0]
                  ? `Close on ${formatFullDate(movers.data.gainers[0].asOf)}`
                  : ""}
            </span>
            <Button variant="outline" size="sm" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
              {showAll ? "Show top 5" : "Show all 10"}
            </Button>
          </div>
        </section>

        <section className="mt-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1 rounded-lg border border-border bg-card p-1">
              {FILTERS.map((f) => (
                <Link
                  key={f.value}
                  to="/"
                  resetScroll={false}
                  search={{
                    ...(f.value === "all" ? {} : { type: f.value }),
                    ...(q ? { q } : {}),
                    ...(search.sort ? { sort: search.sort } : {}),
                    ...(search.dir ? { dir: search.dir } : {}),
                  }}
                  className={`rounded-md px-4 py-1.5 text-sm ${type === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {f.label}
                </Link>
              ))}
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 sm:w-72">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                aria-label="Filter market table"
                value={q}
                onChange={(e) =>
                  navigate({
                    to: ".",
                    replace: true,
                    resetScroll: false,
                    search: (prev) => ({ ...prev, q: e.target.value || undefined, page: undefined }),
                  })
                }
                placeholder="Search symbol or name"
                className="w-full bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
              />
            </label>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-card">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="w-10 px-2 py-3">
                    <span className="sr-only">Watchlist</span>
                  </th>
                  <SortHeader column="symbol" label="Symbol" />
                  <th className="px-2 py-3">
                    <span className="sr-only">Trade</span>
                  </th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 text-right font-medium">Price</th>
                  <th className="px-4 py-3 text-right font-medium">Today</th>
                  <SortHeader column="ytd" label="YTD" right />
                  <SortHeader column="size" label="Size" right />
                  <th className="px-4 py-3 font-medium">60 days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((a) => (
                  <tr key={a.symbol} className="group hover:bg-muted/50 focus-within:bg-muted/50">
                    <td className="w-10 px-2 py-3 text-center">
                      <WatchButton symbol={a.symbol} compact />
                    </td>
                    <td className="px-4 py-3">
                      <Link to="/asset/$symbol" params={{ symbol: a.symbol }} className="block">
                        <div className="font-mono font-semibold hover:text-primary">{a.symbol}</div>
                        <div className="max-w-[240px] truncate text-xs text-muted-foreground">{a.name}</div>
                      </Link>
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex gap-1.5 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:hover)]:opacity-0">
                        <Link
                          to="/investingUS"
                          search={{ symbol: a.symbol, side: "buy" }}
                          aria-label={`Buy ${a.symbol}`}
                          className="rounded-sm bg-gain px-2.5 py-1 text-xs font-semibold text-background hover:opacity-90"
                        >
                          Buy
                        </Link>
                        {held.has(a.symbol) && (
                          <Link
                            to="/investingUS"
                            search={{ symbol: a.symbol, side: "sell" }}
                            aria-label={`Sell ${a.symbol}`}
                            className="rounded-sm bg-loss px-2.5 py-1 text-xs font-semibold text-background hover:opacity-90"
                          >
                            Sell
                          </Link>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded border border-border px-2 py-0.5 text-xs">{TYPE_LABEL[a.type]}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">${fmtPrice(a.price)}</td>
                    <td className="px-4 py-3 text-right">
                      <Change value={a.change} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Change value={a.ytd} />
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-muted-foreground">
                      {a.marketCap ?? a.aum ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Sparkline asset={a} points={a.points} />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                      No matches.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <ListPagination
            page={pageData.page}
            pages={pageData.pages}
            total={pageData.total}
            start={pageData.start}
            count={rows.length}
            onPage={setPage}
          />
          {snapshots.isError && (
            <p className="mt-2 text-sm text-loss">Stored prices couldn’t load. Showing available figures.</p>
          )}
        </section>
      </main>
    </div>
  );
}

const SUBTITLES = [
  "Prices, returns and key figures across stocks, ETFs and mutual funds. Agentic Market Research.",
  "Click on asset (stock, ETF, Fund) to Buy/Sell",
];

function SortHeader({ column, label, right }: { column: MarketSort; label: string; right?: boolean }) {
  const search = Route.useSearch();
  const active = marketSort(search);
  const next = nextSort(search, column);
  const on = active.sort === column;
  const Icon = !on ? ArrowUpDown : active.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      aria-sort={on ? (active.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`px-4 py-3 font-medium ${right ? "text-right" : ""}`}
    >
      <Link
        from={Route.fullPath}
        to="."
        resetScroll={false}
        search={(prev) => ({ ...prev, sort: next.sort, dir: next.dir, page: undefined })}
        title={`Sort by ${label}`}
        className={`inline-flex items-center gap-1 uppercase tracking-wide hover:text-foreground ${on ? "text-foreground" : ""}`}
      >
        {label}
        <Icon aria-hidden className={`h-3.5 w-3.5 ${on ? "text-primary" : "opacity-40"}`} />
      </Link>
    </th>
  );
}

function MoverList({ list }: { list: Mover[] }) {
  return (
    <ol className="mt-3 divide-y divide-border">
      {list.map((m, i) => (
        <li key={m.symbol}>
          <Link
            to="/asset/$symbol"
            params={{ symbol: m.symbol }}
            className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] items-center gap-3 py-2 hover:text-primary"
          >
            <span className="font-mono text-xs text-muted-foreground">{i + 1}</span>
            <span className="min-w-0 truncate">
              <span className="font-mono font-semibold">{m.symbol}</span>{" "}
              <span className="text-sm text-muted-foreground">{getAsset(m.symbol)?.name ?? ""}</span>
            </span>
            <span className="font-mono text-sm tabular-nums">${fmtPrice(m.close)}</span>
            <Change value={m.change} className="text-sm" />
          </Link>
        </li>
      ))}
    </ol>
  );
}
