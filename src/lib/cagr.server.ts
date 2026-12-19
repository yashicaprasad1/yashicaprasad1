import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Candle } from "./candles";
import { calendarReturns, rollingCagrs, type AnnualReturns } from "./cagr";

async function loadCandles(table: "daily_candles" | "monthly_candles", symbol: string): Promise<Candle[]> {
  const rows: Candle[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabaseAdmin.from(table).select("date, close").eq("symbol", symbol).order("date").range(from, from + 999);
    if (error) throw new Error(`Loading ${symbol} prices failed: ${error.message}`);
    rows.push(...data.map((r) => ({ date: r.date, close: Number(r.close) })));
    if (data.length < 1000) return rows;
  }
}

/** Monthly bars fill years before the daily history starts; daily closes win where both exist. */
function mergeHistory(monthly: Candle[], daily: Candle[]): Candle[] {
  const firstDaily = daily[0]?.date ?? "9999";
  // A monthly bar's close is that month's final close, so keep months fully before daily coverage.
  return [...monthly.filter((m) => m.date.slice(0, 7) < firstDaily.slice(0, 7)), ...daily];
}

export async function computeReturns(symbol: string) {
  const [daily, monthly, existing] = await Promise.all([
    loadCandles("daily_candles", symbol),
    loadCandles("monthly_candles", symbol),
    supabaseAdmin.from("company_profiles").select("annual_returns").eq("symbol", symbol).maybeSingle(),
  ]);
  if (existing.error) throw new Error(existing.error.message);
  if (!existing.data) return "no profile";
  if (!daily.length) return "no prices";
  const cagr = rollingCagrs(daily);
  const annual = calendarReturns(mergeHistory(monthly, daily), existing.data.annual_returns as AnnualReturns | null);
  const r = (v: number | null) => (v === null ? null : Math.round(v * 100) / 100);
  const { error } = await supabaseAdmin.from("company_profiles").update({
    cagr_1y: r(cagr[1]), cagr_2y: r(cagr[2]), cagr_3y: r(cagr[3]), cagr_5y: r(cagr[5]), cagr_10y: r(cagr[10]),
    annual_returns: annual, returns_as_of: daily.at(-1)?.date ?? null,
  }).eq("symbol", symbol);
  if (error) throw new Error(error.message);
  return "ok";
}
