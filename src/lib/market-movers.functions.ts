import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { publicDb } from "./market-movers.server";
import { pickLiveMovers, shouldUseLiveMovers } from "./market-movers-live";

export interface Mover {
  symbol: string;
  close: number;
  change: number;
  asOf: string;
}
export interface TopMovers {
  gainers: Mover[];
  losers: Mover[];
  live?: boolean;
  error?: string;
}

export const getTopMovers = createServerFn({ method: "GET" }).handler(async (): Promise<TopMovers> => {
  const { data, error } = await publicDb().rpc("get_top_movers", { p_limit: 10 });
  if (error) {
    console.error("top movers", error);
    return { gainers: [], losers: [], error: "Top movers are temporarily unavailable." };
  }
  const map = (r: (typeof data)[number]): Mover => ({
    symbol: r.symbol,
    close: Number(r.close),
    change: Number(r.change),
    asOf: r.as_of,
  });
  const stored: TopMovers = {
    gainers: data.filter((r) => r.direction === "gainer").map(map),
    losers: data.filter((r) => r.direction === "loser").map(map),
  };
  const now = new Date();
  if (!shouldUseLiveMovers(now, stored.gainers[0]?.asOf ?? stored.losers[0]?.asOf)) return stored;
  try {
    const { fetchScreener } = await import("./market-movers.server");
    const { ASSETS } = await import("./market-data");
    const tracked = new Set(ASSETS.filter((a) => a.type === "stock").map((a) => a.symbol));
    const [up, down] = await Promise.all([fetchScreener("day_gainers"), fetchScreener("day_losers")]);
    const gainers = pickLiveMovers(up, tracked, now, "gainer");
    const losers = pickLiveMovers(down, tracked, now, "loser");
    return gainers.length || losers.length ? { gainers, losers, live: true } : stored;
  } catch (e) {
    console.error("live movers", e);
    return stored;
  }
});

export const getMarketYtd = createServerFn({ method: "GET" }).handler(async (): Promise<Record<string, number>> => {
  const { data, error } = await publicDb().rpc("get_market_ytd");
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    console.error("market ytd", error);
    return {};
  }
  const out: Record<string, number> = {};
  for (const [symbol, v] of Object.entries(data)) if (typeof v === "number") out[symbol] = v;
  return out;
});

export const getMarketSizes = createServerFn({ method: "GET" }).handler(async (): Promise<Record<string, number>> => {
  const db = publicDb();
  const out: Record<string, number> = {};
  for (let from = 0; from < 5000; from += 1000) {
    const { data, error } = await db
      .rpc("get_market_sizes")
      .order("symbol")
      .range(from, from + 999);
    if (error) {
      console.error("market sizes", error);
      return out;
    }
    for (const r of data) out[r.symbol] = Number(r.size);
    if (data.length < 1000) break;
  }
  return out;
});

export interface LiveQuote {
  price: number;
  change: number;
  changeValue: number;
  time: number;
}
export const getLiveQuote = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ symbol: z.string().regex(/^[A-Z.\-]{1,10}$/) }).parse(d))
  .handler(async ({ data }): Promise<LiveQuote | null> => {
    const { fetchIndexQuote } = await import("./indices.server");
    try {
      return await fetchIndexQuote(data.symbol);
    } catch (e) {
      console.error("live quote", data.symbol, e);
      return null;
    }
  });

/** Live quotes for the rows on screen (at most one page of 50). */
export const getLiveQuotes = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ symbols: z.array(z.string().regex(/^[A-Z.\-]{1,10}$/)).max(50) }).parse(d))
  .handler(async ({ data }): Promise<Record<string, LiveQuote>> => {
    const { fetchLiveQuotes } = await import("./live-quotes.server");
    return fetchLiveQuotes(data.symbols);
  });
