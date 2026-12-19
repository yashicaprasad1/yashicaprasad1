import { nyDate } from "./market-hours";

export interface ScreenerQuote { symbol?: string; regularMarketPrice?: number; regularMarketChangePercent?: number; regularMarketTime?: number }
export interface LiveMover { symbol: string; close: number; change: number; asOf: string }

/** Today's session is ahead of stored closes from the opening bell until that day's closes are stored. */
export function shouldUseLiveMovers(now: Date, storedAsOf: string | undefined): boolean {
  const day = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short" }).format(now);
  if (day === "Sat" || day === "Sun") return false;
  return !isBeforeOpen(now) && (!storedAsOf || nyDate(now) > storedAsOf);
}
function isBeforeOpen(now: Date): boolean {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const n = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return n("hour") * 60 + n("minute") < 570;
}

/** Keeps tracked symbols that traded in today's New York session, strongest move first. */
export function pickLiveMovers(quotes: ScreenerQuote[], tracked: ReadonlySet<string>, now: Date, direction: "gainer" | "loser", limit = 10): LiveMover[] {
  const today = nyDate(now);
  const seen = new Set<string>();
  const out: LiveMover[] = [];
  for (const q of quotes) {
    const symbol = q.symbol?.toUpperCase();
    const { regularMarketPrice: close, regularMarketChangePercent: change, regularMarketTime: time } = q;
    if (!symbol || !tracked.has(symbol) || seen.has(symbol) || close == null || change == null || !time) continue;
    if (!Number.isFinite(close) || !Number.isFinite(change) || nyDate(new Date(time * 1000)) !== today) continue;
    if (direction === "gainer" ? change <= 0 : change >= 0) continue;
    seen.add(symbol);
    out.push({ symbol, close, change: Math.round(change * 100) / 100, asOf: today });
  }
  return out.sort((a, b) => (direction === "gainer" ? b.change - a.change : a.change - b.change)).slice(0, limit);
}
