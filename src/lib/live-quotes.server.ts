import { fetchIndexQuote } from "./indices.server";

export interface LiveQuote { price: number; change: number; changeValue: number; time: number }

const TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; quote: LiveQuote }>();

/** Latest Yahoo quotes for a page of symbols, six at a time, cached for five minutes; symbols that fail are left out. */
export async function fetchLiveQuotes(symbols: string[]): Promise<Record<string, LiveQuote>> {
  const now = Date.now();
  const out: Record<string, LiveQuote> = {};
  const queue = [...new Set(symbols)];
  if (cache.size > 3000) cache.clear();
  async function worker() {
    for (let symbol = queue.pop(); symbol; symbol = queue.pop()) {
      const hit = cache.get(symbol);
      if (hit && now - hit.at < TTL_MS) { out[symbol] = hit.quote; continue; }
      try {
        const quote = await fetchIndexQuote(symbol);
        cache.set(symbol, { at: now, quote });
        out[symbol] = quote;
      } catch (e) {
        console.error("live quote", symbol, e instanceof Error ? e.message : e);
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return out;
}
