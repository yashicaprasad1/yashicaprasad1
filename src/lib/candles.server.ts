import { supabaseAdmin } from "@/integrations/supabase/client.server";

interface YahooChart {
  chart: { result?: { meta: { gmtoffset: number }; timestamp?: number[]; indicators: { quote: { open: (number | null)[]; high: (number | null)[]; low: (number | null)[]; close: (number | null)[]; volume: (number | null)[] }[]; adjclose?: { adjclose: (number | null)[] }[] } }[] };
}

const r4 = (n: number) => Math.round(n * 10000) / 10000;

export async function fetchYahooCandles(symbol: string, range: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=1d`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Yahoo Finance returned ${res.status} for ${symbol}`);
  const json = (await res.json()) as YahooChart;
  const r = json.chart.result?.[0];
  if (!r?.timestamp) return [];
  const q = r.indicators.quote[0];
  const adj = r.indicators.adjclose?.[0]?.adjclose ?? [];
  if (!q) return [];
  const rows = [];
  for (let i = 0; i < r.timestamp.length; i++) {
    const [o, h, l, c] = [q.open[i], q.high[i], q.low[i], q.close[i]];
    if (o == null || h == null || l == null || c == null) continue;
    const timestamp = r.timestamp[i];
    if (timestamp === undefined) continue;
    const date = new Date((timestamp + r.meta.gmtoffset) * 1000).toISOString().slice(0, 10);
    rows.push({ symbol, date, open: r4(o), high: r4(h), low: r4(l), close: r4(c), adj_close: r4(adj[i] ?? c), volume: q.volume[i] ?? 0 });
  }
  return rows;
}

export async function ingestSymbol(symbol: string, range: string): Promise<number> {
  const rows = await fetchYahooCandles(symbol, range);
  for (let i = 0; i < rows.length; i += 1000) {
    const { error } = await supabaseAdmin.from("daily_candles").upsert(rows.slice(i, i + 1000), { onConflict: "symbol,date" });
    if (error) throw new Error(`Saving ${symbol} prices failed: ${error.message}`);
  }
  return rows.length;
}
