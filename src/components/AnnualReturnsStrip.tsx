import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { annualDisplayKeys, annualValue, type AnnualReturns, type Cagr } from "@/lib/cagr";
import { fmtPct } from "@/lib/market-data";
import { formatFullDate } from "@/lib/date-format";
import { cn } from "@/lib/utils";

const BADGES = [1, 3, 5, 10] as const;

export function AnnualReturnsStrip({ cagr, annual, asOf }: { cagr: Cagr; annual: AnnualReturns | null; asOf: string | null }) {
  const keys = annualDisplayKeys(annual);
  if (!keys.length && BADGES.every((y) => cagr[y] == null)) return null;
  return (
    <section className="mt-6 rounded-lg border border-border bg-card p-5" aria-labelledby="annual-returns-heading">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex sm:flex-wrap sm:justify-between">
        <h2 id="annual-returns-heading" className="min-w-0 font-display text-lg font-semibold">Annual returns</h2>
        <div className="col-span-2 flex flex-wrap gap-2">
          {BADGES.map((y) => {
            const v = cagr[y];
            return (
              <span key={y} className="rounded-full border border-border px-3 py-1 font-mono text-xs tabular-nums">
                <span className="text-muted-foreground">{y}Y CAGR </span>
                <span className={v == null ? "text-muted-foreground" : v >= 0 ? "text-gain" : "text-loss"}>{v == null ? "—" : fmtPct(v)}</span>
              </span>
            );
          })}
        </div>
      </div>
      <ol className="mt-4 flex flex-wrap gap-2" aria-label="Calendar year returns, year to date first">
        {keys.map((k) => {
          const v = annualValue(annual, k) ?? 0;
          const Icon = v >= 0 ? ArrowUpRight : ArrowDownRight;
          return (
            <li key={k} className={cn("min-w-24 shrink-0 snap-start rounded-md border border-border px-3 py-2", v >= 0 ? "bg-gain/10" : "bg-loss/10")}>
              <div className="font-mono text-xs text-muted-foreground">{k}</div>
              <div className={cn("mt-1 flex items-center gap-1 font-mono text-sm tabular-nums", v >= 0 ? "text-gain" : "text-loss")}>
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />{fmtPct(v)}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-muted-foreground">
        Price returns excluding dividends. Years run from the prior year's last close; YTD is cumulative{asOf ? ` through ${formatFullDate(asOf)}` : ""}. CAGR updates weekly.
      </p>
    </section>
  );
}
