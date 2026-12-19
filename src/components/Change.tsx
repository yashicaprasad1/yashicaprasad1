import { fmtPct } from "@/lib/market-data";
import { cn } from "@/lib/utils";

export function Change({ value, className }: { value: number; className?: string }) {
  if (!Number.isFinite(value)) return <span className={cn("font-mono text-muted-foreground", className)}>—</span>;
  return (
    <span className={cn("font-mono tabular-nums", value >= 0 ? "text-gain" : "text-loss", className)}>
      {value >= 0 ? "▲" : "▼"} {fmtPct(value)}
    </span>
  );
}
