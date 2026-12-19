export const INDEX_SYMBOLS = [
  { symbol: "SP500-USD", name: "S&P 500", unit: "" },
  { symbol: "NDX42522-USD", name: "Nasdaq 100", unit: "" },
  { symbol: "DJIA-USD", name: "Dow 30", unit: "" },
  { symbol: "RTY=F", name: "Russell 2000", unit: "" },
  { symbol: "^VIX", name: "VIX", unit: "" },
  { symbol: "10Y=F", name: "10Y Treasury", unit: "%" },
  { symbol: "GC=F", name: "Gold", unit: "$" },
  { symbol: "BTC-USD", name: "Bitcoin", unit: "$" },
  { symbol: "CL=F", name: "Crude Oil", unit: "$" },
] as const;

interface Meta {
  regularMarketPrice?: number;
  chartPreviousClose?: number;
  previousClose?: number;
  regularMarketTime?: number;
}

export async function fetchIndexQuote(symbol: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=5m`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Yahoo ${res.status} for ${symbol}`);
  const json = (await res.json()) as { chart: { result?: { meta: Meta }[] } };
  const m = json.chart.result?.[0]?.meta;
  const price = m?.regularMarketPrice;
  const prev = m?.previousClose ?? m?.chartPreviousClose;
  if (
    price == null ||
    !Number.isFinite(price) ||
    prev == null ||
    !Number.isFinite(prev) ||
    prev <= 0 ||
    !m?.regularMarketTime
  )
    throw new Error(`No quote for ${symbol}`);
  return { price, change: Math.round(((price - prev) / prev) * 10000) / 100, changeValue: price - prev, time: m.regularMarketTime };
}
