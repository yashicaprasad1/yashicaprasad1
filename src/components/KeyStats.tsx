import type { ReactNode } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { getKeyStats } from "@/lib/key-stats.functions";
import { pctOfHigh, rangePosition, upsidePct } from "@/lib/key-stats";
import { fmtMarketCap } from "@/lib/profile-format";
import { fmtPrice, fmtPct, type AssetType } from "@/lib/market-data";
import { formatFullDate } from "@/lib/date-format";

const keyStatsQueryOptions = (symbol: string) => queryOptions({ queryKey: ["key-stats", symbol], queryFn: () => getKeyStats({ data: { symbol } }), staleTime: 60 * 60 * 1000 });

const money = (v: number | null) => (v == null ? "—" : `$${fmtPrice(v)}`);
const multiple = (v: number | null) => (v == null ? "—" : `${v.toFixed(1)}x`);

function RangeBar({ label, low, high, price, note }: { label: string; low: number | null; high: number | null; price: number; note?: string | undefined }) {
  const pos = rangePosition(low, high, price);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm"><span className="text-muted-foreground">{label}</span>{note && <span className="font-mono text-xs text-muted-foreground">{note}</span>}</div>
      <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 font-mono text-sm tabular-nums">
        <span>{money(low)}</span>
        <div className="relative h-1.5 rounded-full bg-muted" role="img" aria-label={pos == null ? `${label} unavailable` : `${label}: price is ${pos.toFixed(0)}% of the way from low to high`}>
          {pos != null && <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary" style={{ left: `${pos}%` }} />}
        </div>
        <span>{money(high)}</span>
      </div>
    </div>
  );
}

export function KeyStats({ symbol, type, price }: { symbol: string; type: AssetType; price: number }) {
  const { data: s, isPending } = useQuery(keyStatsQueryOptions(symbol));
  const stock = type === "stock";
  const head = <h2 className="font-display text-lg font-semibold">Key statistics{stock ? " & valuation" : ""}</h2>;
  if (isPending) return <section className="mt-6 rounded-lg border border-border bg-card p-5" aria-busy="true">{head}<p className="mt-2 text-sm text-muted-foreground">Loading…</p></section>;
  if (!s) return <section className="mt-6 rounded-lg border border-border bg-card p-5">{head}<p className="mt-2 text-sm text-muted-foreground">Key statistics are unavailable right now.</p></section>;

  const ofHigh = pctOfHigh(s.yearHigh, price);
  const upside = upsidePct(s.targetPrice, price);
  const le = s.lastEarnings;
  const dividend = s.dividendRate && s.dividendRate > 0 ? `$${s.dividendRate.toFixed(2)}${s.dividendYield != null ? ` · ${s.dividendYield.toFixed(2)}%` : ""}` : s.dividendYield ? `${s.dividendYield.toFixed(2)}%` : stock ? "None" : "—";
  const cells: { k: string; v: ReactNode; sub?: ReactNode }[] = [
    { k: "Trailing P/E", v: multiple(s.trailingPE) },
    ...(stock ? [
      { k: "Forward P/E", v: multiple(s.forwardPE) },
      { k: "Revenue (TTM)", v: s.revenue == null ? "—" : `$${fmtMarketCap(s.revenue)}` },
    ] : []),
    { k: stock ? "Dividend (annual)" : "Yield", v: dividend },
    ...(stock ? [
      { k: "Last earnings", v: le ? `Quarter to ${formatFullDate(le.quarter)}` : "—", sub: le && le.epsActual != null ? <>EPS ${le.epsActual.toFixed(2)}{le.epsEstimate != null && <> vs ${le.epsEstimate.toFixed(2)} est.</>}{le.surprisePct != null && <span className={le.surprisePct >= 0 ? "text-gain" : "text-loss"}> ({fmtPct(le.surprisePct)})</span>}</> : undefined },
      { k: "Next earnings", v: s.nextEarnings ? formatFullDate(s.nextEarnings) : "—", sub: s.nextEarnings && s.nextEarningsEstimated ? "Estimated date" : undefined },
      { k: "Fair value (analyst target)", v: money(s.targetPrice), sub: upside != null ? <><span className={upside >= 0 ? "text-gain" : "text-loss"}>{fmtPct(upside)} {upside >= 0 ? "upside" : "downside"}</span>{s.analysts ? ` · ${s.analysts} analysts` : ""}</> : undefined },
    ] : []),
  ];

  return (
    <section className="mt-6 rounded-lg border border-border bg-card p-5" data-testid="key-stats">
      {head}
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <RangeBar label="Day range" low={s.dayLow} high={s.dayHigh} price={price} />
        <RangeBar label="52-week range" low={s.yearLow} high={s.yearHigh} price={price} note={ofHigh != null ? `${ofHigh.toFixed(1)}% of 52W high` : undefined} />
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-border pt-5 md:grid-cols-4">
        {cells.map((c) => (
          <div key={c.k} className="min-w-0"><dt className="text-xs text-muted-foreground">{c.k}</dt><dd className="mt-1 font-mono text-sm tabular-nums">{c.v}</dd>{c.sub && <dd className="mt-0.5 text-xs text-muted-foreground">{c.sub}</dd>}</div>
        ))}
      </dl>
    </section>
  );
}
