import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { ScreenerQuote } from "./market-movers-live";

export function publicDb() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
}

const SCREEN_TTL_MS = 5 * 60 * 1000;
const screenCache = new Map<string, { at: number; quotes: ScreenerQuote[] }>();

/** Yahoo's day_gainers / day_losers lists (up to 250 rows), cached briefly to bound outbound calls. */
export async function fetchScreener(id: "day_gainers" | "day_losers"): Promise<ScreenerQuote[]> {
  const hit = screenCache.get(id);
  if (hit && Date.now() - hit.at < SCREEN_TTL_MS) return hit.quotes;
  const res = await fetch(`https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved?scrIds=${id}&count=250`, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Yahoo screener ${res.status} for ${id}`);
  const json = (await res.json()) as { finance?: { result?: { quotes?: ScreenerQuote[] }[] } };
  const quotes = json.finance?.result?.[0]?.quotes ?? [];
  screenCache.set(id, { at: Date.now(), quotes });
  return quotes;
}
