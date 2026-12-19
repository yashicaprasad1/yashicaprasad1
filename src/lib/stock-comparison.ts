import { queryOptions } from "@tanstack/react-query";
import { getCandles } from "./candles.functions";
import { getCompanyProfile } from "./profiles.functions";
import { ASSETS } from "./market-data";
import { hasRealHistory } from "./candles";
import { MAX_COMPARE } from "./compare";

export const COMPARABLE_STOCKS = ASSETS.filter(
  (a) => a.type === "stock" && hasRealHistory(a.symbol),
).sort((a, b) => a.symbol.localeCompare(b.symbol));

export function comparisonSymbols(value?: string): string[] {
  const requested =
    value === undefined
      ? []
      : value
          .toUpperCase()
          .split(",")
          .map((s) => s.trim());
  return [...new Set(requested)]
    .filter((symbol) => COMPARABLE_STOCKS.some((a) => a.symbol === symbol))
    .slice(0, MAX_COMPARE);
}

export function marketCapLeaders(rows: { symbol: string; market_cap: number | null }[]): string[] {
  const seen = new Set<string>();
  return rows.filter((row) => row.market_cap != null && row.market_cap > 0)
    .sort((a, b) => (b.market_cap ?? 0) - (a.market_cap ?? 0))
    .filter((row) => {
      const company = row.symbol === "GOOG" ? "GOOGL" : row.symbol;
      if (seen.has(company)) return false;
      seen.add(company);
      return COMPARABLE_STOCKS.some((stock) => stock.symbol === row.symbol);
    }).map((row) => row.symbol);
}

/** Symbols for a watchlist-driven comparison: every saved stock, or one saved stock plus the two biggest others. */
export function watchlistComparison(watchlist: string[], leaders: string[]): string[] {
  const stocks = comparisonSymbols(watchlist.join(","));
  if (!stocks.length) return [];
  if (stocks.length === 1) return comparisonSymbols([...stocks, ...leaders].join(",")).slice(0, 3);
  return stocks.slice(0, MAX_COMPARE);
}

export function defaultComparison(watchlist: string[], leaders: string[], saved?: string[]): string[] {
  const savedStocks = saved ? comparisonSymbols(saved.join(",")) : [];
  if (savedStocks.length >= 2) return savedStocks;
  const fromWatchlist = watchlistComparison(watchlist, leaders);
  if (fromWatchlist.length >= 2) return fromWatchlist;
  return comparisonSymbols(leaders.join(",")).slice(0, 3);
}

export const stockComparisonOptions = (symbols: string[]) =>
  queryOptions({
    queryKey: ["stock-comparison", symbols],
    queryFn: () =>
      Promise.all(
        symbols.map(async (symbol) => {
          const [points, profile] = await Promise.all([
            getCandles({ data: { symbol } }),
            getCompanyProfile({ data: { symbol } }),
          ]);
          return { symbol, points, profile };
        }),
      ),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
