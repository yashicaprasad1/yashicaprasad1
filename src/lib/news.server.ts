import { PUBLISHER_FEEDS, mergeNews, parseRss, type NewsItem } from "./news";

const TTL = 5 * 60_000;
const cache = new Map<string, { at: number; items: NewsItem[] }>();

async function fetchTicker(symbol: string): Promise<NewsItem[]> {
  const hit = cache.get(symbol);
  if (hit && Date.now() - hit.at < TTL) return hit.items;
  const url = `https://feeds.finance.yahoo.com/rss/2.0/headline?s=${encodeURIComponent(symbol)}&region=US&lang=en-US`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Yahoo RSS ${res.status} for ${symbol}`);
  const items = parseRss(await res.text(), symbol);
  cache.set(symbol, { at: Date.now(), items });
  return items;
}

async function fetchPublisher(feed: (typeof PUBLISHER_FEEDS)[number]): Promise<NewsItem[]> {
  const hit = cache.get(feed.url);
  if (hit && Date.now() - hit.at < TTL) return hit.items;
  const res = await fetch(feed.url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${feed.source} RSS ${res.status}`);
  const items = parseRss(await res.text(), null, feed.source);
  cache.set(feed.url, { at: Date.now(), items });
  return items;
}

/** Publisher stories relevant to the requested tickers, plus macro stories when asked. */
async function publisherNews(symbols: string[], macro: boolean, all: boolean): Promise<NewsItem[]> {
  const wanted = new Set(symbols);
  const results = await Promise.allSettled(PUBLISHER_FEEDS.map(async (f) => {
    const items = await fetchPublisher(f);
    return items.flatMap((n) => {
      const tickers = n.tickers.filter((t) => wanted.has(t));
      return all || tickers.length || (macro && f.macro) ? [{ ...n, tickers: all ? n.tickers : tickers }] : [];
    });
  }));
  results.forEach((r, i) => { if (r.status === "rejected") console.error("publisher feed", PUBLISHER_FEEDS[i]?.source, r.reason); });
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}

export async function fetchNews(symbols: string[], macro = false, all = false): Promise<{ items: NewsItem[]; failed: number }> {
  const [results, extra] = await Promise.all([fetchTickers(symbols), publisherNews(symbols, macro, all)]);
  const ok = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  results.forEach((r, i) => { if (r.status === "rejected") console.error("news feed", symbols[i], r.reason); });
  return { items: mergeNews([...ok, extra]), failed: results.length - ok.length };
}

/** Bound outbound concurrency for the combined category feed. */
async function fetchTickers(symbols: string[]): Promise<PromiseSettledResult<NewsItem[]>[]> {
  const results: PromiseSettledResult<NewsItem[]>[] = [];
  for (let i = 0; i < symbols.length; i += 16) results.push(...await Promise.allSettled(symbols.slice(i, i + 16).map(fetchTicker)));
  return results;
}
