import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { liveQuoteQueryOptions } from "@/lib/market-movers";
import { formatStamp, isUsMarketOpen } from "@/lib/market-hours";
import { getCandles } from "@/lib/candles.functions";
import { calculateCagr, hasRealHistory, sliceRange } from "@/lib/candles";
import { getCompanyProfile } from "@/lib/profiles.functions";
import { fmtMarketCap, returnSince } from "@/lib/profile-format";
import { queryOptions } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getAsset, priceHistory, TYPE_LABEL, fmtPrice, fmtPct } from "@/lib/market-data";
import { Change } from "@/components/Change";
import { WatchButton } from "@/components/WatchButton";
import { UserThemeControl } from "@/components/UserThemeControl";
import { GlobalSearch } from "@/components/GlobalSearch";
import { PriceChange } from "@/components/PriceChange";
import { MonthlyHeatmap } from "@/components/MonthlyHeatmap";
import { AnnualReturnsStrip } from "@/components/AnnualReturnsStrip";
import { AssetNews } from "@/components/AssetNews";
import { CompanySankey } from "@/components/CompanySankey";
import { AssetLogo } from "@/components/AssetLogo";
import { KeyStats } from "@/components/KeyStats";
import { UnderwaterPanel } from "@/components/UnderwaterPanel";
import { Button } from "@/components/ui/button";
import { getMonthlyHistory } from "@/lib/monthly.functions";
import { currentMonthCandle } from "@/lib/monthly";
import { formatFullDate } from "@/lib/date-format";
import { useRememberedSelection } from "@/hooks/use-remembered-selection";

const RANGES = [
  { label: "5D", days: 5 },
  { label: "1M", days: 21 },
  { label: "3M", days: 63 },
  { label: "6M", days: 126 },
  { label: "1Y", days: 252 },
];
const LONG_RANGES = [
  { label: "2Y", days: 504 },
  { label: "3Y", days: 756 },
  { label: "5Y", days: 1260 },
  { label: "10Y", days: 2520 },
];

const detailOptions = (symbol: string) =>
  queryOptions({
    queryKey: ["stock-detail", symbol],
    queryFn: async () => {
      const [candles, profile, monthly] = await Promise.all([
        getCandles({ data: { symbol } }),
        hasRealHistory(symbol) ? getCompanyProfile({ data: { symbol } }) : Promise.resolve(null),
        getMonthlyHistory({ data: { symbol } }),
      ]);
      return { candles, profile, monthly };
    },
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });

export const Route = createFileRoute("/asset/$symbol")({
  loader: async ({ params, context }) => {
    const asset = getAsset(params.symbol);
    if (!asset) throw notFound();
    await context.queryClient.ensureQueryData(detailOptions(asset.symbol));
    return { asset };
  },
  head: ({ loaderData }) => {
    const title = loaderData
      ? `${loaderData.asset.symbol} — ${loaderData.asset.name} | YashInvesting`
      : "Asset | YashInvesting";
    const desc = loaderData ? loaderData.asset.description : "Asset details";
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
      <p>We don't have that symbol.</p>
      <Link to="/" className="text-primary underline">
        Back to markets
      </Link>
    </div>
  ),
  errorComponent: () => <div className="p-10 text-foreground">Couldn't load this asset.</div>,
  component: AssetPage,
});

