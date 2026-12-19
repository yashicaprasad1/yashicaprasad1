import { queryOptions } from "@tanstack/react-query";
import { getLiveQuote, getLiveQuotes, getMarketSizes, getMarketYtd, getTopMovers } from "./market-movers.functions";
import { MARKET_REFRESH_MS, isUsMarketOpen, marketRefetchInterval } from "./market-hours";

export const topMoversQueryOptions = queryOptions({ queryKey: ["top-movers"], queryFn: () => getTopMovers(), staleTime: MARKET_REFRESH_MS, refetchInterval: marketRefetchInterval });
export const marketSizesQueryOptions = queryOptions({ queryKey: ["market-sizes"], queryFn: () => getMarketSizes(), staleTime: 60 * 60 * 1000 });
export const liveQuoteQueryOptions = (symbol: string) => queryOptions({ queryKey: ["live-quote", symbol], queryFn: () => getLiveQuote({ data: { symbol } }), staleTime: MARKET_REFRESH_MS, refetchInterval: marketRefetchInterval });

export const marketYtdQueryOptions = queryOptions({ queryKey: ["market-ytd"], queryFn: () => getMarketYtd(), staleTime: 60 * 60 * 1000 });

/** Live quotes for the visible rows; fetched only while the US market is open, then every 15 minutes. */
export const liveQuotesQueryOptions = (symbols: string[]) => {
  const sorted = [...symbols].sort();
  return queryOptions({ queryKey: ["live-quotes", sorted], queryFn: () => getLiveQuotes({ data: { symbols: sorted } }), enabled: sorted.length > 0 && isUsMarketOpen(new Date()), staleTime: MARKET_REFRESH_MS, refetchInterval: marketRefetchInterval });
};
