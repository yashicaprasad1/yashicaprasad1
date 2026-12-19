import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { useWatchlist } from "@/hooks/use-watchlist";
import { cn } from "@/lib/utils";

export function WatchButton({ symbol, compact }: { symbol: string; compact?: boolean }) {
  const { userId, symbols, toggle } = useWatchlist();
  const saved = symbols.includes(symbol);
  const label = saved ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`;
  const cls = cn(
    "inline-flex items-center gap-2 rounded-md border border-border text-sm transition-colors hover:border-primary",
    compact ? "p-1.5" : "px-3 py-1.5",
    saved ? "text-primary" : "text-muted-foreground hover:text-foreground",
  );
  const icon = <Star className={cn("h-4 w-4", saved && "fill-current")} />;
  if (userId === null) {
    return (
      <Link to="/auth" className={cls} aria-label={compact ? "Sign in to save" : undefined} title="Sign in to save">
        {icon}{!compact && "Sign in to save"}
      </Link>
    );
  }
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={saved} disabled={!userId || toggle.isPending} onClick={() => toggle.mutate(symbol)} className={cls}>
      {icon}{!compact && (saved ? "On watchlist" : "Add to watchlist")}
    </button>
  );
}
