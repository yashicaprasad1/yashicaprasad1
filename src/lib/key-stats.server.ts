import { getYahooSession } from "./profiles.server";
import type { KeyStats } from "./key-stats";

const UA = { "User-Agent": "Mozilla/5.0" };
const TTL_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; stats: KeyStats }>();
let session: { at: number; cookie: string; crumb: string } | null = null;

type Raw = { raw?: number; fmt?: string } | undefined;
const num = (v: Raw) => (typeof v?.raw === "number" && Number.isFinite(v.raw) ? v.raw : null);
const pct = (v: number | null) => (v === null ? null : Math.round(v * 10000) / 100);

interface Summary {
  summaryDetail?: Record<string, Raw>;
  defaultKeyStatistics?: Record<string, Raw>;
  financialData?: Record<string, Raw>;
  calendarEvents?: { earnings?: { earningsDate?: Raw[]; isEarningsDateEstimate?: boolean } };
  earningsHistory?: { history?: { epsActual?: Raw; epsEstimate?: Raw; surprisePercent?: Raw; quarter?: Raw }[] };
}

async function load(symbol: string, retry: boolean): Promise<Summary> {
  if (!session || Date.now() - session.at > 30 * 60 * 1000) session = { at: Date.now(), ...(await getYahooSession()) };
  const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?crumb=${encodeURIComponent(session.crumb)}&modules=summaryDetail,defaultKeyStatistics,financialData,calendarEvents,earningsHistory`;
  const res = await fetch(url, { headers: { ...UA, cookie: session.cookie }, signal: AbortSignal.timeout(8000) });
  if (res.status === 401 && retry) { session = null; return load(symbol, false); }
  if (!res.ok) throw new Error(`status ${res.status}`);
  const json = (await res.json()) as { quoteSummary?: { result?: Summary[] } };
  const r = json.quoteSummary?.result?.[0];
  if (!r) throw new Error("no data");
  return r;
}

/** Ranges, valuation and earnings figures from Yahoo, kept for an hour per symbol. */
export async function fetchKeyStats(symbol: string): Promise<KeyStats> {
  const hit = cache.get(symbol);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.stats;
  const r = await load(symbol, true);
  const d = r.summaryDetail ?? {};
  const f = r.financialData ?? {};
  const last = (r.earningsHistory?.history ?? []).filter((h) => h.quarter?.fmt).at(-1);
  const next = (r.calendarEvents?.earnings?.earningsDate ?? []).map((e) => e?.fmt).find((v) => !!v) ?? null;
  const stats: KeyStats = {
    dayLow: num(d["dayLow"]), dayHigh: num(d["dayHigh"]), yearLow: num(d["fiftyTwoWeekLow"]), yearHigh: num(d["fiftyTwoWeekHigh"]),
    trailingPE: num(d["trailingPE"]), forwardPE: num(d["forwardPE"]) ?? num(r.defaultKeyStatistics?.["forwardPE"]),
    revenue: num(f["totalRevenue"]),
    dividendRate: num(d["dividendRate"]) ?? num(d["trailingAnnualDividendRate"]),
    dividendYield: pct(num(d["dividendYield"]) ?? num(d["yield"])),
    lastEarnings: last ? { quarter: last.quarter?.fmt ?? "", epsActual: num(last.epsActual), epsEstimate: num(last.epsEstimate), surprisePct: pct(num(last.surprisePercent)) } : null,
    nextEarnings: next, nextEarningsEstimated: r.calendarEvents?.earnings?.isEarningsDateEstimate === true,
    targetPrice: num(f["targetMeanPrice"]), analysts: num(f["numberOfAnalystOpinions"]),
  };
  if (cache.size > 3000) cache.clear();
  cache.set(symbol, { at: Date.now(), stats });
  return stats;
}
