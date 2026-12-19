import { STOCK_SYMBOLS } from "./candles";

export interface NewsItem { title: string; summary: string; link: string; published: string; tickers: string[]; source: string }

/** Direct publisher RSS feeds blended into the ticker-based categories. */
export const PUBLISHER_FEEDS = [
  { source: "Benzinga", url: "https://www.benzinga.com/feed", macro: false },
  { source: "24/7 Wall St", url: "https://247wallst.com/feed/", macro: false },
  { source: "PBS NewsHour", url: "https://www.pbs.org/newshour/feeds/rss/economy", macro: true },
] as const;

const HOST_SOURCES: Record<string, string> = {
  "benzinga.com": "Benzinga", "247wallst.com": "24/7 Wall St", "tikr.com": "TIKR", "fool.com": "Motley Fool",
  "stocktwits.com": "Stocktwits", "investorplace.com": "InvestorPlace", "zacks.com": "Zacks", "pbs.org": "PBS NewsHour",
  "techcrunch.com": "TechCrunch", "simplywall.st": "Simply Wall St", "barrons.com": "Barron's", "marketwatch.com": "MarketWatch",
};
/** Publisher name from an article URL; Yahoo-hosted or unknown hosts fall back to Yahoo Finance. */
export function sourceFromLink(link: string): string {
  try {
    const host = new URL(link).hostname.replace(/^www\./, "");
    const key = Object.keys(HOST_SOURCES).find((h) => host === h || host.endsWith(`.${h}`));
    return key ? HOST_SOURCES[key]! : "Yahoo Finance";
  } catch { return "Yahoo Finance"; }
}

