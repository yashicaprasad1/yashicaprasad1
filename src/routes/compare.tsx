import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Plus, Save, Search, Star, X } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ComparisonNews } from "@/components/AssetNews";
import { UserThemeControl } from "@/components/UserThemeControl";
import { GlobalSearch } from "@/components/GlobalSearch";
import {
  bestIndex,
  MAX_COMPARE,
  MIN_COMPARE,
  normalizeStoredSeries,
  periodReturn,
  RANGES,
  type RangeKey,
} from "@/lib/compare";
import {
  COMPARABLE_STOCKS,
  comparisonSymbols,
  stockComparisonOptions,
  watchlistComparison,
} from "@/lib/stock-comparison";
import { comparisonCsv, comparisonFilename } from "@/lib/export-comparison-csv";
import { deliverFile } from "@/lib/download";
import { getAsset, fmtPct, fmtPrice } from "@/lib/market-data";
import { fmtMarketCap } from "@/lib/profile-format";
import { CAGR_YEARS, annualValue, annualYears } from "@/lib/cagr";
import { cn } from "@/lib/utils";
import { useSavedComparison } from "@/hooks/use-saved-comparison";

type ComparisonPreferences = ReturnType<typeof useSavedComparison>;

const COLORS = [
  "var(--comparison-1)",
  "var(--comparison-2)",
  "var(--comparison-3)",
  "var(--comparison-4)",
  "var(--comparison-5)",
  "var(--comparison-6)",
];
const TEXT_COLORS = [
  "text-comparison-1",
  "text-comparison-2",
  "text-comparison-3",
  "text-comparison-4",
  "text-comparison-5",
  "text-comparison-6",
];
const PERIODS = Object.keys(RANGES) as RangeKey[];
interface CompareSearch {
  symbols?: string;
  range?: string;
}

