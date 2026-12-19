import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { hasRealHistory } from "./candles";
import type { KeyStats } from "./key-stats";

/** Public: key statistics for one tracked symbol, or null when the provider has none right now. */
export const getKeyStats = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ symbol: z.string().regex(/^[A-Z.\-]{1,10}$/) }).parse(input))
  .handler(async ({ data }): Promise<KeyStats | null> => {
    if (!hasRealHistory(data.symbol)) return null;
    try {
      const { fetchKeyStats } = await import("./key-stats.server");
      return await fetchKeyStats(data.symbol);
    } catch (e) {
      console.error("key stats", data.symbol, e instanceof Error ? e.message : e);
      return null;
    }
  });
