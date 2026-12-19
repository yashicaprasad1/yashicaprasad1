import { queryOptions } from "@tanstack/react-query";
import { getMarketSnapshots } from "./market-snapshots.functions";
import { hasRealHistory } from "./candles";

export const marketSnapshotsQueryOptions = (symbols: string[]) => {
  const real = symbols.filter(hasRealHistory).sort();
  return queryOptions({ queryKey: ["market-snapshots", real], queryFn: () => getMarketSnapshots({ data: { symbols: real } }), staleTime: 5 * 60 * 1000, refetchInterval: 5 * 60 * 1000 });
};