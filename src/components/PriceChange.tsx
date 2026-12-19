import { fmtPct, fmtPrice } from "@/lib/market-data";
import { cn } from "@/lib/utils";

export function PriceChange({ value, percent, className }: { value: number; percent: number; className?: string }) {
  if (!Number.isFinite(value) || !Number.isFinite(percent)) {
    return <span className={cn("font-mono text-muted-foreground", className)}>—</span>;
  }
  const amount = `${value >= 0 ? "+" : "-"}$${fmtPrice(Math.abs(value))}`;
  return (
    <span className={cn("font-mono tabular-nums", value >= 0 ? "text-gain" : "text-loss", className)}>
      {value >= 0 ? "▲" : "▼"} {amount} ({fmtPct(percent)})
    </span>
  );
}