export const Route = createFileRoute("/compare")({
  validateSearch: (s: Record<string, unknown>): CompareSearch => ({
    ...(typeof s["symbols"] === "string" ? { symbols: s["symbols"] } : {}),
    ...(typeof s["range"] === "string" ? { range: s["range"] } : {}),
  }),
  loaderDeps: ({ search }) => ({ symbols: search.symbols }),
  loader: ({ context, deps }) => deps.symbols === undefined ? undefined :
    context.queryClient.ensureQueryData(stockComparisonOptions(comparisonSymbols(deps.symbols))),
  head: () => ({
    meta: [
      { title: "Stock comparison | YashInvesting" },
      {
        name: "description",
        content:
          "Compare stock sectors, market capitalization, P/E, dividend yields and daily through ten-year price returns.",
      },
      { property: "og:title", content: "Stock comparison | YashInvesting" },
      {
        property: "og:description",
        content:
          "Compare selected Nasdaq 100 and Dow stocks using stored company figures and historical closing prices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  pendingComponent: () => (
    <main className="p-8 text-muted-foreground">Loading stock comparison…</main>
  ),
  errorComponent: ({ reset }) => (
    <main className="p-8">
      <p role="alert">Couldn’t load stored stock figures.</p>
      <Button className="mt-4" onClick={reset}>
        Try again
      </Button>
    </main>
  ),
  component: ComparePage,
});

function ComparePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const preferences = useSavedComparison();
  const defaultsKey = preferences.defaults.join(",");
  useEffect(() => {
    if (search.symbols !== undefined || !preferences.ready) return;
    void navigate({ replace: true, to: "/compare", search: (prev) => ({
      ...prev, symbols: defaultsKey, range: prev.range ?? preferences.savedRange,
    }) });
  }, [search.symbols, preferences.ready, defaultsKey, preferences.savedRange, navigate]);
  if (search.symbols === undefined) {
    return <main className="p-8 text-muted-foreground">
      {preferences.error ? <><p role="alert">Couldn’t load your comparison.</p><Button className="mt-4" onClick={preferences.retry}>Try again</Button></> : "Loading your comparison…"}
    </main>;
  }
  return <SelectedComparison preferences={preferences} />;
}

function SelectedComparison({ preferences }: { preferences: ComparisonPreferences }) {
  const { save, userId, watchlist, leaders } = preferences;
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const selected = comparisonSymbols(search.symbols);
  const range = PERIODS.find((r) => r === search.range) ?? "1Y";
  const { data: stocks, isFetching } = useSuspenseQuery(stockComparisonOptions(selected));
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [exportError, setExportError] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [saving, setSaving] = useState(false);
  async function saveSelection(symbols = selected, period = range) {
    if (symbols.length < MIN_COMPARE) return;
    setSaving(true);
    setSaveStatus("");
    try { await save(symbols, period); setSaveStatus("Comparison saved."); }
    catch { setSaveStatus("Couldn’t save comparison. Please try again."); }
    finally { setSaving(false); }
  }
  const watchlistSymbols = watchlistComparison(watchlist, leaders);
  const watchlistShown =
    watchlistSymbols.length >= MIN_COMPARE && watchlistSymbols.join(",") === selected.join(",");
  const watchlistShort = watchlistSymbols.length < MIN_COMPARE;
  const candidates = COMPARABLE_STOCKS.filter(
    (a) =>
      !selected.includes(a.symbol) &&
      `${a.symbol} ${a.name}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const data = normalizeStoredSeries(stocks, range);
  function setSymbols(symbols: string[]) {
    navigate({ to: "/compare", search: (prev) => ({ ...prev, symbols: symbols.join(",") }) });
    void saveSelection(symbols);
  }
  async function exportCsv() {
    setExportError("");
    try {
      const blob = new Blob([comparisonCsv(stocks)], { type: "text/csv;charset=utf-8" });
      await deliverFile(blob, comparisonFilename());
    } catch {
      setExportError("Couldn't export the comparison. Please try again.");
    }
  }
  const metricRows = [
    { label: "Sector", values: stocks.map((s) => s.profile?.sector ?? "—") },
    { label: "Market cap", values: stocks.map((s) => fmtMarketCap(s.profile?.marketCap)) },
    {
      label: "P/E ratio",
      values: stocks.map((s) => (s.profile?.peRatio == null ? "—" : s.profile.peRatio.toFixed(1))),
    },
    {
      label: "Dividend yield",
      values: stocks.map((s) =>
        s.profile?.dividendYield == null ? "—" : `${s.profile.dividendYield.toFixed(2)}%`,
      ),
    },
    {
      label: "Latest close",
      values: stocks.map((s) =>
        s.points.at(-1) ? `$${fmtPrice(s.points.at(-1)?.close ?? NaN)}` : "—",
      ),
    },
    { label: "Close date", values: stocks.map((s) => s.points.at(-1)?.date ?? "—") },
    {
      label: "Company figures as of",
      values: stocks.map((s) => s.profile?.updatedAt.slice(0, 10) ?? "—"),
    },
  ];
  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft /> Markets
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-4">
            <GlobalSearch />
            <Button asChild variant="ghost" size="sm">
              <Link to="/watchlist">Watchlist</Link>
            </Button>
            <UserThemeControl />
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-3xl font-semibold">Stock comparison</h1>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs text-muted-foreground">
              {selected.length} / {MAX_COMPARE} stocks
            </span>
            <Button
              variant="outline" size="sm" disabled={saving || selected.length < MIN_COMPARE}
              onClick={() => void saveSelection()}
            ><Save /> {saving ? "Saving…" : "Save comparison"}</Button>
            <Button
              variant="outline"
              size="sm"
              onClick={exportCsv}
              disabled={selected.length < MIN_COMPARE}
            >
              <Download /> Export CSV
            </Button>
          </div>
        </div>
        {exportError && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {exportError}
          </p>
        )}
        {saveStatus && <p role="status" className="mt-3 text-sm text-muted-foreground">{saveStatus}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {selected.map((symbol, i) => (
            <Button
              key={symbol}
              variant="secondary"
              className={cn("font-mono", TEXT_COLORS[i])}
              onClick={() => setSymbols(selected.filter((s) => s !== symbol))}
              aria-label={`Remove ${symbol}`}
            >
              {symbol}
              <X />
            </Button>
          ))}
          <Button
            variant="outline"
            disabled={selected.length >= MAX_COMPARE}
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((v) => !v)}
          >
            <Plus /> Add stock
          </Button>
          {userId === null ? (
            <Button asChild variant="outline">
              <Link to="/auth" title="Sign in to compare the stocks on your watchlist">
                <Star /> Compare watchlist
              </Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              disabled={watchlistShort || watchlistShown}
              title={
                watchlistShort
                  ? "Add at least two stocks to your watchlist first."
                  : watchlistShown
                    ? "Already comparing the stocks on your watchlist."
                    : "Compare the stocks saved to your watchlist."
              }
              onClick={() => setSymbols(watchlistSymbols)}
            >
              <Star /> {watchlistShown ? "Watchlist shown" : "Compare watchlist"}
            </Button>
          )}
        </div>
        {pickerOpen && (
          <div className="mt-4 max-w-xl">
            <label className="relative block">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search stocks"
                placeholder="Ticker or company name"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9"
              />
            </label>
            <div className="mt-2 max-h-64 overflow-y-auto divide-y divide-border border-y border-border">
              {candidates.map((a) => (
                <Button
                  key={a.symbol}
                  variant="ghost"
                  className="h-auto w-full justify-between rounded-none py-3"
                  disabled={selected.length >= MAX_COMPARE}
                  onClick={() => {
                    setSymbols([...selected, a.symbol]);
                    setQuery("");
                    setPickerOpen(false);
                  }}
                  aria-label={`Add ${a.symbol}`}
                >
                  <span className="font-mono">{a.symbol}</span>
                  <span className="min-w-0 flex-1 truncate text-right text-muted-foreground">
                    {a.name}
                  </span>
                  <Plus />
                </Button>
              ))}
              {!candidates.length && (
                <p className="py-4 text-sm text-muted-foreground">No matching stocks.</p>
              )}
            </div>
          </div>
        )}
        {selected.length < MIN_COMPARE ? (
          <p className="mt-10 text-muted-foreground">Select at least two stocks.</p>
        ) : (
          <>
            <section className="mt-8 border-y border-border py-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold">Price performance</h2>
                <div className="flex flex-wrap gap-1" role="group" aria-label="Performance period">
                  {PERIODS.map((r) => (
                    <Button
                      key={r}
                      size="sm"
                      variant={r === range ? "default" : "ghost"}
                      aria-pressed={r === range}
                      onClick={() => {
                        navigate({ to: "/compare", search: (prev) => ({ ...prev, range: r }) });
                        void saveSelection(selected, r);
                      }}
                    >
                      {r}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="mt-5 h-80" aria-label={`${range} stock performance chart`}>
                {data.length < 2 ? (
                  <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                    Full-period price history unavailable.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} margin={{ right: 10, left: 0 }}>
                      <CartesianGrid
                        stroke="var(--border)"
                        strokeDasharray="3 3"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="date"
                        minTickGap={45}
                        stroke="var(--muted-foreground)"
                        fontSize={11}
                        tickFormatter={(d: string) => d.slice(0, 7)}
                      />
                      <YAxis
                        stroke="var(--muted-foreground)"
                        fontSize={11}
                        width={55}
                        tickFormatter={(v: number) => `${v.toFixed(0)}%`}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "var(--popover)",
                          border: "1px solid var(--border)",
                        }}
                        formatter={(v) => fmtPct(Number(v))}
                      />
                      <Legend />
                      {stocks.map((s, i) => (
                        <Line
                          key={s.symbol}
                          dataKey={s.symbol}
                          stroke={COLORS[i]}
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                          connectNulls={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Yahoo Finance · Stored daily closes ·{" "}
                {isFetching ? "Refreshing…" : `${range} price returns`} · Returns exclude dividends.
              </p>
            </section>
            <section className="mt-8">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th
                        scope="col"
                        className="min-w-40 py-4 pr-4 text-left font-medium text-muted-foreground"
                      >
                        Company figures
                      </th>
                      {stocks.map((s, i) => (
                        <th key={s.symbol} scope="col" className="min-w-44 px-4 py-4 text-right">
                          <Button
                            asChild
                            variant="link"
                            className={cn("h-auto p-0 font-mono", TEXT_COLORS[i])}
                          >
                            <Link to="/asset/$symbol" params={{ symbol: s.symbol }}>
                              {s.symbol}
                            </Link>
                          </Button>
                          <div className="mt-1 max-w-52 text-xs font-normal text-muted-foreground">
                            {getAsset(s.symbol)?.name}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {metricRows.map((r) => (
                      <tr key={r.label}>
                        <th
                          scope="row"
                          className="py-3 pr-4 text-left font-normal text-muted-foreground"
                        >
                          {r.label}
                        </th>
                        {r.values.map((v, i) => (
                          <td key={selected[i]} className="px-4 py-3 text-right font-mono">
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr>
                      <th
                        colSpan={stocks.length + 1}
                        className="py-4 text-left font-display text-base"
                      >
                        Price returns
                      </th>
                    </tr>
                    {PERIODS.map((r) => {
                      const values = stocks.map((s) => periodReturn(s.points, r));
                      const best = bestIndex(values, true);
                      return (
                        <tr key={r} className={r === range ? "bg-muted/50" : ""}>
                          <th
                            scope="row"
                            className="py-3 pr-4 text-left font-normal text-muted-foreground"
                          >
                            {r === "All" ? "All available history" : r}
                          </th>
                          {values.map((v, i) => (
                            <td
                              key={selected[i]}
                              className={cn(
                                "px-4 py-3 text-right font-mono tabular-nums",
                                Number.isFinite(v) && (v >= 0 ? "text-gain" : "text-loss"),
                                i === best && "font-semibold",
                              )}
                            >
                              {fmtPct(v)}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                    {(
                      [
                        ["Annualized returns (CAGR)", CAGR_YEARS.map((y) => ({ key: `cagr-${y}`, label: `${y}Y`, values: stocks.map((s) => s.profile?.cagr?.[y] ?? NaN) }))],
                        ["Calendar year returns", [...annualYears(stocks.map((s) => s.profile?.annualReturns)), "YTD"].map((y) => ({ key: `year-${y}`, label: y, values: stocks.map((s) => annualValue(s.profile?.annualReturns, y) ?? NaN) }))],
                      ] as const
                    ).flatMap(([title, rows]) => [
                      <tr key={title}>
                        <th colSpan={stocks.length + 1} className="py-4 text-left font-display text-base">
                          {title}
                        </th>
                      </tr>,
                      ...rows.map((row) => {
                        const best = bestIndex(row.values, true);
                        return (
                          <tr key={row.key}>
                            <th scope="row" className="py-3 pr-4 text-left font-normal text-muted-foreground">
                              {row.label}
                            </th>
                            {row.values.map((v, i) => (
                              <td
                                key={selected[i]}
                                className={cn(
                                  "px-4 py-3 text-right font-mono tabular-nums",
                                  Number.isFinite(v) && (v >= 0 ? "text-gain" : "text-loss"),
                                  i === best && "font-semibold",
                                )}
                              >
                                {fmtPct(v)}
                              </td>
                            ))}
                          </tr>
                        );
                      }),
                    ])}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Price returns are cumulative; CAGR rows are annualized and recalculated weekly. Calendar years run from each prior year's last close. — means insufficient history or missing
                figures. All available history starts at each stock’s first stored close; the chart
                uses their overlapping history.
              </p>
            </section>
            <ComparisonNews symbols={selected} />
          </>
        )}
      </main>
    </div>
  );
}