const STOP = new Set(["CEO", "CFO", "ETF", "IPO", "USA", "GDP", "CPI", "FED", "SEC", "NYSE", "EPS", "AI", "IT", "ALL", "ON", "NOW", "LOW", "KEY", "CASH"]);
/** Index tickers mentioned in text: $NVDA, (NVDA), NASDAQ: NVDA, or bare 3+ letter symbols outside a stoplist. */
export function extractTickers(text: string, universe: readonly string[] = STOCK_SYMBOLS): string[] {
  const known = new Set(universe), found = new Set<string>();
  for (const m of text.matchAll(/(?:\$|\(|(?:NASDAQ|NYSE)\s*:\s*)([A-Z]{1,5})\b/g)) if (known.has(m[1]!)) found.add(m[1]!);
  for (const m of text.matchAll(/\b([A-Z]{3,5})\b/g)) if (known.has(m[1]!) && !STOP.has(m[1]!)) found.add(m[1]!);
  return [...found];
}

export const NEWS_TABS = [
  { value: "yours", label: "Yours" },
  { value: "all", label: "All" },
  { value: "macro", label: "Macro" },
  { value: "earnings", label: "Earnings" },
  { value: "technology", label: "Technology" },
  { value: "finance", label: "Finance" },
  { value: "healthcare", label: "Healthcare" },
  { value: "energy", label: "Energy" },
  { value: "industrials", label: "Industrials" },
  { value: "consumer-discretionary", label: "Consumer Discretionary" },
  { value: "consumer-staples", label: "Consumer Staples" },
  { value: "communication", label: "Communication Services" },
  { value: "materials", label: "Materials" },
  { value: "utilities", label: "Utilities" },
  { value: "real-estate", label: "Real Estate" },
  { value: "crypto", label: "Crypto" },
] as const;
export type NewsTab = (typeof NEWS_TABS)[number]["value"];

/** Representative large-cap tickers per sector feed. */
export type SectorTab = Exclude<NewsTab, "yours" | "earnings" | "macro" | "crypto" | "all">;
export const SECTOR_TICKERS: Record<SectorTab, string[]> = {
  technology: ["AAPL", "MSFT", "NVDA", "AVGO", "AMD", "ORCL"],
  finance: ["JPM", "GS", "V", "AXP", "TRV", "MA"],
  healthcare: ["UNH", "JNJ", "MRK", "AMGN", "GILD", "ISRG"],
  energy: ["XOM", "CVX", "COP", "SLB", "EOG", "MPC"],
  industrials: ["CAT", "HON", "BA", "MMM", "GE", "AXON"],
  "consumer-discretionary": ["AMZN", "TSLA", "HD", "MCD", "NKE", "SBUX"],
  "consumer-staples": ["WMT", "PG", "COST", "KO", "PEP", "PM"],
  communication: ["GOOGL", "META", "NFLX", "DIS", "CMCSA", "T"],
  materials: ["LIN", "APD", "SHW", "FCX", "NEM", "CTVA"],
  utilities: ["NEE", "SO", "DUK", "SRE", "AEP", "PEG"],
  "real-estate": ["PLD", "AMT", "EQIX", "SPG", "O", "WELL"],
};
export const STARTER_TICKERS = ["AAPL", "NVDA", "MSFT"];
export const EARNINGS_TICKERS = [...new Set(Object.values(SECTOR_TICKERS).flat())];
export const CRYPTO_TICKERS = ["BTC-USD", "ETH-USD", "SOL-USD", "COIN", "MSTR", "IBIT", "ETHA"];
export const MACRO_PATTERN = /\b(federal reserve|fed\b|interest rates?|inflation|CPI|GDP|jobs report|employment|unemployment|treasury|treasuries|economy|economic|recession|central banks?|monetary|tariffs?)\b/i;
export const CRYPTO_PATTERN = /\b(crypto(currency)?|bitcoin|ethereum|blockchain|stablecoins?|digital assets?|coinbase|microstrategy|strategy inc|solana|BTC|ETH)\b/i;

/** All uses the union of category symbols and the current watchlist, never one preferred sector. */
export function newsSymbols(tab: NewsTab, own: string[]): string[] {
  if (tab === "yours") return own;
  if (tab === "crypto") return CRYPTO_TICKERS;
  if (tab === "macro") return ["^GSPC", "^TNX", "DX-Y.NYB"];
  if (tab === "all") return [...new Set([...own, ...EARNINGS_TICKERS, ...CRYPTO_TICKERS, ...newsSymbols("macro", [])])];
  if (tab === "earnings") return EARNINGS_TICKERS;
  return SECTOR_TICKERS[tab];
}

export function filterNews(items: NewsItem[], tab?: NewsTab): NewsItem[] {
  if (tab === "earnings") return items.filter(isEarningsNews);
  const pattern = tab === "macro" ? MACRO_PATTERN : tab === "crypto" ? CRYPTO_PATTERN : null;
  return pattern ? items.filter((item) => pattern.test(`${item.title} ${item.summary}`)) : items;
}

export function parseNewsTab(v: unknown): NewsTab {
  return NEWS_TABS.some((t) => t.value === v) ? (v as NewsTab) : "yours";
}

const EARNINGS_RE = /\b(earnings|quarterly results|q[1-4]\b|eps|revenue|guidance|beats?|miss(es|ed)?|outlook|fiscal (year|quarter)|profit)\b/i;
export function isEarningsNews(item: Pick<NewsItem, "title" | "summary">): boolean {
  return EARNINGS_RE.test(`${item.title} ${item.summary}`);
}

function decode(s: string): string {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/<[^>]+>/g, "").trim();
}
function tag(block: string, name: string): string {
  const m = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(block);
  return m?.[1] ? decode(m[1]) : "";
}

/** Parse RSS 2.0 items. With a ticker, tag each item with it; otherwise detect tickers in the text. */
export function parseRss(xml: string, ticker: string | null, source?: string): NewsItem[] {
  const items: NewsItem[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1] ?? "";
    const title = tag(b, "title"), link = tag(b, "link");
    const date = new Date(tag(b, "pubDate"));
    if (!title || !/^https?:\/\//.test(link) || Number.isNaN(date.getTime())) continue;
    const summary = tag(b, "description");
    const tickers = ticker ? [ticker] : extractTickers(`${title} ${summary}`);
    items.push({ title, summary, link, published: date.toISOString(), tickers, source: source ?? sourceFromLink(link) });
  }
  return items;
}

/** Merge duplicate articles across feeds (combining tickers), newest first. */
export function mergeNews(lists: NewsItem[][]): NewsItem[] {
  const byLink = new Map<string, NewsItem>();
  for (const item of lists.flat()) {
    const key = item.link.split("?")[0] ?? item.link;
    const prev = byLink.get(key);
    const dup = prev ?? [...byLink.values()].find((p) => p.title.toLowerCase() === item.title.toLowerCase());
    if (dup) dup.tickers = [...new Set([...dup.tickers, ...item.tickers])];
    else byLink.set(key, { ...item, tickers: [...item.tickers] });
  }
  return [...byLink.values()].sort((a, b) => b.published.localeCompare(a.published));
}

export function relativeTime(iso: string, now: number): string {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}
