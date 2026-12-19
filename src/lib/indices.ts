import { queryOptions } from "@tanstack/react-query";
import { getLiveIndices } from "./indices.functions";
import { MARKET_REFRESH_MS, marketRefetchInterval } from "./market-hours";

export const indicesQueryOptions = queryOptions({
  queryKey: ["live-indices"],
  queryFn: () => getLiveIndices(),
  staleTime: MARKET_REFRESH_MS,
  refetchInterval: marketRefetchInterval,
});