function AssetPage() {
  const { asset } = Route.useLoaderData();
  const [savedRange, setRange] = useRememberedSelection(
    "asset-range",
    [...RANGES, ...LONG_RANGES].map((item) => String(item.days)),
    "252",
  );
  const real = hasRealHistory(asset.symbol);
  const { data: details } = useSuspenseQuery(detailOptions(asset.symbol));
  const profile = details.profile;
  const currentMonth = currentMonthCandle(details.monthly.candles, details.candles);
  const stored = details.candles.length > 0 ? details.candles : null;
  const ranges = stored ? [...RANGES, ...LONG_RANGES] : RANGES;
  const range = ranges.some((item) => item.days === Number(savedRange)) ? Number(savedRange) : 252;
  let data: { day: number; price: number; date?: string }[];
  let rangeChange: number;
  let rangeCagr: number | null = null;
  let price = asset.price;
  let asOf: string | null = null;
  if (stored) {
    const { points, change } = sliceRange(stored, range);
    data = points.map((p, i) => ({ day: i - points.length + 1, price: p.close, date: p.date }));
    rangeChange = change;
    rangeCagr = range > 252 ? calculateCagr(points) : null;
    const last = stored.at(-1);
    if (last) {
      price = last.close;
      asOf = last.date;
    }
  } else {
    data = priceHistory(asset, Math.min(range, 252));
    const first = data[0]?.price ?? asset.price;
    rangeChange = ((asset.price - first) / first) * 100;
  }
  const hydrated = useHydrated();
  const marketOpen = hydrated && isUsMarketOpen(new Date());
  const live = useQuery({ ...liveQuoteQueryOptions(asset.symbol), enabled: marketOpen && real });
  const liveQuote = marketOpen ? (live.data ?? null) : null;
  if (liveQuote) price = liveQuote.price;
  const lastClose = stored?.at(-1);
  const previousClose = stored?.at(-2);
  const closeChange = lastClose && previousClose && previousClose.close > 0
    ? {
        value: lastClose.close - previousClose.close,
        percent: ((lastClose.close - previousClose.close) / previousClose.close) * 100,
      }
    : null;
  const sampleBase = 1 + asset.change / 100;
  const sampleChangeValue = sampleBase > 0 && Number.isFinite(sampleBase)
    ? asset.price - asset.price / sampleBase
    : NaN;
  const color = rangeChange >= 0 ? "var(--gain)" : "var(--loss)";

  const year = asOf?.slice(0, 4) ?? String(new Date().getUTCFullYear());
  const yearAgo = asOf ? new Date(`${asOf}T00:00:00Z`) : null;
  if (yearAgo) yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
  const stats: [string, string][] = [
    ["Type", TYPE_LABEL[asset.type]],
    ["Category", real ? (profile?.sector ?? "—") : asset.sector],
    ...(real
      ? [
          asset.type === "stock"
            ? (["Industry", profile?.industry ?? "—"] as [string, string])
            : (["Fund family", profile?.fundFamily ?? "—"] as [string, string]),
        ]
      : []),
    asset.type === "stock"
      ? ["Market cap", real ? fmtMarketCap(profile?.marketCap) : (asset.marketCap ?? "—")]
      : ["Assets", real ? fmtMarketCap(profile?.aum) : (asset.aum ?? "—")],
    asset.type === "stock"
      ? ["P/E ratio", real ? (profile?.peRatio?.toFixed(1) ?? "—") : (asset.peRatio?.toFixed(1) ?? "—")]
      : [
          "Expense ratio",
          real
            ? profile?.expenseRatio == null
              ? "—"
              : `${profile.expenseRatio.toFixed(2)}%`
            : asset.expenseRatio !== undefined
              ? `${asset.expenseRatio}%`
              : "—",
        ],
    [
      "Dividend yield",
      real
        ? profile?.dividendYield == null
          ? "—"
          : `${profile.dividendYield.toFixed(2)}%`
        : Number.isFinite(asset.dividendYield)
          ? `${asset.dividendYield.toFixed(2)}%`
          : "—",
    ],
    ["YTD return", fmtPct(real ? (stored ? returnSince(stored, `${year}-01-01`) : NaN) : asset.ytd)],
    [
      "1Y return",
      fmtPct(
        real ? (stored && yearAgo ? returnSince(stored, yearAgo.toISOString().slice(0, 10)) : NaN) : asset.oneYear,
      ),
    ],
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Markets
          </Link>
          <div className="flex flex-wrap items-center gap-4">
            <GlobalSearch />
            <Link to="/watchlist" className="text-sm text-muted-foreground hover:text-foreground">
              Watchlist
            </Link>
            <UserThemeControl />
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="font-mono text-sm text-primary">
              {asset.symbol} · {TYPE_LABEL[asset.type]}
            </div>
            <div className="mt-1 flex min-w-0 items-center gap-3">
              {asset.type === "stock" && real && (
                <AssetLogo key={asset.symbol} symbol={asset.symbol} name={asset.name} />
              )}
              <h1 className="min-w-0 font-display text-3xl font-semibold tracking-tight">{asset.name}</h1>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <WatchButton symbol={asset.symbol} />
              <Button asChild size="sm" className="bg-gain text-background hover:bg-gain/90">
                <Link to="/investingUS" search={{ symbol: asset.symbol, side: "buy" }} aria-label={`Buy ${asset.symbol}`}>
                  Buy
                </Link>
              </Button>
            </div>
          </div>
          <div className="sm:text-right">
            <div className="font-mono text-3xl tabular-nums">${fmtPrice(price)}</div>
            {liveQuote ? (
              <>
                <PriceChange value={liveQuote.changeValue} percent={liveQuote.change} />{" "}
                <span className="text-xs text-muted-foreground">today · as of {formatStamp(liveQuote.time)}</span>
              </>
            ) : asOf && closeChange ? (
              <>
                <PriceChange value={closeChange.value} percent={closeChange.percent} />{" "}
                <span className="text-xs text-muted-foreground">· Close on {formatFullDate(asOf)}</span>
              </>
            ) : asOf ? (
              <span className="text-xs text-muted-foreground">Close on {formatFullDate(asOf)}</span>
            ) : (
              <>
                <PriceChange value={sampleChangeValue} percent={asset.change} />{" "}
                <span className="text-xs text-muted-foreground">today</span>
              </>
            )}
          </div>
        </div>
        {real && <KeyStats symbol={asset.symbol} type={asset.type} price={price} />}

        <section className="mt-8 rounded-lg border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">
              Over this period: <Change value={rangeChange} />
              {rangeCagr != null && (
                <span className="ml-1.5 font-mono tabular-nums text-muted-foreground">
                  (CAGR: <span className={rangeCagr >= 0 ? "text-gain" : "text-loss"}>{fmtPct(rangeCagr)}</span>)
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {ranges.map((r) => (
                <Button
                  variant="ghost"
                  size="sm"
                  key={r.label}
                  aria-pressed={range === r.days}
                  onClick={() => setRange(String(r.days))}
                  className={`rounded px-3 py-1 font-mono text-xs ${range === r.days ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {r.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="mt-4 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" hide />
                <YAxis
                  domain={["dataMin", "dataMax"]}
                  orientation="right"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickFormatter={(v: number) => fmtPrice(v)}
                  axisLine={false}
                  tickLine={false}
                  width={60}
                />
                <Tooltip
                  contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6 }}
                  labelFormatter={(d, payload) => {
                    const date = (payload?.[0]?.payload as { date?: string } | undefined)?.date;
                    return date ? formatFullDate(date) : `${-Number(d)} trading days ago`;
                  }}
                  formatter={(v) => [`$${fmtPrice(Number(v))}`, "Price"]}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke={color}
                  fill="url(#fill)"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <UnderwaterPanel
          points={stored ? sliceRange(stored, range).points : []}
          range={ranges.find((r) => r.days === range)?.label ?? "1Y"}
          episodes={details.monthly.episodes}
          activeEpisode={details.monthly.activeEpisode}
          asOf={details.monthly.asOf}
        />
        {profile?.cagr && (
          <AnnualReturnsStrip
            cagr={profile.cagr}
            annual={profile.annualReturns ?? null}
            asOf={profile.returnsAsOf ?? null}
          />
        )}
        <MonthlyHeatmap candles={details.monthly.candles} current={currentMonth} />

        <section className="mt-6 grid gap-6 md:grid-cols-[2fr_3fr]">
          <dl className="divide-y divide-border rounded-lg border border-border bg-card">
            {stats.map(([k, v]) => (
              <div key={k} className="flex justify-between px-5 py-3 text-sm">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-mono">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-display text-lg font-semibold">About</h2>
            <p className="mt-2 text-muted-foreground">
              {real ? (profile?.description ?? asset.description) : asset.description}
            </p>
            {profile && (
              <p className="mt-4 text-xs text-muted-foreground">
                Company figures as of {formatFullDate(profile.updatedAt)}
              </p>
            )}
            {real && !profile && <p className="mt-4 text-xs text-muted-foreground">Company figures unavailable.</p>}
            <p className="mt-6 text-xs text-muted-foreground">
              {stored
                ? "Yahoo Finance · Stored daily closes and company figures. Returns exclude dividends. Not investment advice."
                : "Figures are sample data for demonstration and are not investment advice."}
            </p>
          </div>
        </section>

        {asset.type === "stock" && <CompanySankey key={asset.symbol} symbol={asset.symbol} />}
        <AssetNews symbol={asset.symbol} />
      </main>
    </div>
  );
}
